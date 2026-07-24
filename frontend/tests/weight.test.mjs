import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateWeightAnalysis,
  resolveElementWeight,
  resolveAllowedLoad,
  riskLevelFromLoad,
  elementFootprint,
  polygonArea,
  clipPolygonToRect,
  DEFAULT_ALLOWED_LOAD
} from '@/utils/weight.ts'
import { generateShoppingList } from '@/utils/space.ts'

// 构造画布元素的辅助函数，默认摆放在原点、无缩放。
function makeElement(overrides = {}) {
  return {
    id: overrides.id ?? `e-${Math.random().toString(36).slice(2)}`,
    type: overrides.type ?? 'pot',
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    rotation: 0,
    scaleX: overrides.scaleX ?? 1,
    scaleY: overrides.scaleY ?? 1,
    width: overrides.width ?? 100,
    height: overrides.height ?? 100,
    season: 'spring',
    name: overrides.name ?? '陶土花盆',
    icon: '🏺',
    price: 0,
    ...overrides
  }
}

const baseConfig = {
  length: 4,
  width: 2,
  orientation: 'south',
  floor: 5,
  gridSize: 20,
  allowedLoad: 250
}

test('riskLevelFromLoad 固定三档：正好80%警告、100%危险', () => {
  // 允许荷载 100：<80 安全，[80,100) 警告，>=100 危险
  assert.equal(riskLevelFromLoad(50, 100), 'safe')
  assert.equal(riskLevelFromLoad(79.9, 100), 'safe')
  assert.equal(riskLevelFromLoad(80, 100), 'warning')
  assert.equal(riskLevelFromLoad(99.9, 100), 'warning')
  assert.equal(riskLevelFromLoad(100, 100), 'danger')
  assert.equal(riskLevelFromLoad(120, 100), 'danger')
})

test('resolveAllowedLoad 对缺失/非法值回退默认值', () => {
  assert.equal(resolveAllowedLoad({}), DEFAULT_ALLOWED_LOAD)
  assert.equal(resolveAllowedLoad({ allowedLoad: 0 }), DEFAULT_ALLOWED_LOAD)
  assert.equal(resolveAllowedLoad({ allowedLoad: -10 }), DEFAULT_ALLOWED_LOAD)
  assert.equal(resolveAllowedLoad({ allowedLoad: 300 }), 300)
})

test('resolveElementWeight 优先取自身重量', () => {
  const el = makeElement({ weight: 12 })
  assert.equal(resolveElementWeight(el), 12)
})

test('resolveElementWeight 旧数据无 weight 时按 plantId 回填', () => {
  // p5 龟背竹 weight=15；旧元素未携带 weight 字段
  const el = makeElement({ type: 'plant', plantId: 'p5', name: '龟背竹', weight: undefined })
  assert.equal(resolveElementWeight(el), 15)
})

test('resolveElementWeight 旧数据无 weight 时按家具名称回填', () => {
  // 水泥花盆 weight=9
  const el = makeElement({ type: 'pot', name: '水泥花盆', weight: undefined })
  assert.equal(resolveElementWeight(el), 9)
})

test('resolveElementWeight 完全未知时按类型回退', () => {
  const el = makeElement({ type: 'table', name: '未知桌', weight: undefined })
  assert.equal(resolveElementWeight(el), 12)
})

test('calculateWeightAnalysis 计算总重量与平均荷载', () => {
  // 面积 4*2=8 ㎡，两个各 20kg 的元素 => 总重 40kg，平均 5 kg/㎡
  const elements = [
    makeElement({ weight: 20 }),
    makeElement({ weight: 20, x: 200 })
  ]
  const result = calculateWeightAnalysis(elements, baseConfig)
  assert.equal(result.totalWeight, 40)
  assert.equal(result.area, 8)
  assert.equal(result.averageLoad, 5)
  assert.equal(result.overallRisk, 'safe')
})

test('calculateWeightAnalysis 识别局部超载为危险', () => {
  // 允许荷载 50 kg/㎡；一个 40x40cm(=0.16㎡) 元素承 20kg
  // 局部荷载 = 20/0.16 = 125 kg/㎡ > 50 => danger
  const elements = [makeElement({ width: 40, height: 40, weight: 20 })]
  const config = { ...baseConfig, allowedLoad: 50, gridSize: 20 }
  const result = calculateWeightAnalysis(elements, config)
  assert.ok(result.peakLoad > 50)
  assert.ok(result.riskCells.length > 0)
  assert.ok(result.riskCells.some(c => c.risk === 'danger'))
})

test('calculateWeightAnalysis 空布局无风险区', () => {
  const result = calculateWeightAnalysis([], baseConfig)
  assert.equal(result.totalWeight, 0)
  assert.equal(result.averageLoad, 0)
  assert.equal(result.overallRisk, 'safe')
  assert.equal(result.riskCells.length, 0)
})

test('calculateWeightAnalysis 兼容缺失 allowedLoad 的旧配置', () => {
  const { allowedLoad, ...legacyConfig } = baseConfig
  const result = calculateWeightAnalysis([makeElement({ weight: 10 })], legacyConfig)
  assert.equal(result.allowedLoad, DEFAULT_ALLOWED_LOAD)
})

test('calculateWeightAnalysis 局部重量分摊守恒', () => {
  // 元素跨越多个网格单元时，各单元分摊重量之和应等于元素总重
  const elements = [makeElement({ width: 100, height: 100, weight: 30 })]
  const result = calculateWeightAnalysis(elements, { ...baseConfig, gridSize: 20 })
  const sum = result.cells.reduce((acc, c) => acc + c.weight, 0)
  assert.ok(Math.abs(sum - 30) < 1e-6)
})

test('generateShoppingList 汇总单件与合计重量', () => {
  // 两株龟背竹(p5, 15kg) => 合计 30kg
  const elements = [
    makeElement({ type: 'plant', plantId: 'p5', name: '龟背竹', weight: 15 }),
    makeElement({ type: 'plant', plantId: 'p5', name: '龟背竹', weight: 15, id: 'e2' })
  ]
  const list = generateShoppingList(elements)
  const item = list.find(i => i.plantId === 'p5')
  assert.ok(item)
  assert.equal(item.unitWeight, 15)
  assert.equal(item.quantity, 2)
  assert.equal(item.totalWeight, 30)
})

test('elementFootprint 计入缩放', () => {
  // 100x100 缩放 2x/1.5x => 200x150 矩形，面积 30000 cm²
  const el = makeElement({ width: 100, height: 100, scaleX: 2, scaleY: 1.5 })
  const poly = elementFootprint(el)
  assert.equal(poly.length, 4)
  assert.ok(Math.abs(polygonArea(poly) - 30000) < 1e-6)
})

test('elementFootprint 旋转后面积不变', () => {
  // 旋转不改变占地面积，仅改变朝向
  const el = makeElement({ x: 100, y: 100, width: 80, height: 40, rotation: 37 })
  const poly = elementFootprint(el)
  assert.ok(Math.abs(polygonArea(poly) - 80 * 40) < 1e-6)
})

test('clipPolygonToRect 半重叠裁剪面积正确', () => {
  // 40x40 方形，与 [20,60]x[0,40] 矩形相交部分为 20x40 = 800
  const square = [
    { x: 0, y: 0 },
    { x: 40, y: 0 },
    { x: 40, y: 40 },
    { x: 0, y: 40 }
  ]
  const clipped = clipPolygonToRect(square, 20, 0, 40, 40)
  assert.ok(Math.abs(polygonArea(clipped) - 800) < 1e-6)
})

test('calculateWeightAnalysis 缩放放大占地降低局部荷载', () => {
  const config = { ...baseConfig, allowedLoad: 250, gridSize: 20 }
  const small = calculateWeightAnalysis(
    [makeElement({ width: 40, height: 40, weight: 20 })],
    config
  )
  const large = calculateWeightAnalysis(
    [makeElement({ width: 40, height: 40, scaleX: 2, scaleY: 2, weight: 20 })],
    config
  )
  // 占地变为 4 倍，峰值局部荷载应显著下降
  assert.ok(large.peakLoad < small.peakLoad)
})

test('calculateWeightAnalysis 旋转后仍守恒（元素完全在阳台内）', () => {
  // 元素完全位于阳台内且旋转，各网格单元分摊之和应等于元素重量
  const elements = [
    makeElement({ x: 100, y: 60, width: 80, height: 40, rotation: 30, weight: 24 })
  ]
  const result = calculateWeightAnalysis(elements, { ...baseConfig, gridSize: 20 })
  const sum = result.cells.reduce((acc, c) => acc + c.weight, 0)
  assert.ok(Math.abs(sum - 24) < 1e-6)
})

test('calculateWeightAnalysis 贴边悬空部分按画布边界裁剪不计入', () => {
  // 阳台 4m x 2m = 400x200 cm；元素 100x100 放在左上角外扩，
  // 一半悬在画布左侧之外（x=-50），仅右半 50x100 落在阳台内。
  const config = { ...baseConfig, gridSize: 20 }
  const elements = [makeElement({ x: -50, y: 0, width: 100, height: 100, weight: 20 })]
  const result = calculateWeightAnalysis(elements, config)
  // 落在阳台内的重量应约为一半（右侧 50/100）
  const sum = result.cells.reduce((acc, c) => acc + c.weight, 0)
  assert.ok(Math.abs(sum - 10) < 1e-6)
  // 总重量仍按元素完整重量统计（用户放置了这件物品）
  assert.equal(result.totalWeight, 20)
})

test('calculateWeightAnalysis 正好80%阈值判为警告', () => {
  // 阳台 8㎡，允许荷载 100 => 总重 800kg 时平均荷载正好 800/8=100? 需 80。
  // 令平均荷载=80：总重 = 80 * 8 = 640kg，均匀铺满不易，改用整体平均判定。
  const config = { ...baseConfig, allowedLoad: 100 }
  // 单个元素占满整个阳台(400x200cm)，重量 640kg => 平均与局部均为 80 kg/㎡
  const elements = [
    makeElement({ x: 0, y: 0, width: 400, height: 200, weight: 640 })
  ]
  const result = calculateWeightAnalysis(elements, config)
  assert.equal(Math.round(result.averageLoad), 80)
  assert.equal(result.overallRisk, 'warning')
})

