import type {
  CanvasElement,
  BalconyConfig,
  ElementType,
  RiskLevel,
  LoadCell,
  WeightAnalysis
} from '@/types'
import { plants } from '@/mock/plants'
import { furniture } from '@/mock/furniture'

// 阳台默认允许荷载（kg/㎡）。住宅阳台常见设计值约 250 kg/㎡，
// 旧方案未配置 allowedLoad 时使用该默认值。
export const DEFAULT_ALLOWED_LOAD = 250

// 旧数据（元素缺失 weight 字段）时，按元素类型回退的重量估算（kg）。
const FALLBACK_WEIGHT_BY_TYPE: Record<ElementType, number> = {
  plant: 5,
  pot: 5,
  shelf: 5,
  table: 12,
  chair: 6,
  lamp: 0.5
}

/**
 * 解析单个元素的重量（kg）。
 * 优先使用元素自身的 weight；旧数据缺失时，依次尝试从植物库、
 * 家具库按 plantId / name 回填，最后回退到按类型的经验估值。
 * 保证任何历史方案都能得到一个可用的重量值。
 */
export function resolveElementWeight(element: CanvasElement): number {
  if (typeof element.weight === 'number' && element.weight >= 0) {
    return element.weight
  }

  if (element.plantId) {
    const plant = plants.find(p => p.id === element.plantId)
    if (plant && typeof plant.weight === 'number') {
      return plant.weight
    }
  }

  const furn = furniture.find(f => f.name === element.name)
  if (furn && typeof furn.weight === 'number') {
    return furn.weight
  }

  return FALLBACK_WEIGHT_BY_TYPE[element.type] ?? 0
}

/**
 * 归一化允许荷载：非法或缺失时回退到默认值。
 */
export function resolveAllowedLoad(config: Pick<BalconyConfig, 'allowedLoad'>): number {
  const value = config.allowedLoad
  if (typeof value === 'number' && value > 0) {
    return value
  }
  return DEFAULT_ALLOWED_LOAD
}

/**
 * 根据荷载与允许荷载判定风险等级，固定三档：
 * - safe   安全：荷载 < 80% 允许荷载
 * - warning 警告：80% 允许荷载 ≤ 荷载 < 允许荷载（正好 80% 记为警告）
 * - danger 危险：荷载 ≥ 允许荷载（正好 100% 记为危险）
 */
export function riskLevelFromLoad(load: number, allowedLoad: number): RiskLevel {
  if (allowedLoad <= 0) return 'danger'
  if (load >= allowedLoad) return 'danger'
  if (load >= allowedLoad * 0.8) return 'warning'
  return 'safe'
}

export interface Point {
  x: number
  y: number
}

/**
 * 计算元素在画布上的实际占地多边形（单位 cm）。
 * 元素为 (width*scaleX) × (height*scaleY) 的矩形，左上角位于 (x, y)，
 * 绕左上角旋转 rotation 度（与 fabric 分组 originX/originY = left/top 一致）。
 */
export function elementFootprint(element: CanvasElement): Point[] {
  const w = Math.max(0, element.width * element.scaleX)
  const h = Math.max(0, element.height * element.scaleY)
  const rad = (element.rotation || 0) * (Math.PI / 180)
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const local: Array<[number, number]> = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h]
  ]
  return local.map(([lx, ly]) => ({
    x: element.x + lx * cos - ly * sin,
    y: element.y + lx * sin + ly * cos
  }))
}

// 多边形面积（鞋带公式，返回绝对值）。
export function polygonArea(points: Point[]): number {
  if (points.length < 3) return 0
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2
}

// Sutherland–Hodgman：用一条半平面裁剪凸/凹多边形。
// inside(p) 为 true 表示点在保留侧；intersect 求边与裁剪线的交点。
function clipAgainstEdge(
  polygon: Point[],
  inside: (p: Point) => boolean,
  intersect: (a: Point, b: Point) => Point
): Point[] {
  if (polygon.length === 0) return polygon
  const output: Point[] = []
  for (let i = 0; i < polygon.length; i++) {
    const current = polygon[i]
    const prev = polygon[(i + polygon.length - 1) % polygon.length]
    const currentInside = inside(current)
    const prevInside = inside(prev)
    if (currentInside) {
      if (!prevInside) output.push(intersect(prev, current))
      output.push(current)
    } else if (prevInside) {
      output.push(intersect(prev, current))
    }
  }
  return output
}

/**
 * 将多边形裁剪到一个轴对齐矩形 [rx, rx+rw] × [ry, ry+rh]。
 * 网格单元与阳台边界都是轴对齐矩形，因此可复用；由于网格单元本身
 * 只在阳台范围内生成，裁剪到单元即等价于裁剪到画布边界。
 */
export function clipPolygonToRect(
  points: Point[],
  rx: number,
  ry: number,
  rw: number,
  rh: number
): Point[] {
  const right = rx + rw
  const bottom = ry + rh
  let poly = points
  // 左边界 x >= rx
  poly = clipAgainstEdge(
    poly,
    p => p.x >= rx,
    (a, b) => {
      const t = (rx - a.x) / (b.x - a.x)
      return { x: rx, y: a.y + t * (b.y - a.y) }
    }
  )
  // 右边界 x <= right
  poly = clipAgainstEdge(
    poly,
    p => p.x <= right,
    (a, b) => {
      const t = (right - a.x) / (b.x - a.x)
      return { x: right, y: a.y + t * (b.y - a.y) }
    }
  )
  // 上边界 y >= ry
  poly = clipAgainstEdge(
    poly,
    p => p.y >= ry,
    (a, b) => {
      const t = (ry - a.y) / (b.y - a.y)
      return { x: a.x + t * (b.x - a.x), y: ry }
    }
  )
  // 下边界 y <= bottom
  poly = clipAgainstEdge(
    poly,
    p => p.y <= bottom,
    (a, b) => {
      const t = (bottom - a.y) / (b.y - a.y)
      return { x: a.x + t * (b.x - a.x), y: bottom }
    }
  )
  return poly
}

// 多边形的轴对齐包围盒，用于快速剔除无重叠的网格单元。
function boundingBox(points: Point[]) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { minX, minY, maxX, maxY }
}

interface ElementFootprint {
  points: Point[]
  bbox: ReturnType<typeof boundingBox>
  // 单位面积重量密度（kg/cm²），按完整占地面积计算，保证重量守恒。
  density: number
}

/**
 * 计算阳台承重分析：总重量、平均荷载、整体风险，以及按网格划分的
 * 局部荷载与超载风险区域。
 *
 * 局部荷载模型：元素重量在其“旋转+缩放后的实际占地多边形”内均匀分布，
 * 密度 = 重量 / 完整占地面积；每个网格单元累计 密度 × (占地多边形 ∩ 单元) 面积，
 * 得到该单元承重，单元荷载 = 单元累计重量 / 单元面积（kg/㎡）。
 * 由于网格只在阳台范围内生成，超出画布边界（贴边悬空）的部分不计入任何单元，
 * 从而自然处理边界；对完全位于阳台内的元素，各单元分摊之和精确等于其重量（守恒）。
 */
export function calculateWeightAnalysis(
  elements: CanvasElement[],
  config: BalconyConfig
): WeightAnalysis {
  const allowedLoad = resolveAllowedLoad(config)

  // 阳台面积（㎡）与画布尺寸（cm）
  const area = Math.max(0, config.length * config.width)
  const balconyWidthCm = config.length * 100
  const balconyHeightCm = config.width * 100

  const totalWeight = elements.reduce((sum, el) => sum + resolveElementWeight(el), 0)
  const averageLoad = area > 0 ? totalWeight / area : 0
  const overallRisk = riskLevelFromLoad(averageLoad, allowedLoad)

  // 预计算各元素的占地多边形、包围盒与密度
  const footprints: ElementFootprint[] = []
  for (const el of elements) {
    const points = elementFootprint(el)
    const fullArea = polygonArea(points)
    if (fullArea <= 0) continue
    footprints.push({
      points,
      bbox: boundingBox(points),
      density: resolveElementWeight(el) / fullArea
    })
  }

  // 网格单元边长（cm），至少 10cm，避免非法配置导致死循环
  const gridSize = config.gridSize > 0 ? config.gridSize : 20
  const cells: LoadCell[] = []
  let peakLoad = 0

  if (area > 0 && balconyWidthCm > 0 && balconyHeightCm > 0) {
    for (let cy = 0; cy < balconyHeightCm; cy += gridSize) {
      const cellHeight = Math.min(gridSize, balconyHeightCm - cy)
      for (let cx = 0; cx < balconyWidthCm; cx += gridSize) {
        const cellWidth = Math.min(gridSize, balconyWidthCm - cx)
        const cellAreaM2 = (cellWidth * cellHeight) / 10000
        if (cellAreaM2 <= 0) continue

        let cellWeight = 0
        for (const fp of footprints) {
          // 包围盒快速剔除：无重叠直接跳过
          if (
            fp.bbox.maxX <= cx ||
            fp.bbox.minX >= cx + cellWidth ||
            fp.bbox.maxY <= cy ||
            fp.bbox.minY >= cy + cellHeight
          ) {
            continue
          }
          const clipped = clipPolygonToRect(fp.points, cx, cy, cellWidth, cellHeight)
          const overlapArea = polygonArea(clipped)
          if (overlapArea <= 0) continue
          cellWeight += fp.density * overlapArea
        }

        const load = cellWeight / cellAreaM2
        if (load > peakLoad) peakLoad = load

        cells.push({
          x: cx,
          y: cy,
          width: cellWidth,
          height: cellHeight,
          weight: cellWeight,
          load,
          risk: riskLevelFromLoad(load, allowedLoad)
        })
      }
    }
  }

  const riskCells = cells.filter(cell => cell.risk !== 'safe')

  return {
    allowedLoad,
    totalWeight,
    area,
    averageLoad,
    overallRisk,
    peakLoad,
    cells,
    riskCells
  }
}

// 风险等级的中文标签，供 UI 复用。
export const riskLabelMap: Record<RiskLevel, string> = {
  safe: '安全',
  warning: '警告',
  danger: '危险'
}

// 风险等级配色，供面板与画布叠加复用。
export const riskColorMap: Record<RiskLevel, string> = {
  safe: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444'
}
