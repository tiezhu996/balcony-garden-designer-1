import type { CanvasElement, BalconyConfig, LoadAssessment, LoadGridCell, ElementWeight, RiskLevel, ShoppingListItem } from '@/types'
import { plants } from '@/mock/plants'
import { furniture } from '@/mock/furniture'

export const DEFAULT_ALLOWABLE_LOAD = 250
export const WARNING_THRESHOLD = 0.8
export const GRID_CELL_SIZE_CM = 20

type Pt = [number, number]

function degreesToRadians(deg: number): number {
  return (deg * Math.PI) / 180
}

function elementCorners(el: CanvasElement): Pt[] {
  const w = el.width * el.scaleX
  const h = el.height * el.scaleY
  const cx = el.x + w / 2
  const cy = el.y + h / 2
  const angle = degreesToRadians(el.rotation || 0)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  const hw = w / 2
  const hh = h / 2
  const local: Pt[] = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]

  return local.map(([lx, ly]) => [
    cx + lx * cos - ly * sin,
    cy + lx * sin + ly * cos
  ])
}

function polygonArea(poly: Pt[]): number {
  if (poly.length < 3) return 0
  let area = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    area += x1 * y2 - x2 * y1
  }
  return Math.abs(area) / 2
}

function clipPolygonAgainstEdge(
  poly: Pt[],
  edge: { inside: (p: Pt) => boolean; intersect: (a: Pt, b: Pt) => Pt }
): Pt[] {
  if (poly.length === 0) return []
  const out: Pt[] = []
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i]
    const prev = poly[(i + poly.length - 1) % poly.length]
    const curIn = edge.inside(cur)
    const prevIn = edge.inside(prev)
    if (curIn) {
      if (!prevIn) out.push(edge.intersect(prev, cur))
      out.push(cur)
    } else if (prevIn) {
      out.push(edge.intersect(prev, cur))
    }
  }
  return out
}

function makeRectEdges(minX: number, minY: number, maxX: number, maxY: number) {
  return [
    {
      inside: ([x]: Pt) => x >= minX,
      intersect: ([x1, y1]: Pt, [x2, y2]: Pt): Pt => {
        const t = (minX - x1) / (x2 - x1)
        return [minX, y1 + t * (y2 - y1)]
      }
    },
    {
      inside: ([x]: Pt) => x <= maxX,
      intersect: ([x1, y1]: Pt, [x2, y2]: Pt): Pt => {
        const t = (maxX - x1) / (x2 - x1)
        return [maxX, y1 + t * (y2 - y1)]
      }
    },
    {
      inside: ([, y]: Pt) => y >= minY,
      intersect: ([x1, y1]: Pt, [x2, y2]: Pt): Pt => {
        const t = (minY - y1) / (y2 - y1)
        return [x1 + t * (x2 - x1), minY]
      }
    },
    {
      inside: ([, y]: Pt) => y <= maxY,
      intersect: ([x1, y1]: Pt, [x2, y2]: Pt): Pt => {
        const t = (maxY - y1) / (y2 - y1)
        return [x1 + t * (x2 - x1), maxY]
      }
    }
  ]
}

function clipPolygonToRect(poly: Pt[], minX: number, minY: number, maxX: number, maxY: number): Pt[] {
  let result = poly
  for (const edge of makeRectEdges(minX, minY, maxX, maxY)) {
    result = clipPolygonAgainstEdge(result, edge)
    if (result.length === 0) break
  }
  return result
}

function classifyRisk(load: number, allowableLoad: number): RiskLevel {
  const ratio = load / allowableLoad
  if (ratio >= 1) return 'danger'
  if (ratio >= WARNING_THRESHOLD) return 'warning'
  return 'safe'
}

function toMeters(cm: number): number {
  return cm / 100
}

function bboxOfPolygon(poly: Pt[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of poly) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return { minX, minY, maxX, maxY }
}

export function calculateLoadAssessment(
  elements: CanvasElement[],
  config: BalconyConfig
): LoadAssessment {
  const allowableLoad = config.loadConfig?.allowableLoad ?? DEFAULT_ALLOWABLE_LOAD
  const totalArea = config.length * config.width
  const canvasWidthCm = config.length * 100
  const canvasHeightCm = config.width * 100

  const cols = Math.ceil(canvasWidthCm / GRID_CELL_SIZE_CM)
  const rows = Math.ceil(canvasHeightCm / GRID_CELL_SIZE_CM)

  const gridLoads: number[][] = Array.from({ length: rows }, () =>
    new Array(cols).fill(0)
  )

  const cellAreaM2 = toMeters(GRID_CELL_SIZE_CM) * toMeters(GRID_CELL_SIZE_CM)

  let totalVisibleWeight = 0
  const elementWeights: ElementWeight[] = []

  for (const element of elements) {
    const weight = element.weight ?? 0
    const w = element.width * element.scaleX
    const h = element.height * element.scaleY
    const elAreaCm2 = w * h
    const elAreaM2 = toMeters(w) * toMeters(h)

    const corners = elementCorners(element)
    const clipped = clipPolygonToRect(corners, 0, 0, canvasWidthCm, canvasHeightCm)
    const clippedAreaCm2 = polygonArea(clipped)
    const visibleWeight = elAreaCm2 > 0 ? (clippedAreaCm2 / elAreaCm2) * weight : 0
    totalVisibleWeight += visibleWeight

    const bb = bboxOfPolygon(clipped)
    const clippedX = clipped.length > 0 ? Math.max(0, bb.minX) : 0
    const clippedY = clipped.length > 0 ? Math.max(0, bb.minY) : 0
    const clippedW = clipped.length > 0 ? Math.min(canvasWidthCm, bb.maxX) - clippedX : 0
    const clippedH = clipped.length > 0 ? Math.min(canvasHeightCm, bb.maxY) - clippedY : 0

    elementWeights.push({
      elementId: element.id,
      name: element.name,
      type: element.type,
      weight: Math.round(visibleWeight * 100) / 100,
      footprintArea: toMeters(clippedW) * toMeters(clippedH),
      x: clippedX,
      y: clippedY,
      width: clippedW,
      height: clippedH
    })

    if (weight <= 0 || clipped.length === 0 || elAreaM2 <= 0) continue

    const startCol = Math.max(0, Math.floor(bb.minX / GRID_CELL_SIZE_CM))
    const endCol = Math.min(cols - 1, Math.floor(bb.maxX / GRID_CELL_SIZE_CM))
    const startRow = Math.max(0, Math.floor(bb.minY / GRID_CELL_SIZE_CM))
    const endRow = Math.min(rows - 1, Math.floor(bb.maxY / GRID_CELL_SIZE_CM))

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const cellMinX = c * GRID_CELL_SIZE_CM
        const cellMinY = r * GRID_CELL_SIZE_CM
        const cellMaxX = cellMinX + GRID_CELL_SIZE_CM
        const cellMaxY = cellMinY + GRID_CELL_SIZE_CM

        const cellIntersection = clipPolygonToRect(clipped, cellMinX, cellMinY, cellMaxX, cellMaxY)
        const intersectAreaCm2 = polygonArea(cellIntersection)

        if (intersectAreaCm2 > 1e-6) {
          const intersectAreaM2 = intersectAreaCm2 / 10000
          const loadContribution = (intersectAreaM2 / elAreaM2) * weight
          gridLoads[r][c] += loadContribution / cellAreaM2
        }
      }
    }
  }

  const totalWeight = elements.reduce((sum, el) => sum + (el.weight ?? 0), 0)
  const averageLoad = totalArea > 0 ? totalVisibleWeight / totalArea : 0

  const allLoadCells: LoadGridCell[] = []
  const riskZones: LoadGridCell[] = []
  let maxLocalLoad = 0

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const load = Math.round(gridLoads[r][c] * 100) / 100
      if (load > 0.01) {
        const riskLevel = classifyRisk(load, allowableLoad)
        maxLocalLoad = Math.max(maxLocalLoad, load)
        const cell: LoadGridCell = {
          x: c * GRID_CELL_SIZE_CM,
          y: r * GRID_CELL_SIZE_CM,
          width: GRID_CELL_SIZE_CM,
          height: GRID_CELL_SIZE_CM,
          load,
          riskLevel
        }
        allLoadCells.push(cell)
        if (riskLevel !== 'safe') {
          riskZones.push(cell)
        }
      }
    }
  }

  const overallRiskLevel: RiskLevel = classifyRisk(Math.max(averageLoad, maxLocalLoad), allowableLoad)

  const suggestions: string[] = []
  if (overallRiskLevel === 'danger') {
    suggestions.push('⚠️ 局部区域荷载已超过允许值，存在安全风险，建议减少重物或分散摆放')
  } else if (overallRiskLevel === 'warning') {
    suggestions.push('⚠️ 部分区域荷载接近上限，建议合理分散重物位置')
  }
  if (averageLoad > allowableLoad * WARNING_THRESHOLD && maxLocalLoad <= allowableLoad) {
    suggestions.push('平均荷载较高，整体重量偏大，建议控制总重量')
  }
  if (suggestions.length === 0) {
    suggestions.push('✅ 承重状态良好，荷载分布在安全范围内')
  }

  return {
    totalWeight: Math.round(totalVisibleWeight * 100) / 100,
    totalArea,
    averageLoad: Math.round(averageLoad * 100) / 100,
    allowableLoad,
    overallRiskLevel,
    elementWeights,
    riskZones,
    allLoadCells,
    maxLocalLoad: Math.round(maxLocalLoad * 100) / 100,
    suggestions
  }
}

export function generateShoppingListWithWeight(elements: CanvasElement[]): ShoppingListItem[] {
  const itemMap = new Map<string, ShoppingListItem>()

  elements.forEach(element => {
    const key = element.plantId || element.id.substring(0, 2)

    if (element.type === 'plant' && element.plantId) {
      const plant = plants.find(p => p.id === element.plantId)
      if (plant) {
        if (!itemMap.has(key)) {
          itemMap.set(key, {
            name: plant.name,
            type: element.type,
            plantId: plant.id,
            specification: `成熟尺寸: ${plant.matureSize.width}×${plant.matureSize.height}cm`,
            quantity: 0,
            price: plant.price,
            totalPrice: 0,
            unitWeight: plant.weight,
            totalWeight: 0
          })
        }
        const item = itemMap.get(key)!
        item.quantity++
        item.totalPrice = item.price * item.quantity
        item.totalWeight = Math.round(item.unitWeight * item.quantity * 100) / 100
      }
    } else {
      const furn = furniture.find(f => f.name === element.name)
      if (furn) {
        if (!itemMap.has(key)) {
          itemMap.set(key, {
            name: furn.name,
            type: furn.type,
            specification: `尺寸: ${furn.width}×${furn.height}cm`,
            quantity: 0,
            price: furn.price,
            totalPrice: 0,
            unitWeight: furn.weight,
            totalWeight: 0
          })
        }
        const item = itemMap.get(key)!
        item.quantity++
        item.totalPrice = item.price * item.quantity
        item.totalWeight = Math.round(item.unitWeight * item.quantity * 100) / 100
      }
    }
  })

  return Array.from(itemMap.values())
}

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case 'safe': return '#22c55e'
    case 'warning': return '#f59e0b'
    case 'danger': return '#ef4444'
  }
}

export function getRiskLabel(level: RiskLevel): string {
  switch (level) {
    case 'safe': return '安全'
    case 'warning': return '警告'
    case 'danger': return '危险'
  }
}

export function getElementWeightForCanvas(element: Omit<CanvasElement, 'id' | 'weight'>, plantId?: string): number {
  if (element.type === 'plant' && plantId) {
    const plant = plants.find(p => p.id === plantId)
    return plant?.weight ?? 0
  }
  const furn = furniture.find(f => f.name === element.name)
  return furn?.weight ?? 0
}

export function normalizeBalconyConfig(config: Partial<BalconyConfig> | undefined): BalconyConfig {
  const defaults: BalconyConfig = {
    length: 4,
    width: 2,
    orientation: 'south',
    floor: 5,
    gridSize: 20,
    loadConfig: {
      allowableLoad: DEFAULT_ALLOWABLE_LOAD
    }
  }
  if (!config) return defaults
  return {
    ...defaults,
    ...config,
    loadConfig: {
      ...defaults.loadConfig,
      ...(config.loadConfig || {})
    }
  }
}

export function inferWeightFromName(name: string, type: string): number {
  const plantMatch = plants.find(p => p.name === name)
  if (plantMatch) return plantMatch.weight
  const furnMatch = furniture.find(f => f.name === name)
  if (furnMatch) return furnMatch.weight
  return 0
}

export { polygonArea, clipPolygonToRect, elementCorners, bboxOfPolygon }
