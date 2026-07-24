import { openDB, type IDBPDatabase } from 'idb'
import type { DesignPlan } from '@/types'

const DB_NAME = 'balcony-garden-db'
const DB_VERSION = 1
const STORE_NAME = 'plans'

let dbInstance: IDBPDatabase | null = null

async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
  })

  return dbInstance
}

export const planDB = {
  async getAll(): Promise<DesignPlan[]> {
    const db = await getDB()
    return db.getAll(STORE_NAME)
  },

  async getById(id: string): Promise<DesignPlan | undefined> {
    const db = await getDB()
    return db.get(STORE_NAME, id)
  },

  async save(plan: DesignPlan): Promise<void> {
    const db = await getDB()
    plan.updatedAt = new Date().toISOString()
    await db.put(STORE_NAME, plan)
  },

  async delete(id: string): Promise<void> {
    const db = await getDB()
    await db.delete(STORE_NAME, id)
  },

  async create(plan: Omit<DesignPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<DesignPlan> {
    const newPlan: DesignPlan = {
      ...plan,
      id: `plan-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    await this.save(newPlan)
    return newPlan
  }
}
