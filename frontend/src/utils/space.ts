import type { CanvasElement, BalconyConfig, SpaceAnalysis, ShoppingListItem } from '@/types'
import { plants } from '@/mock/plants'
import { furniture } from '@/mock/furniture'

export function calculateSpaceAnalysis(
  elements: CanvasElement[],
  config: BalconyConfig
): SpaceAnalysis {
  const totalArea = config.length * config.width * 10000

  let usedArea = 0
  const elementAreas: { id: string; area: number }[] = []

  elements.forEach(element => {
    const width = element.width * element.scaleX
    const height = element.height * element.scaleY
    const area = width * height
    usedArea += area
    elementAreas.push({ id: element.id, area })
  })

  const availableArea = Math.max(0, totalArea - usedArea)
  const usageRate = totalArea > 0 ? (usedArea / totalArea) * 100 : 0

  const suggestions: string[] = []

  if (usageRate > 80) {
    suggestions.push('空间利用率较高，建议减少部分元素以保持通风采光')
  } else if (usageRate < 30) {
    suggestions.push('空间较为空旷，可以考虑增加更多植物或家具')
  }

  const plantsInPlan = elements.filter(e => e.type === 'plant')
  const fullSunPlants = plantsInPlan.filter(e => {
    const plant = plants.find(p => p.id === e.plantId)
    return plant?.lightRequirement === 'full-sun'
  })
  const shadePlants = plantsInPlan.filter(e => {
    const plant = plants.find(p => p.id === e.plantId)
    return plant?.lightRequirement === 'shade'
  })

  if (fullSunPlants.length > 0 && config.orientation === 'north') {
    suggestions.push('北向阳台光照较弱，建议减少全日照植物数量')
  }

  if (shadePlants.length > 0 && config.orientation === 'south') {
    suggestions.push('南向阳台光照充足，耐阴植物建议放置在遮阳区域')
  }

  if (suggestions.length === 0) {
    suggestions.push('布局合理，空间利用率适中')
  }

  return {
    totalArea,
    usedArea,
    availableArea,
    usageRate: Math.min(usageRate, 100),
    suggestions
  }
}

export function generateShoppingList(elements: CanvasElement[]): ShoppingListItem[] {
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
        item.totalWeight = roundWeight(item.unitWeight * item.quantity)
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
        item.totalWeight = roundWeight(item.unitWeight * item.quantity)
      }
    }
  })

  return Array.from(itemMap.values())
}

// 重量保留一位小数，避免浮点误差在清单中出现长小数。
function roundWeight(value: number): number {
  return Math.round(value * 10) / 10
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}
