import type {
  CanvasElement,
  BalconyConfig,
  LoadAnalysis,
  LoadCell,
  LoadStatus
} from '@/types'
import {
  DEFAULT_ALLOWED_LOAD,
  LOAD_WARNING_RATIO,
  LOAD_CELL_SIZE_CM
} from '@/types'
import { plants } from '@/mock/plants'
import { furniture } from '@/mock/furniture'

export interface Point {
  x: number
  y: number
}

export function getElementWeight(element: CanvasElement): number {
  if (typeof element.weightKg === 'number' && Number.isFinite(element.weightKg)) {
    return Math.max(0, element.weightKg)
  }
  if (element.type === 'plant' && element.plantId) {
    const plant = plants.find(p => p.id === element.plantId)
    if (plant) return plant.weight
  }
  const furn = furniture.find(f => f.name === element.name && f.type === element.type)
  if (furn) return furn.weight
  return 0
}

function getScaledDims(element: CanvasElement): { w: number; h: number } {
  return {
    w: Math.max(0, element.width * element.scaleX),
    h: Math.max(0, element.height * element.scaleY)
  }
}

/**
 * Returns the 4 corner points (in cm, canvas space) of an element's real footprint,
 * calibrated to fabric.js v5's actual transform model.
 *
 * In fabric, with default originX='left' / originY='top':
 *  - element.x / element.y are the ANCHOR (top-left of the UNROTATED, UNSCALED box)
 *  - scaleX/scaleY multiply width/height first, giving ws = width*scaleX, hs = height*scaleY
 *  - positive `angle` rotates clockwise in y-down screen space, around the anchor point
 *    (after interactive centered rotation fabric still reports left/top/angle whose
 *    oCoords match the anchor-based formula — verified empirically against oCoords).
 *
 * The rotation matrix (y-down, clockwise) is:
 *   x' = x·cosθ − y·sinθ
 *   y' = x·sinθ + y·cosθ
 * followed by translation by (left, top). This exactly reproduces fabric's oCoords
 * (tl/tr/br/bl) as verified by integration tests against the real fabric module.
 */
export function getElementPolygon(element: CanvasElement): Point[] {
  const { w: ws, h: hs } = getScaledDims(element)
  const angle = ((element.rotation || 0) * Math.PI) / 180
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const L = element.x
  const T = element.y

  // Local corners of the unrotated scaled rect (tl, tr, br, bl), then rotate
  // around the anchor (tl) and translate.
  return [
    { x: L, y: T },
    { x: L + ws * c, y: T + ws * s },
    { x: L + ws * c - hs * s, y: T + ws * s + hs * c },
    { x: L - hs * s, y: T + hs * c }
  ]
}

/**
 * Axis-aligned bounding box of the rotated footprint.
 */
export function getElementFootprint(element: CanvasElement): {
  x: number
  y: number
  width: number
  height: number
} {
  const poly = getElementPolygon(element)
  if (poly.length === 0) {
    return { x: element.x, y: element.y, width: 0, height: 0 }
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of poly) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

export function polygonArea(poly: Point[]): number {
  if (poly.length < 3) return 0
  let area = 0
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length
    area += poly[i].x * poly[j].y
    area -= poly[j].x * poly[i].y
  }
  return Math.abs(area) / 2
}

interface HalfPlane {
  test: (p: Point) => boolean
  intersect: (a: Point, b: Point) => Point
}

function clipPolygon(poly: Point[], plane: HalfPlane): Point[] {
  const out: Point[] = []
  if (poly.length === 0) return out
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i]
    const prev = poly[(i - 1 + poly.length) % poly.length]
    const curIn = plane.test(cur)
    const prevIn = plane.test(prev)
    if (curIn) {
      if (!prevIn) out.push(plane.intersect(prev, cur))
      out.push(cur)
    } else if (prevIn) {
      out.push(plane.intersect(prev, cur))
    }
  }
  return out
}

/**
 * Intersection area (in cm²) between a convex polygon and an axis-aligned rectangle,
 * using the Sutherland-Hodgman algorithm to clip against the 4 rectangle edges.
 */
export function polygonRectIntersectionArea(
  poly: Point[],
  rx: number,
  ry: number,
  rw: number,
  rh: number
): number {
  let p = poly
  p = clipPolygon(p, {
    test: pt => pt.x >= rx,
    intersect: (a, b) => {
      const t = (rx - a.x) / (b.x - a.x)
      return { x: rx, y: a.y + t * (b.y - a.y) }
    }
  })
  if (p.length === 0) return 0
  p = clipPolygon(p, {
    test: pt => pt.x <= rx + rw,
    intersect: (a, b) => {
      const t = (rx + rw - a.x) / (b.x - a.x)
      return { x: rx + rw, y: a.y + t * (b.y - a.y) }
    }
  })
  if (p.length === 0) return 0
  p = clipPolygon(p, {
    test: pt => pt.y >= ry,
    intersect: (a, b) => {
      const t = (ry - a.y) / (b.y - a.y)
      return { x: a.x + t * (b.x - a.x), y: ry }
    }
  })
  if (p.length === 0) return 0
  p = clipPolygon(p, {
    test: pt => pt.y <= ry + rh,
    intersect: (a, b) => {
      const t = (ry + rh - a.y) / (b.y - a.y)
      return { x: a.x + t * (b.x - a.x), y: ry + rh }
    }
  })
  return polygonArea(p)
}

/**
 * Classify a load value against the allowed load. Boundary semantics (fixed):
 *  - load >= allowedLoad           -> danger  (load has reached or exceeded the limit)
 *  - load >= allowedLoad * RATIO   -> warning (at or above 80% but below 100%)
 *  - otherwise                     -> safe
 * RATIO = 0.8, so exactly 80% -> warning, exactly 100% -> danger.
 */
export function classifyLoad(load: number, allowedLoad: number): LoadStatus {
  if (!(allowedLoad > 0)) return 'danger'
  if (load >= allowedLoad) return 'danger'
  if (load >= allowedLoad * LOAD_WARNING_RATIO) return 'warning'
  return 'safe'
}

export function calculateLoadAnalysis(
  elements: CanvasElement[],
  config: BalconyConfig
): LoadAnalysis {
  const allowedLoad =
    typeof config.allowedLoad === 'number' && config.allowedLoad > 0
      ? config.allowedLoad
      : DEFAULT_ALLOWED_LOAD

  const totalAreaM2 = config.length * config.width
  const totalWeight = elements.reduce((sum, el) => sum + getElementWeight(el), 0)
  const averageLoad = totalAreaM2 > 0 ? totalWeight / totalAreaM2 : 0

  const canvasWidthCm = config.length * 100
  const canvasHeightCm = config.width * 100
  const cellSize = LOAD_CELL_SIZE_CM
  const cols = Math.max(1, Math.ceil(canvasWidthCm / cellSize))
  const rows = Math.max(1, Math.ceil(canvasHeightCm / cellSize))

  const cellWeights: number[][] = Array.from({ length: rows }, () =>
    new Array(cols).fill(0)
  )

  elements.forEach(element => {
    const weight = getElementWeight(element)
    if (weight <= 0) return
    const poly = getElementPolygon(element)
    const footprintArea = polygonArea(poly)
    if (footprintArea <= 0) return
    const weightPerCm2 = weight / footprintArea

    const fp = getElementFootprint(element)
    const startCol = Math.max(0, Math.floor(fp.x / cellSize))
    const endCol = Math.min(cols - 1, Math.ceil((fp.x + fp.width) / cellSize))
    const startRow = Math.max(0, Math.floor(fp.y / cellSize))
    const endRow = Math.min(rows - 1, Math.ceil((fp.y + fp.height) / cellSize))

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const cellX = c * cellSize
        const cellY = r * cellSize
        const cellW = Math.min(cellSize, canvasWidthCm - cellX)
        const cellH = Math.min(cellSize, canvasHeightCm - cellY)
        const overlapArea = polygonRectIntersectionArea(poly, cellX, cellY, cellW, cellH)
        if (overlapArea > 0) {
          cellWeights[r][c] += overlapArea * weightPerCm2
        }
      }
    }
  })

  const cells: LoadCell[] = []
  let maxLocalLoad = 0
  let warningCount = 0
  let dangerCount = 0

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellX = c * cellSize
      const cellY = r * cellSize
      const cellW = Math.min(cellSize, canvasWidthCm - cellX)
      const cellH = Math.min(cellSize, canvasHeightCm - cellY)
      const cellAreaM2 = (cellW * cellH) / 10000
      const weightKg = cellWeights[r][c]
      const loadKgPerM2 = cellAreaM2 > 0 ? weightKg / cellAreaM2 : 0
      const status = classifyLoad(loadKgPerM2, allowedLoad)
      if (loadKgPerM2 > maxLocalLoad) maxLocalLoad = loadKgPerM2
      if (status === 'warning') warningCount++
      if (status === 'danger') dangerCount++
      cells.push({
        col: c,
        row: r,
        x: cellX,
        y: cellY,
        width: cellW,
        height: cellH,
        loadKgPerM2,
        weightKg,
        status
      })
    }
  }

  const averageStatus = classifyLoad(averageLoad, allowedLoad)
  let overallStatus: LoadStatus = 'safe'
  if (dangerCount > 0) {
    overallStatus = 'danger'
  } else if (warningCount > 0 || averageStatus !== 'safe') {
    overallStatus = 'warning'
  }

  return {
    allowedLoad,
    totalWeight,
    totalArea: totalAreaM2,
    averageLoad,
    maxLocalLoad,
    overallStatus,
    cells,
    warningCount,
    dangerCount
  }
}

export function normalizeBalconyConfig(raw: Partial<BalconyConfig> | undefined): BalconyConfig {
  const config = (raw || {}) as Partial<BalconyConfig>
  const posNumber = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
  return {
    length: posNumber(config.length, 4),
    width: posNumber(config.width, 2),
    orientation: config.orientation || 'south',
    floor: posNumber(config.floor, 5),
    gridSize: posNumber(config.gridSize, 20),
    allowedLoad: posNumber(config.allowedLoad, DEFAULT_ALLOWED_LOAD)
  }
}

export function normalizeElement(element: CanvasElement): CanvasElement {
  if (typeof element.weightKg === 'number' && Number.isFinite(element.weightKg)) {
    return element
  }
  return {
    ...element,
    weightKg: getElementWeight(element)
  }
}
