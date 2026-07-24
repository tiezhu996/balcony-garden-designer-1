import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Plant, PlantCategory, LightRequirement, Difficulty } from '@/types'
import { plantApi } from '@/api'
import { categoryMap, lightMap, difficultyMap } from '@/mock/plants'

export const usePlantsStore = defineStore('plants', () => {
  const plants = ref<Plant[]>([])
  const loading = ref(false)
  const selectedCategory = ref<PlantCategory | 'all'>('all')
  const selectedLight = ref<LightRequirement | 'all'>('all')
  const selectedDifficulty = ref<Difficulty | 'all'>('all')
  const searchKeyword = ref('')

  const filteredPlants = computed(() => {
    return plants.value.filter(plant => {
      if (selectedCategory.value !== 'all' && plant.category !== selectedCategory.value) return false
      if (selectedLight.value !== 'all' && plant.lightRequirement !== selectedLight.value) return false
      if (selectedDifficulty.value !== 'all' && plant.difficulty !== selectedDifficulty.value) return false
      if (searchKeyword.value && !plant.name.includes(searchKeyword.value) && !plant.description.includes(searchKeyword.value)) return false
      return true
    })
  })

  const categories = computed(() => [
    { value: 'all', label: '全部' },
    ...Object.entries(categoryMap).map(([value, label]) => ({ value, label }))
  ])

  const lights = computed(() => [
    { value: 'all', label: '全部' },
    ...Object.entries(lightMap).map(([value, label]) => ({ value, label }))
  ])

  const difficulties = computed(() => [
    { value: 'all', label: '全部' },
    ...Object.entries(difficultyMap).map(([value, label]) => ({ value, label }))
  ])

  async function loadPlants() {
    loading.value = true
    try {
      plants.value = await plantApi.getAll()
    } finally {
      loading.value = false
    }
  }

  function setCategory(category: PlantCategory | 'all') {
    selectedCategory.value = category
  }

  function setLight(light: LightRequirement | 'all') {
    selectedLight.value = light
  }

  function setDifficulty(difficulty: Difficulty | 'all') {
    selectedDifficulty.value = difficulty
  }

  function setSearchKeyword(keyword: string) {
    searchKeyword.value = keyword
  }

  function resetFilters() {
    selectedCategory.value = 'all'
    selectedLight.value = 'all'
    selectedDifficulty.value = 'all'
    searchKeyword.value = ''
  }

  return {
    plants,
    loading,
    selectedCategory,
    selectedLight,
    selectedDifficulty,
    searchKeyword,
    filteredPlants,
    categories,
    lights,
    difficulties,
    loadPlants,
    setCategory,
    setLight,
    setDifficulty,
    setSearchKeyword,
    resetFilters
  }
})
