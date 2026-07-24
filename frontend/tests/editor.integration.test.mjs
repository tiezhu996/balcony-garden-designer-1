import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setActivePinia, createPinia } from 'pinia'
import { useEditorStore } from '@/stores/editor.ts'
import { DEFAULT_ALLOWED_LOAD } from '@/utils/weight.ts'

// 编辑器 store 集成回归：验证承重分析、旧方案兼容与开关联动的真实链路。
function setup() {
  setActivePinia(createPinia())
  return useEditorStore()
}

function plantElement(overrides = {}) {
  return {
    type: 'plant',
    plantId: overrides.plantId ?? 'p5',
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    rotation: overrides.rotation ?? 0,
    scaleX: overrides.scaleX ?? 1,
    scaleY: overrides.scaleY ?? 1,
    width: overrides.width ?? 30,
    height: overrides.height ?? 30,
    season: 'spring',
    name: overrides.name ?? '龟背竹',
    icon: '🌿',
    price: 88,
    weight: overrides.weight ?? 15
  }
}

test('store: 默认配置带允许荷载与承重分析', () => {
  const store = setup()
  assert.equal(store.balconyConfig.allowedLoad, DEFAULT_ALLOWED_LOAD)
  assert.equal(store.weightAnalysis.totalWeight, 0)
  assert.equal(store.weightAnalysis.overallRisk, 'safe')
})

test('store: 添加元素后承重分析与采购清单同步更新', () => {
  const store = setup()
  store.addElement(plantElement({ weight: 15 }))
  store.addElement(plantElement({ weight: 15, x: 200 }))
  assert.equal(store.weightAnalysis.totalWeight, 30)
  const item = store.shoppingList.find(i => i.plantId === 'p5')
  assert.ok(item)
  assert.equal(item.totalWeight, 30)
})

test('store: 移动元素触发承重分析重算（拖拽同步）', () => {
  const store = setup()
  store.addElement(plantElement({ weight: 30, width: 40, height: 40 }))
  const id = store.elements[0].id
  const before = store.weightAnalysis.peakLoad
  // 模拟拖拽实时写回：放大缩放后占地增大，峰值荷载应下降
  store.updateElement(id, { scaleX: 3, scaleY: 3 })
  const after = store.weightAnalysis.peakLoad
  assert.ok(after < before)
})

test('store: 调整允许荷载改变风险判定', () => {
  const store = setup()
  // 单元素占满阳台(400x200)，重量 640kg => 平均荷载 80 kg/㎡
  store.addElement(plantElement({ width: 400, height: 200, weight: 640 }))
  store.setBalconyConfig({ allowedLoad: 100 })
  assert.equal(store.weightAnalysis.overallRisk, 'warning')
  store.setBalconyConfig({ allowedLoad: 60 })
  assert.equal(store.weightAnalysis.overallRisk, 'danger')
})

test('store: toggleWeightRisk 切换开关', () => {
  const store = setup()
  assert.equal(store.showWeightRisk, false)
  store.toggleWeightRisk()
  assert.equal(store.showWeightRisk, true)
})

test('store: loadFromPlan 兼容缺失 allowedLoad 与 weight 的旧方案', () => {
  const store = setup()
  const legacyPlan = {
    id: 'plan-legacy',
    name: '旧方案',
    thumbnail: '',
    createdAt: '2020-01-01T00:00:00.000Z',
    updatedAt: '2020-01-01T00:00:00.000Z',
    balconyConfig: {
      length: 4,
      width: 2,
      orientation: 'south',
      floor: 5,
      gridSize: 20
      // 无 allowedLoad
    },
    elements: [
      {
        id: 'old-1',
        type: 'plant',
        plantId: 'p5',
        x: 0,
        y: 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        width: 30,
        height: 30,
        season: 'spring',
        name: '龟背竹',
        icon: '🌿',
        price: 88
        // 无 weight
      }
    ],
    currentSeason: 'spring'
  }
  store.loadFromPlan(legacyPlan)
  // 允许荷载回退默认值
  assert.equal(store.balconyConfig.allowedLoad, DEFAULT_ALLOWED_LOAD)
  // 旧元素缺失 weight 时按 plantId 回填 p5=15kg
  assert.equal(store.weightAnalysis.totalWeight, 15)
  assert.equal(store.weightAnalysis.overallRisk, 'safe')
})
