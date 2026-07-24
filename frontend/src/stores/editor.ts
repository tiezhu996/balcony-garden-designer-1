import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CanvasElement, BalconyConfig, Season, SpaceAnalysis, ShoppingListItem, DesignPlan, WeightAnalysis } from '@/types'
import { calculateSpaceAnalysis, generateShoppingList, generateId } from '@/utils/space'
import { calculateWeightAnalysis, resolveAllowedLoad, DEFAULT_ALLOWED_LOAD } from '@/utils/weight'
import { planDB } from '@/utils/db'

export const useEditorStore = defineStore('editor', () => {
  const balconyConfig = ref<BalconyConfig>({
    length: 4,
    width: 2,
    orientation: 'south',
    floor: 5,
    gridSize: 20,
    allowedLoad: DEFAULT_ALLOWED_LOAD
  })

  const elements = ref<CanvasElement[]>([])
  const currentSeason = ref<Season>('spring')
  const selectedElementId = ref<string | null>(null)
  const showGrid = ref(true)
  const showLightSimulation = ref(false)
  const showWeightRisk = ref(false)
  const currentHour = ref(12)

  const selectedElement = computed(() => {
    return elements.value.find(e => e.id === selectedElementId.value) || null
  })

  const spaceAnalysis = computed((): SpaceAnalysis => {
    return calculateSpaceAnalysis(elements.value, balconyConfig.value)
  })

  const weightAnalysis = computed((): WeightAnalysis => {
    return calculateWeightAnalysis(elements.value, balconyConfig.value)
  })

  const shoppingList = computed((): ShoppingListItem[] => {
    return generateShoppingList(elements.value)
  })

  const totalCost = computed(() => {
    return shoppingList.value.reduce((sum, item) => sum + item.totalPrice, 0)
  })

  function setBalconyConfig(config: Partial<BalconyConfig>) {
    balconyConfig.value = { ...balconyConfig.value, ...config }
  }

  function addElement(element: Omit<CanvasElement, 'id'>) {
    const newElement: CanvasElement = {
      ...element,
      id: generateId()
    }
    elements.value.push(newElement)
    selectedElementId.value = newElement.id
  }

  function updateElement(id: string, updates: Partial<CanvasElement>) {
    const index = elements.value.findIndex(e => e.id === id)
    if (index !== -1) {
      elements.value[index] = { ...elements.value[index], ...updates }
    }
  }

  function removeElement(id: string) {
    const index = elements.value.findIndex(e => e.id === id)
    if (index !== -1) {
      elements.value.splice(index, 1)
      if (selectedElementId.value === id) {
        selectedElementId.value = null
      }
    }
  }

  function selectElement(id: string | null) {
    selectedElementId.value = id
  }

  function setSeason(season: Season) {
    currentSeason.value = season
    elements.value.forEach(element => {
      element.season = season
    })
  }

  function toggleGrid() {
    showGrid.value = !showGrid.value
  }

  function toggleLightSimulation() {
    showLightSimulation.value = !showLightSimulation.value
  }

  function toggleWeightRisk() {
    showWeightRisk.value = !showWeightRisk.value
  }

  function setCurrentHour(hour: number) {
    currentHour.value = hour
  }

  function clearCanvas() {
    elements.value = []
    selectedElementId.value = null
  }

  function loadFromPlan(plan: DesignPlan) {
    // 旧方案可能缺失 allowedLoad，读取时归一化为可用值，保证承重分析正常。
    balconyConfig.value = {
      ...plan.balconyConfig,
      allowedLoad: resolveAllowedLoad(plan.balconyConfig)
    }
    elements.value = [...plan.elements]
    currentSeason.value = plan.currentSeason
    selectedElementId.value = null
  }

  async function savePlan(name: string, thumbnail: string): Promise<DesignPlan> {
    const plan: Omit<DesignPlan, 'id' | 'createdAt' | 'updatedAt'> = {
      name,
      thumbnail,
      balconyConfig: { ...balconyConfig.value },
      elements: [...elements.value],
      currentSeason: currentSeason.value
    }
    return await planDB.create(plan)
  }

  async function updatePlan(id: string, name: string, thumbnail: string): Promise<void> {
    const existingPlan = await planDB.getById(id)
    if (existingPlan) {
      const updatedPlan: DesignPlan = {
        ...existingPlan,
        name,
        thumbnail,
        balconyConfig: { ...balconyConfig.value },
        elements: [...elements.value],
        currentSeason: currentSeason.value
      }
      await planDB.save(updatedPlan)
    }
  }

  return {
    balconyConfig,
    elements,
    currentSeason,
    selectedElementId,
    selectedElement,
    showGrid,
    showLightSimulation,
    showWeightRisk,
    currentHour,
    spaceAnalysis,
    weightAnalysis,
    shoppingList,
    totalCost,
    setBalconyConfig,
    addElement,
    updateElement,
    removeElement,
    selectElement,
    setSeason,
    toggleGrid,
    toggleLightSimulation,
    toggleWeightRisk,
    setCurrentHour,
    clearCanvas,
    loadFromPlan,
    savePlan,
    updatePlan
  }
})
