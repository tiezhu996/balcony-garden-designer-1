export type PlantCategory = 'flower' | 'green' | 'succulent' | 'vine' | 'vegetable'

export type LightRequirement = 'full-sun' | 'partial-shade' | 'shade'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type Orientation = 'east' | 'south' | 'west' | 'north'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export type ElementType = 'plant' | 'pot' | 'shelf' | 'table' | 'chair' | 'lamp'

export type Style = 'japanese' | 'nordic' | 'pastoral' | 'modern'

// 承重风险等级固定为三档：安全 / 警告 / 危险
export type RiskLevel = 'safe' | 'warning' | 'danger'

export interface Plant {
  id: string
  name: string
  category: PlantCategory
  lightRequirement: LightRequirement
  difficulty: Difficulty
  matureSize: {
    width: number
    height: number
  }
  potDiameter: number
  price: number
  // 满盆状态下的估算重量（含花盆与湿润基质），单位 kg
  weight: number
  seasons: Record<Season, string>
  description: string
}

export interface CanvasElement {
  id: string
  type: ElementType
  plantId?: string
  x: number
  y: number
  rotation: number
  scaleX: number
  scaleY: number
  width: number
  height: number
  season: Season
  name: string
  icon: string
  price: number
  // 单件元素的重量（kg）。旧数据可能缺失，计算时按类型回退估算
  weight?: number
}

export interface BalconyConfig {
  length: number
  width: number
  orientation: Orientation
  floor: number
  gridSize: number
  // 用户可配置的允许荷载，单位 kg/㎡；旧数据缺失时使用默认值
  allowedLoad?: number
}

export interface DesignPlan {
  id: string
  name: string
  thumbnail: string
  createdAt: string
  updatedAt: string
  balconyConfig: BalconyConfig
  elements: CanvasElement[]
  currentSeason: Season
}

export interface CommunityPlan {
  id: string
  name: string
  author: string
  thumbnail: string
  balconySize: {
    length: number
    width: number
  }
  style: Style
  likes: number
  isFavorite: boolean
}

export interface ShoppingListItem {
  name: string
  type: ElementType
  plantId?: string
  specification: string
  quantity: number
  price: number
  totalPrice: number
  // 单件重量与合计重量（kg）
  unitWeight: number
  totalWeight: number
}

export interface SpaceAnalysis {
  totalArea: number
  usedArea: number
  availableArea: number
  usageRate: number
  suggestions: string[]
}

// 局部超载检测的单个网格单元
export interface LoadCell {
  // 网格单元左上角坐标（cm）与尺寸（cm）
  x: number
  y: number
  width: number
  height: number
  // 该单元承受的总重量（kg）与折算荷载（kg/㎡）
  weight: number
  load: number
  risk: RiskLevel
}

export interface WeightAnalysis {
  // 允许荷载（kg/㎡）
  allowedLoad: number
  // 全部元素总重量（kg）
  totalWeight: number
  // 阳台面积（㎡）
  area: number
  // 平均荷载（kg/㎡）
  averageLoad: number
  // 平均荷载对应的整体风险等级
  overallRisk: RiskLevel
  // 峰值局部荷载（kg/㎡）
  peakLoad: number
  // 局部网格荷载明细
  cells: LoadCell[]
  // 存在超载（警告或危险）的网格单元
  riskCells: LoadCell[]
}

export interface LightZone {
  hour: number
  zones: {
    x: number
    y: number
    width: number
    height: number
    intensity: number
  }[]
}
