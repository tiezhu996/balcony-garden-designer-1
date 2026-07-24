import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CommunityPlan, Style } from '@/types'
import { communityApi } from '@/api'
import { styleMap } from '@/mock/community'

export const useCommunityStore = defineStore('community', () => {
  const plans = ref<CommunityPlan[]>([])
  const loading = ref(false)
  const selectedStyle = ref<Style | 'all'>('all')
  const minArea = ref<number | null>(null)
  const maxArea = ref<number | null>(null)

  const filteredPlans = computed(() => {
    return plans.value.filter(plan => {
      if (selectedStyle.value !== 'all' && plan.style !== selectedStyle.value) return false
      const area = plan.balconySize.length * plan.balconySize.width
      if (minArea.value !== null && area < minArea.value) return false
      if (maxArea.value !== null && area > maxArea.value) return false
      return true
    })
  })

  const styles = computed(() => [
    { value: 'all', label: '全部风格' },
    ...Object.entries(styleMap).map(([value, label]) => ({ value, label }))
  ])

  async function loadPlans() {
    loading.value = true
    try {
      plans.value = await communityApi.getAll()
    } finally {
      loading.value = false
    }
  }

  async function toggleFavorite(id: string) {
    const isFavorite = await communityApi.toggleFavorite(id)
    const plan = plans.value.find(p => p.id === id)
    if (plan) {
      plan.isFavorite = isFavorite
      plan.likes += isFavorite ? 1 : -1
    }
  }

  function setStyle(style: Style | 'all') {
    selectedStyle.value = style
  }

  function setAreaRange(min: number | null, max: number | null) {
    minArea.value = min
    maxArea.value = max
  }

  function resetFilters() {
    selectedStyle.value = 'all'
    minArea.value = null
    maxArea.value = null
  }

  return {
    plans,
    loading,
    selectedStyle,
    minArea,
    maxArea,
    filteredPlans,
    styles,
    loadPlans,
    toggleFavorite,
    setStyle,
    setAreaRange,
    resetFilters
  }
})
