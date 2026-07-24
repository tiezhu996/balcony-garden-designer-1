export type PlantCategory = 'flower' | 'green' | 'succulent' | 'vine' | 'vegetable'

export type LightRequirement = 'full-sun' | 'partial-shade' | 'shade'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type Orientation = 'east' | 'south' | 'west' | 'north'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export type ElementType = 'plant' | 'pot' | 'shelf' | 'table' | 'chair' | 'lamp'

export type Style = 'japanese' | 'nordic' | 'pastoral' | 'modern'

export type LoadStatus = 'safe' | 'warning' | 'danger'

export const DEFAULT_ALLOWED_LOAD = 250
export const LOAD_WARNING_RATIO = 0.8
export const LOAD_CELL_SIZE_CM = 50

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
  weight: number
  price: number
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
  weightKg?: number
}

export interface BalconyConfig {
  length: number
  width: number
  orientation: Orientation
  floor: number
  gridSize: number
  allowedLoad: number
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

export interface LoadCell {
  col: number
  row: number
  x: number
  y: number
  width: number
  height: number
  loadKgPerM2: number
  weightKg: number
  status: LoadStatus
}

export interface LoadAnalysis {
  allowedLoad: number
  totalWeight: number
  totalArea: number
  averageLoad: number
  maxLocalLoad: number
  overallStatus: LoadStatus
  cells: LoadCell[]
  warningCount: number
  dangerCount: number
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
