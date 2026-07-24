import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { DesignPlan } from '@/types'
import { planDB } from '@/utils/db'
import { normalizeBalconyConfig, normalizeElement } from '@/utils/load'

function normalizePlan(plan: DesignPlan): DesignPlan {
  return {
    ...plan,
    balconyConfig: normalizeBalconyConfig(plan.balconyConfig),
    elements: (plan.elements || []).map(normalizeElement)
  }
}

export const usePlansStore = defineStore('plans', () => {
  const plans = ref<DesignPlan[]>([])
  const loading = ref(false)

  async function loadPlans() {
    loading.value = true
    try {
      const raw = await planDB.getAll()
      plans.value = raw.map(normalizePlan)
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
        plans.value[index] = normalizePlan(plan)
      }
    }
  }

  async function duplicatePlan(id: string): Promise<DesignPlan | null> {
    const plan = await planDB.getById(id)
    if (!plan) return null

    const normalized = normalizePlan(plan)
    const newPlan = await planDB.create({
      name: `${plan.name} (副本)`,
      thumbnail: plan.thumbnail,
      balconyConfig: { ...normalized.balconyConfig },
      elements: normalized.elements.map(e => ({ ...e })),
      currentSeason: normalized.currentSeason
    })

    plans.value.push(normalizePlan(newPlan))
    return newPlan
  }

  async function getPlan(id: string): Promise<DesignPlan | undefined> {
    const plan = await planDB.getById(id)
    return plan ? normalizePlan(plan) : plan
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
