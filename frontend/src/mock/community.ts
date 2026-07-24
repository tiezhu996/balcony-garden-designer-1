import type { CommunityPlan } from '@/types'

export const communityPlans: CommunityPlan[] = [
  {
    id: 'c1',
    name: '日式禅意花园',
    author: '园艺达人小王',
    thumbnail: 'https://picsum.photos/400/300?random=1',
    balconySize: { length: 3.5, width: 1.8 },
    style: 'japanese',
    likes: 256,
    isFavorite: false
  },
  {
    id: 'c2',
    name: '北欧简约风阳台',
    author: '绿手指',
    thumbnail: 'https://picsum.photos/400/300?random=2',
    balconySize: { length: 4.2, width: 2.0 },
    style: 'nordic',
    likes: 189,
    isFavorite: false
  },
  {
    id: 'c3',
    name: '田园风情小花园',
    author: '花仙子',
    thumbnail: 'https://picsum.photos/400/300?random=3',
    balconySize: { length: 2.8, width: 1.5 },
    style: 'pastoral',
    likes: 312,
    isFavorite: false
  },
  {
    id: 'c4',
    name: '现代极简绿植空间',
    author: '植物控',
    thumbnail: 'https://picsum.photos/400/300?random=4',
    balconySize: { length: 5.0, width: 2.2 },
    style: 'modern',
    likes: 145,
    isFavorite: false
  },
  {
    id: 'c5',
    name: '多肉主题阳台',
    author: '肉肉爱好者',
    thumbnail: 'https://picsum.photos/400/300?random=5',
    balconySize: { length: 3.0, width: 1.6 },
    style: 'nordic',
    likes: 278,
    isFavorite: false
  },
  {
    id: 'c6',
    name: '蔬菜种植乐园',
    author: '城市农夫',
    thumbnail: 'https://picsum.photos/400/300?random=6',
    balconySize: { length: 4.5, width: 2.0 },
    style: 'pastoral',
    likes: 198,
    isFavorite: false
  },
  {
    id: 'c7',
    name: '禅意枯山水',
    author: '东方美学',
    thumbnail: 'https://picsum.photos/400/300?random=7',
    balconySize: { length: 3.2, width: 1.8 },
    style: 'japanese',
    likes: 234,
    isFavorite: false
  },
  {
    id: 'c8',
    name: '工业风绿植墙',
    author: '设计先锋',
    thumbnail: 'https://picsum.photos/400/300?random=8',
    balconySize: { length: 4.0, width: 1.8 },
    style: 'modern',
    likes: 167,
    isFavorite: false
  }
]

export const styleMap: Record<string, string> = {
  japanese: '日式',
  nordic: '北欧',
  pastoral: '田园',
  modern: '现代简约'
}
