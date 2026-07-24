import axios from 'axios'
import type { Plant, CommunityPlan, LightZone, Orientation } from '@/types'
import { plants } from '@/mock/plants'
import { communityPlans } from '@/mock/community'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000
})

export const plantApi = {
  getAll: (): Promise<Plant[]> => {
    return Promise.resolve(plants)
  },
  getById: (id: string): Promise<Plant | undefined> => {
    return Promise.resolve(plants.find(p => p.id === id))
  },
  getByCategory: (category: string): Promise<Plant[]> => {
    return Promise.resolve(plants.filter(p => p.category === category))
  }
}

export const communityApi = {
  getAll: (): Promise<CommunityPlan[]> => {
    return Promise.resolve(communityPlans)
  },
  toggleFavorite: (id: string): Promise<boolean> => {
    const plan = communityPlans.find(p => p.id === id)
    if (plan) {
      plan.isFavorite = !plan.isFavorite
      return Promise.resolve(plan.isFavorite)
    }
    return Promise.resolve(false)
  }
}

export const lightApi = {
  simulate: (orientation: Orientation, floor: number): Promise<LightZone[]> => {
    return Promise.resolve(generateLightZones(orientation, floor))
  }
}

function generateLightZones(orientation: Orientation, floor: number): LightZone[] {
  const zones: LightZone[] = []
  const heightFactor = Math.min(floor / 20, 1)

  for (let hour = 6; hour <= 18; hour++) {
    const hourZones: LightZone['zones'] = []
    let mainIntensity = 0

    switch (orientation) {
      case 'east':
        if (hour >= 6 && hour < 12) {
          mainIntensity = 0.8 - (hour - 6) * 0.1 + heightFactor * 0.2
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        } else {
          mainIntensity = 0.3
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        }
        break
      case 'south':
        if (hour >= 10 && hour < 16) {
          mainIntensity = 0.9 + heightFactor * 0.1
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        } else if (hour >= 8 && hour < 18) {
          mainIntensity = 0.6
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        } else {
          mainIntensity = 0.2
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        }
        break
      case 'west':
        if (hour >= 12 && hour <= 18) {
          mainIntensity = 0.8 - (18 - hour) * 0.1 + heightFactor * 0.2
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        } else {
          mainIntensity = 0.3
          hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        }
        break
      case 'north':
        mainIntensity = 0.4 + heightFactor * 0.1
        hourZones.push({ x: 0, y: 0, width: 100, height: 100, intensity: mainIntensity })
        break
    }

    zones.push({ hour, zones: hourZones })
  }

  return zones
}

export default api
