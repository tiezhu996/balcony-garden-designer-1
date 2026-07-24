import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { DesignPlan } from '@/types'
import { planDB } from '@/utils/db'
import { normalizeBalconyConfig, inferWeightFromName } from '@/utils/load'

function migrateElementWeights(elements: DesignPlan['elements']) {
  return elements.map(e => {
    const weight = (e.weight != null && e.weight > 0) ? e.weight : inferWeightFromName(e.name, e.type)
    return { ...e, weight }
  })
}

export const usePlansStore = defineStore('plans', () => {
  const plans = ref<DesignPlan[]>([])
  const loading = ref(false)

  async function loadPlans() {
    loading.value = true
    try {
      const allPlans = await planDB.getAll()
      plans.value = allPlans.map(p => ({
        ...p,
        balconyConfig: normalizeBalconyConfig(p.balconyConfig),
        elements: migrateElementWeights(p.elements)
      }))
    } finally {
      loading.value = false
    }
  }

  async function deletePlan(id: string) {
    await planDB.delete(id)
    const index = plans.value.findIndex(p => p.id === id)
    if (index !== -1) {
      plans.value.splice(index, 1)
    }
  }

  async function renamePlan(id: string, newName: string) {
    const plan = await planDB.getById(id)
    if (plan) {
      plan.name = newName
      await planDB.save(plan)
      const index = plans.value.findIndex(p => p.id === id)
      if (index !== -1) {
        plans.value[index] = plan
      }
    }
  }

  async function duplicatePlan(id: string): Promise<DesignPlan | null> {
    const plan = await planDB.getById(id)
    if (!plan) return null

    const normalizedConfig = normalizeBalconyConfig(plan.balconyConfig)

    const newPlan = await planDB.create({
      name: `${plan.name} (副本)`,
      thumbnail: plan.thumbnail,
      balconyConfig: normalizedConfig,
      elements: migrateElementWeights(plan.elements),
      currentSeason: plan.currentSeason
    })

    plans.value.push(newPlan)
    return newPlan
  }

  async function getPlan(id: string): Promise<DesignPlan | undefined> {
    return await planDB.getById(id)
  }

  return {
    plans,
    loading,
    loadPlans,
    deletePlan,
    renamePlan,
    duplicatePlan,
    getPlan
  }
})
