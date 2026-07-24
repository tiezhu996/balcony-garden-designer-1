import type { Plant } from '@/types'

export const plants: Plant[] = [
  {
    id: 'p1',
    name: '月季',
    category: 'flower',
    lightRequirement: 'full-sun',
    difficulty: 'medium',
    matureSize: { width: 60, height: 120 },
    potDiameter: 25,
    weight: 8,
    price: 58,
    seasons: {
      spring: '🌱',
      summer: '🌹',
      autumn: '🍂',
      winter: '❄️'
    },
    description: '经典观赏花卉，花色丰富，香气浓郁'
  },
  {
    id: 'p2',
    name: '薰衣草',
    category: 'flower',
    lightRequirement: 'full-sun',
    difficulty: 'easy',
    matureSize: { width: 40, height: 60 },
    potDiameter: 20,
    weight: 4,
    price: 35,
    seasons: {
      spring: '🌱',
      summer: '💜',
      autumn: '🍂',
      winter: '❄️'
    },
    description: '芳香植物，喜阳光，耐旱耐寒'
  },
  {
    id: 'p3',
    name: '天竺葵',
    category: 'flower',
    lightRequirement: 'partial-shade',
    difficulty: 'easy',
    matureSize: { width: 35, height: 45 },
    potDiameter: 18,
    weight: 3.5,
    price: 28,
    seasons: {
      spring: '🌸',
      summer: '🌸',
      autumn: '🍂',
      winter: '❄️'
    },
    description: '室内外皆宜，花期长，好养护'
  },
  {
    id: 'p4',
    name: '绿萝',
    category: 'green',
    lightRequirement: 'shade',
    difficulty: 'easy',
    matureSize: { width: 30, height: 150 },
    potDiameter: 15,
    weight: 3,
    price: 25,
    seasons: {
      spring: '🌿',
      summer: '🌿',
      autumn: '🌿',
      winter: '🌿'
    },
    description: '净化空气能手，耐阴性强'
  },
  {
    id: 'p5',
    name: '龟背竹',
    category: 'green',
    lightRequirement: 'partial-shade',
    difficulty: 'easy',
    matureSize: { width: 80, height: 100 },
    potDiameter: 30,
    weight: 12,
    price: 88,
    seasons: {
      spring: '🌿',
      summer: '🌿',
      autumn: '🌿',
      winter: '🌿'
    },
    description: '网红观叶植物，叶片奇特美观'
  },
  {
    id: 'p6',
    name: '发财树',
    category: 'green',
    lightRequirement: 'partial-shade',
    difficulty: 'medium',
    matureSize: { width: 60, height: 180 },
    potDiameter: 35,
    weight: 18,
    price: 128,
    seasons: {
      spring: '🌳',
      summer: '🌳',
      autumn: '🌳',
      winter: '🌳'
    },
    description: '寓意吉祥，观赏价值高'
  },
  {
    id: 'p7',
    name: '多肉组合',
    category: 'succulent',
    lightRequirement: 'full-sun',
    difficulty: 'easy',
    matureSize: { width: 20, height: 15 },
    potDiameter: 12,
    weight: 1.5,
    price: 45,
    seasons: {
      spring: '🌵',
      summer: '🌵',
      autumn: '🌵',
      winter: '🌵'
    },
    description: '小巧可爱，耐旱好养'
  },
  {
    id: 'p8',
    name: '熊童子',
    category: 'succulent',
    lightRequirement: 'full-sun',
    difficulty: 'medium',
    matureSize: { width: 15, height: 20 },
    potDiameter: 10,
    weight: 1,
    price: 38,
    seasons: {
      spring: '🐻',
      summer: '🐻',
      autumn: '🐻',
      winter: '🐻'
    },
    description: '叶片像小熊爪，萌趣可爱'
  },
  {
    id: 'p9',
    name: '常春藤',
    category: 'vine',
    lightRequirement: 'shade',
    difficulty: 'easy',
    matureSize: { width: 25, height: 200 },
    potDiameter: 18,
    weight: 2.5,
    price: 32,
    seasons: {
      spring: '🍃',
      summer: '🍃',
      autumn: '🍃',
      winter: '🍃'
    },
    description: '垂吊植物，净化空气效果好'
  },
  {
    id: 'p10',
    name: '牵牛花',
    category: 'vine',
    lightRequirement: 'full-sun',
    difficulty: 'easy',
    matureSize: { width: 30, height: 300 },
    potDiameter: 20,
    weight: 3.5,
    price: 15,
    seasons: {
      spring: '🌱',
      summer: '🌺',
      autumn: '🍂',
      winter: '❄️'
    },
    description: '一年生草本，花朵朝开午谢'
  },
  {
    id: 'p11',
    name: '小番茄',
    category: 'vegetable',
    lightRequirement: 'full-sun',
    difficulty: 'medium',
    matureSize: { width: 45, height: 100 },
    potDiameter: 25,
    weight: 10,
    price: 25,
    seasons: {
      spring: '🌱',
      summer: '🍅',
      autumn: '🍂',
      winter: '❄️'
    },
    description: '阳台种植首选，新鲜美味'
  },
  {
    id: 'p12',
    name: '草莓',
    category: 'vegetable',
    lightRequirement: 'full-sun',
    difficulty: 'medium',
    matureSize: { width: 30, height: 25 },
    potDiameter: 20,
    weight: 5,
    price: 35,
    seasons: {
      spring: '🌸',
      summer: '🍓',
      autumn: '🍂',
      winter: '❄️'
    },
    description: '香甜可口，观赏食用两不误'
  }
]

export const categoryMap: Record<string, string> = {
  flower: '花卉',
  green: '绿植',
  succulent: '多肉',
  vine: '藤蔓',
  vegetable: '蔬菜'
}

export const lightMap: Record<string, string> = {
  'full-sun': '全日照',
  'partial-shade': '半阴',
  shade: '耐阴'
}

export const difficultyMap: Record<string, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难'
}
