import type { ElementType } from '@/types'

export interface FurnitureItem {
  id: string
  type: ElementType
  name: string
  icon: string
  width: number
  height: number
  weight: number
  price: number
  description: string
}

export const furniture: FurnitureItem[] = [
  {
    id: 'f1',
    type: 'shelf',
    name: '三层花架',
    icon: '🪜',
    width: 60,
    height: 30,
    weight: 8,
    price: 128,
    description: '木质三层花架，节省空间'
  },
  {
    id: 'f2',
    type: 'shelf',
    name: '悬挂花架',
    icon: '🪢',
    width: 40,
    height: 25,
    weight: 3,
    price: 68,
    description: '可悬挂式花架，适合藤蔓植物'
  },
  {
    id: 'f3',
    type: 'table',
    name: '小方桌',
    icon: '🪑',
    width: 60,
    height: 60,
    weight: 12,
    price: 199,
    description: '实木小方桌，简约实用'
  },
  {
    id: 'f4',
    type: 'chair',
    name: '休闲椅',
    icon: '💺',
    width: 50,
    height: 50,
    weight: 6,
    price: 158,
    description: '户外休闲椅，舒适耐用'
  },
  {
    id: 'f5',
    type: 'lamp',
    name: '太阳能灯',
    icon: '💡',
    width: 20,
    height: 20,
    weight: 0.5,
    price: 45,
    description: '太阳能户外灯，节能环保'
  },
  {
    id: 'f6',
    type: 'lamp',
    name: '串灯',
    icon: '✨',
    width: 100,
    height: 10,
    weight: 0.3,
    price: 35,
    description: '装饰串灯，营造温馨氛围'
  },
  {
    id: 'f7',
    type: 'pot',
    name: '陶土花盆',
    icon: '🏺',
    width: 25,
    height: 25,
    weight: 3,
    price: 28,
    description: '透气陶土花盆，适合多肉'
  },
  {
    id: 'f8',
    type: 'pot',
    name: '水泥花盆',
    icon: '🪨',
    width: 30,
    height: 30,
    weight: 6,
    price: 45,
    description: '工业风水泥花盆，简洁大方'
  }
]
