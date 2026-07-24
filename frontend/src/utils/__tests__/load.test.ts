import { describe, it, expect } from 'vitest'
import type { CanvasElement, BalconyConfig } from '@/types'
import {
  calculateLoadAssessment,
  normalizeBalconyConfig,
  inferWeightFromName,
  generateShoppingListWithWeight,
  DEFAULT_ALLOWABLE_LOAD,
  WARNING_THRESHOLD,
  GRID_CELL_SIZE_CM,
  polygonArea,
  clipPolygonToRect,
  elementCorners
} from '@/utils/load'

function makeEl(overrides: Partial<CanvasElement> = {}): CanvasElement {
  return {
    id: `el-${Math.random().toString(36).slice(2, 8)}`,
    type: 'plant',
    x: 100,
    y: 100,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    width: 25,
    height: 25,
    weight: 8,
    season: 'spring',
    name: '月季',
    icon: '🌹',
    price: 10,
    ...overrides
  }
}

function cfg(overrides?: Partial<BalconyConfig>): BalconyConfig {
  return normalizeBalconyConfig({
    length: 4,
    width: 2,
    orientation: 'south',
    floor: 5,
    gridSize: 20,
    ...overrides
  })
}

const CELL_AREA_M2 = (GRID_CELL_SIZE_CM / 100) * (GRID_CELL_SIZE_CM / 100)

describe('几何基础 - polygonArea', () => {
  it('矩形面积计算正确', () => {
    const rect: [number, number][] = [[0, 0], [100, 0], [100, 50], [0, 50]]
    expect(polygonArea(rect)).toBeCloseTo(5000, 0)
  })

  it('正方形面积计算正确', () => {
    const square: [number, number][] = [[0, 0], [40, 0], [40, 40], [0, 40]]
    expect(polygonArea(square)).toBeCloseTo(1600, 0)
  })

  it('三角形面积计算正确', () => {
    const tri: [number, number][] = [[0, 0], [100, 0], [50, 50]]
    expect(polygonArea(tri)).toBeCloseTo(2500, 0)
  })

  it('空多边形面积为0', () => {
    expect(polygonArea([])).toBe(0)
    expect(polygonArea([[0, 0]])).toBe(0)
    expect(polygonArea([[0, 0], [10, 10]])).toBe(0)
  })
})

describe('几何基础 - clipPolygonToRect', () => {
  it('完全在裁剪框内的矩形不变', () => {
    const poly: [number, number][] = [[10, 10], [50, 10], [50, 50], [10, 50]]
    const clipped = clipPolygonToRect(poly, 0, 0, 100, 100)
    expect(polygonArea(clipped)).toBeCloseTo(polygonArea(poly), 1)
  })

  it('完全在裁剪框外的矩形返回空', () => {
    const poly: [number, number][] = [[200, 200], [250, 200], [250, 250], [200, 250]]
    const clipped = clipPolygonToRect(poly, 0, 0, 100, 100)
    expect(clipped.length).toBe(0)
  })

  it('左边界裁剪 - 矩形一半在框内', () => {
    const poly: [number, number][] = [[-20, 0], [20, 0], [20, 40], [-20, 40]]
    const clipped = clipPolygonToRect(poly, 0, 0, 100, 100)
    expect(polygonArea(clipped)).toBeCloseTo(800, 0)
  })

  it('多边界裁剪 - 角部裁剪', () => {
    const poly: [number, number][] = [[-10, -10], [10, -10], [10, 10], [-10, 10]]
    const clipped = clipPolygonToRect(poly, 0, 0, 100, 100)
    expect(polygonArea(clipped)).toBeCloseTo(100, 0)
  })
})

describe('几何基础 - elementCorners', () => {
  it('0度旋转角点正确', () => {
    const el = makeEl({ x: 0, y: 0, width: 40, height: 20, rotation: 0 })
    const corners = elementCorners(el)
    expect(corners).toHaveLength(4)
    expect(corners[0][0]).toBeCloseTo(0, 1)
    expect(corners[0][1]).toBeCloseTo(0, 1)
    expect(corners[2][0]).toBeCloseTo(40, 1)
    expect(corners[2][1]).toBeCloseTo(20, 1)
  })

  it('90度旋转 - 矩形角点位置', () => {
    const el = makeEl({ x: 0, y: 0, width: 40, height: 20, rotation: 90 })
    const corners = elementCorners(el)
    expect(polygonArea(corners)).toBeCloseTo(800, 0)
  })

  it('旋转和缩放不改变面积', () => {
    const el0 = makeEl({ width: 40, height: 30, rotation: 0, scaleX: 1, scaleY: 1 })
    const el45 = makeEl({ width: 40, height: 30, rotation: 45, scaleX: 1, scaleY: 1 })
    const el180 = makeEl({ width: 40, height: 30, rotation: 180, scaleX: 1, scaleY: 1 })
    expect(polygonArea(elementCorners(el0))).toBeCloseTo(1200, 0)
    expect(polygonArea(elementCorners(el45))).toBeCloseTo(1200, 0)
    expect(polygonArea(elementCorners(el180))).toBeCloseTo(1200, 0)
  })

  it('负角度旋转面积不变', () => {
    const elPos = makeEl({ width: 40, height: 30, rotation: 30 })
    const elNeg = makeEl({ width: 40, height: 30, rotation: -30 })
    expect(polygonArea(elementCorners(elPos))).toBeCloseTo(polygonArea(elementCorners(elNeg)), 1)
  })

  it('scaleX/scaleY放大角点正确', () => {
    const el = makeEl({ width: 20, height: 20, scaleX: 2, scaleY: 1 })
    const corners = elementCorners(el)
    expect(polygonArea(corners)).toBeCloseTo(800, 0)
  })
})

describe('重量守恒', () => {
  function sumDistributed(a: ReturnType<typeof calculateLoadAssessment>): number {
    let sum = 0
    for (const z of a.allLoadCells) sum += z.load * CELL_AREA_M2
    return sum
  }

  it('完全在画布内的元素: 网格分配重量总和 = 元素重量', () => {
    const el = makeEl({ x: 100, y: 50, weight: 10, width: 40, height: 40, rotation: 0 })
    const a = calculateLoadAssessment([el], cfg())
    expect(sumDistributed(a)).toBeCloseTo(el.weight!, 0.5)
    expect(a.totalWeight).toBeCloseTo(el.weight!, 0.1)
  })

  it('45度旋转元素: 网格分配重量总和守恒', () => {
    const el = makeEl({ x: 100, y: 50, weight: 16, width: 40, height: 40, rotation: 45 })
    const a = calculateLoadAssessment([el], cfg())
    expect(sumDistributed(a)).toBeCloseTo(el.weight!, 0.5)
    expect(a.totalWeight).toBeCloseTo(el.weight!, 0.1)
  })

  it('多个元素: 总网格分配 = 总可见重量', () => {
    const els = [
      makeEl({ x: 50, y: 50, weight: 8, width: 30, height: 30 }),
      makeEl({ x: 150, y: 50, weight: 12, width: 40, height: 40 }),
      makeEl({ x: 250, y: 100, weight: 4, width: 20, height: 20, rotation: 30 })
    ]
    const a = calculateLoadAssessment(els, cfg())
    const expectedTotal = els.reduce((s, e) => s + (e.weight ?? 0), 0)
    expect(sumDistributed(a)).toBeCloseTo(expectedTotal, 0.5)
    expect(a.totalWeight).toBeCloseTo(expectedTotal, 0.1)
  })

  it('缩放元素: 重量守恒', () => {
    const el = makeEl({ x: 100, y: 50, weight: 20, width: 20, height: 20, scaleX: 2, scaleY: 2 })
    const a = calculateLoadAssessment([el], cfg())
    expect(sumDistributed(a)).toBeCloseTo(el.weight!, 0.5)
  })

  it('重叠元素: 荷载正确累加且各自守恒', () => {
    const el1 = makeEl({ x: 100, y: 50, weight: 10, width: 40, height: 40 })
    const el2 = makeEl({ x: 100, y: 50, weight: 10, width: 40, height: 40 })
    const single = calculateLoadAssessment([el1], cfg())
    const doubled = calculateLoadAssessment([el1, el2], cfg())
    expect(doubled.totalWeight).toBeCloseTo(20, 0.1)
    expect(doubled.maxLocalLoad).toBeCloseTo(single.maxLocalLoad * 2, 0)
    expect(sumDistributed(doubled)).toBeCloseTo(sumDistributed(single) * 2, 0.5)
  })

  it('半幅裁剪元素: 网格分配重量 = 可见重量', () => {
    const el = makeEl({ x: -20, y: 50, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(sumDistributed(a)).toBeCloseTo(a.totalWeight, 0.2)
    expect(a.totalWeight).toBeCloseTo(5, 0.2)
  })

  it('任意角度旋转(0-360): 网格分配重量守恒', () => {
    for (const angle of [0, 15, 30, 45, 60, 90, 120, 135, 180, 225, 270, 315, 350]) {
      const el = makeEl({ x: 100, y: 50, weight: 12, width: 40, height: 30, rotation: angle })
      const a = calculateLoadAssessment([el], cfg())
      expect(sumDistributed(a), `角度${angle}度: 分配重量应≈12kg`).toBeCloseTo(12, 0.5)
    }
  })

  it('负角度旋转: 网格分配重量守恒', () => {
    for (const angle of [-15, -30, -45, -90, -180]) {
      const el = makeEl({ x: 100, y: 50, weight: 10, width: 35, height: 25, rotation: angle })
      const a = calculateLoadAssessment([el], cfg())
      expect(sumDistributed(a), `负角度${angle}度: 分配重量应≈10kg`).toBeCloseTo(10, 0.5)
    }
  })
})

describe('边缘裁剪', () => {
  it('元素完全在画布外: 总重量和局部荷载为0', () => {
    const el = makeEl({ x: 500, y: 500, weight: 50, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBe(0)
    expect(a.maxLocalLoad).toBe(0)
    expect(a.riskZones.length).toBe(0)
  })

  it('元素半幅超出左边界: 可见重量约为一半', () => {
    const el = makeEl({ x: -20, y: 50, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBeCloseTo(5, 0.2)
  })

  it('元素半幅超出右边界(400cm): 可见重量约为一半', () => {
    const el = makeEl({ x: 380, y: 50, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBeCloseTo(5, 0.2)
  })

  it('元素半幅超出上边界: 可见重量约为一半', () => {
    const el = makeEl({ x: 100, y: -20, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBeCloseTo(5, 0.2)
  })

  it('元素半幅超出下边界(200cm): 可见重量约为一半', () => {
    const el = makeEl({ x: 100, y: 180, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBeCloseTo(5, 0.2)
  })

  it('元素仅角部在画布内: 可见重量很小但>0', () => {
    const el = makeEl({ x: -30, y: -30, weight: 100, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBeGreaterThan(0)
    expect(a.totalWeight).toBeLessThan(50)
  })

  it('平均荷载与总重量口径一致(含裁剪)', () => {
    const el = makeEl({ x: -20, y: 50, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.averageLoad).toBeCloseTo(a.totalWeight / a.totalArea, 0.01)
  })
})

describe('旋转方向和角度', () => {
  it('0度和180度: 相同位置相同占地', () => {
    const a0 = calculateLoadAssessment([makeEl({ rotation: 0, x: 100, y: 50 })], cfg())
    const a180 = calculateLoadAssessment([makeEl({ rotation: 180, x: 100, y: 50 })], cfg())
    expect(a0.totalWeight).toBeCloseTo(a180.totalWeight, 1)
    expect(a0.maxLocalLoad).toBeCloseTo(a180.maxLocalLoad, 1)
  })

  it('30度和-30度: 最大局部荷载相同(镜像对称)', () => {
    const a30 = calculateLoadAssessment([makeEl({ rotation: 30, x: 100, y: 50, width: 40, height: 30 })], cfg())
    const aNeg30 = calculateLoadAssessment([makeEl({ rotation: -30, x: 100, y: 50, width: 40, height: 30 })], cfg())
    expect(a30.maxLocalLoad).toBeCloseTo(aNeg30.maxLocalLoad, 0.5)
    expect(a30.totalWeight).toBeCloseTo(aNeg30.totalWeight, 0.1)
  })

  it('90度旋转: 矩形占地互换但总面积相同', () => {
    const a0 = calculateLoadAssessment([makeEl({ rotation: 0, width: 60, height: 30, x: 100, y: 50 })], cfg())
    const a90 = calculateLoadAssessment([makeEl({ rotation: 90, width: 60, height: 30, x: 100, y: 50 })], cfg())
    expect(a0.totalWeight).toBeCloseTo(a90.totalWeight, 0.1)
  })

  it('45度旋转正方形: 占地面积大于原正方形(包围盒增大)', () => {
    const el0 = makeEl({ rotation: 0, x: 100, y: 50, width: 40, height: 40 })
    const el45 = makeEl({ rotation: 45, x: 100, y: 50, width: 40, height: 40 })
    const a0 = calculateLoadAssessment([el0], cfg())
    const a45 = calculateLoadAssessment([el45], cfg())
    expect(a0.totalWeight).toBeCloseTo(a45.totalWeight, 0.1)
    expect(a45.riskZones.length).toBeGreaterThanOrEqual(a0.riskZones.length)
  })

  it('任意角度旋转: 总重量不变', () => {
    for (const angle of [0, 10, 23, 45, 67, 90, 135, 200, 270, 350]) {
      const a = calculateLoadAssessment([makeEl({ rotation: angle, weight: 10, x: 100, y: 50, width: 40, height: 30 })], cfg())
      expect(a.totalWeight, `角度${angle}度总重量应为10kg`).toBeCloseTo(10, 0.1)
    }
  })
})

describe('风险阈值', () => {
  it('空画布: safe', () => {
    expect(calculateLoadAssessment([], cfg()).overallRiskLevel).toBe('safe')
  })

  it('轻载: safe', () => {
    const a = calculateLoadAssessment([makeEl({ weight: 4 })], cfg())
    expect(a.overallRiskLevel).toBe('safe')
  })

  it('边界值: 荷载刚好80%为warning', () => {
    const testCfg = cfg({ loadConfig: { allowableLoad: 100 } })
    const totalArea = 4 * 2
    const targetWeight = 100 * WARNING_THRESHOLD * totalArea
    const el = makeEl({ weight: targetWeight, width: 200, height: 150, x: 50, y: 20 })
    const a = calculateLoadAssessment([el], testCfg)
    expect(a.overallRiskLevel === 'warning' || a.overallRiskLevel === 'danger').toBe(true)
  })

  it('边界值: 荷载刚好100%为danger', () => {
    const testCfg = cfg({ loadConfig: { allowableLoad: 100 } })
    const totalArea = 4 * 2
    const el = makeEl({ weight: 100 * totalArea, width: 300, height: 150, x: 50, y: 20 })
    const a = calculateLoadAssessment([el], testCfg)
    expect(a.overallRiskLevel).toBe('danger')
  })

  it('集中超载: danger', () => {
    const els: CanvasElement[] = []
    for (let i = 0; i < 30; i++) {
      els.push(makeEl({ weight: 20, width: 20, height: 20, x: 0, y: 0 }))
    }
    expect(calculateLoadAssessment(els, cfg()).overallRiskLevel).toBe('danger')
  })

  it('自定义低允许荷载: 更易触发警告', () => {
    const strict = cfg({ loadConfig: { allowableLoad: 50 } })
    const lenient = cfg({ loadConfig: { allowableLoad: 500 } })
    const el = makeEl({ weight: 50, width: 40, height: 40, x: 100, y: 50 })
    expect(calculateLoadAssessment([el], strict).overallRiskLevel).not.toBe('safe')
    expect(calculateLoadAssessment([el], lenient).overallRiskLevel).toBe('safe')
  })
})

describe('旧数据兼容', () => {
  it('缺少loadConfig: 使用默认允许荷载', () => {
    const oldCfg = normalizeBalconyConfig({ length: 3, width: 1.5, orientation: 'east', floor: 10, gridSize: 10 } as any)
    expect(oldCfg.loadConfig.allowableLoad).toBe(DEFAULT_ALLOWABLE_LOAD)
    expect(oldCfg.length).toBe(3)
    expect(oldCfg.width).toBe(1.5)
  })

  it('undefined config: 返回默认配置', () => {
    const d = normalizeBalconyConfig(undefined)
    expect(d.loadConfig.allowableLoad).toBe(DEFAULT_ALLOWABLE_LOAD)
    expect(d.length).toBe(4)
  })

  it('inferWeightFromName: 已知植物名称返回正确重量', () => {
    expect(inferWeightFromName('月季', 'plant')).toBe(8)
    expect(inferWeightFromName('发财树', 'plant')).toBe(18)
    expect(inferWeightFromName('多肉组合', 'plant')).toBe(1.5)
  })

  it('inferWeightFromName: 已知家具名称返回正确重量', () => {
    expect(inferWeightFromName('小方桌', 'table')).toBe(12)
    expect(inferWeightFromName('三层花架', 'shelf')).toBe(8)
    expect(inferWeightFromName('水泥花盆', 'pot')).toBe(6)
  })

  it('inferWeightFromName: 未知物品返回0', () => {
    expect(inferWeightFromName('不存在的物品', 'plant')).toBe(0)
  })

  it('元素weight为0时通过名称推断(loadFromPlan逻辑)', () => {
    const legacyEl = makeEl({ weight: 0, name: '月季', type: 'plant' })
    const inferredWeight = (legacyEl.weight === 0) ? inferWeightFromName(legacyEl.name, legacyEl.type) : legacyEl.weight
    expect(inferredWeight).toBe(8)
  })

  it('元素weight为undefined时通过名称推断', () => {
    const legacyEl = { ...makeEl(), weight: undefined } as any
    const w = (legacyEl.weight != null && legacyEl.weight > 0) ? legacyEl.weight : inferWeightFromName(legacyEl.name, legacyEl.type)
    expect(w).toBe(8)
  })
})

describe('采购清单重量', () => {
  it('单件重量和合计重量正确', () => {
    const els = [
      makeEl({ plantId: 'p1', name: '月季', weight: 8, type: 'plant' }),
      makeEl({ plantId: 'p1', name: '月季', weight: 8, type: 'plant' }),
      makeEl({ name: '小方桌', weight: 12, type: 'table' })
    ]
    const list = generateShoppingListWithWeight(els)

    const rose = list.find(i => i.name === '月季')
    expect(rose).toBeDefined()
    expect(rose!.quantity).toBe(2)
    expect(rose!.unitWeight).toBe(8)
    expect(rose!.totalWeight).toBe(16)

    const table = list.find(i => i.name === '小方桌')
    expect(table).toBeDefined()
    expect(table!.quantity).toBe(1)
    expect(table!.totalWeight).toBe(12)

    const totalWeight = list.reduce((s, i) => s + i.totalWeight, 0)
    expect(totalWeight).toBeCloseTo(28, 0.1)
  })

  it('空清单返回空数组', () => {
    expect(generateShoppingListWithWeight([])).toEqual([])
  })
})

describe('平均荷载计算', () => {
  it('平均荷载 = 可见总重量 / 阳台面积', () => {
    const els = [makeEl({ weight: 16, x: 100, y: 50, width: 40, height: 40 })]
    const a = calculateLoadAssessment(els, cfg())
    expect(a.averageLoad).toBeCloseTo(16 / 8, 0.01)
    expect(a.totalArea).toBe(8)
  })

  it('大面积阳台: 平均荷载更低', () => {
    const bigCfg = cfg({ length: 10, width: 5 })
    const a = calculateLoadAssessment([makeEl({ weight: 100, width: 100, height: 100, x: 200, y: 200 })], bigCfg)
    expect(a.totalArea).toBe(50)
    expect(a.averageLoad).toBeCloseTo(2, 0.1)
  })
})

describe('窄小交叠', () => {
  it('两个元素仅边缘重叠: 重叠单元荷载≈两者之和', () => {
    const el1 = makeEl({ x: 100, y: 50, weight: 10, width: 40, height: 40 })
    const el2 = makeEl({ x: 120, y: 50, weight: 10, width: 40, height: 40 })
    const a = calculateLoadAssessment([el1, el2], cfg())

    let sumFromZones = 0
    for (const z of a.allLoadCells) sumFromZones += z.load * CELL_AREA_M2
    expect(sumFromZones).toBeCloseTo(20, 0.5)
    expect(a.totalWeight).toBeCloseTo(20, 0.1)
  })

  it('非常小的元素仍可产生荷载', () => {
    const el = makeEl({ x: 100, y: 100, weight: 1, width: 10, height: 10 })
    const a = calculateLoadAssessment([el], cfg())
    expect(a.totalWeight).toBeGreaterThan(0)
  })

  it('两元素完全重叠: 最大荷载约为单元素的2倍', () => {
    const el1 = makeEl({ x: 100, y: 50, weight: 10, width: 40, height: 40 })
    const el2 = makeEl({ x: 100, y: 50, weight: 10, width: 40, height: 40 })
    const single = calculateLoadAssessment([el1], cfg())
    const doubled = calculateLoadAssessment([el1, el2], cfg())
    expect(doubled.maxLocalLoad).toBeCloseTo(single.maxLocalLoad * 2, 0)
  })
})
