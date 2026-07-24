<template>
  <div class="editor-view">
    <div class="editor-layout">
      <div class="left-panel">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="植物" name="plants">
            <PlantLibrary @plant-drag="onPlantDrag" />
          </el-tab-pane>
          <el-tab-pane label="家具" name="furniture">
            <FurnitureLibrary @furniture-drag="onFurnitureDrag" />
          </el-tab-pane>
        </el-tabs>
      </div>

      <div class="center-panel">
        <div
          class="canvas-container"
          @dragover.prevent
          @drop="onDrop"
        >
          <BalconyCanvas ref="canvasRef" />
        </div>
        <div class="season-panel">
          <SeasonSelector />
        </div>
      </div>

      <div class="right-panel">
        <div class="panel-section">
          <BalconyConfig />
        </div>
        <div class="panel-section">
          <SpaceAnalysis />
        </div>
        <div class="panel-section">
          <WeightAnalysis />
        </div>
        <div class="panel-section">
          <ShoppingList />
        </div>
        <div class="panel-section">
          <PlanManager
            :get-thumbnail="getThumbnail"
            @open-plan="onOpenPlan"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useEditorStore } from '@/stores/editor'
import type { DesignPlan, Plant } from '@/types'
import type { FurnitureItem } from '@/mock/furniture'
import BalconyCanvas from '@/components/BalconyCanvas.vue'
import PlantLibrary from '@/components/PlantLibrary.vue'
import FurnitureLibrary from '@/components/FurnitureLibrary.vue'
import BalconyConfig from '@/components/BalconyConfig.vue'
import SpaceAnalysis from '@/components/SpaceAnalysis.vue'
import WeightAnalysis from '@/components/WeightAnalysis.vue'
import ShoppingList from '@/components/ShoppingList.vue'
import SeasonSelector from '@/components/SeasonSelector.vue'
import PlanManager from '@/components/PlanManager.vue'

const editorStore = useEditorStore()
const canvasRef = ref<InstanceType<typeof BalconyCanvas> | null>(null)
const activeTab = ref('plants')

const draggedPlant = ref<Plant | null>(null)
const draggedFurniture = ref<FurnitureItem | null>(null)

function onPlantDrag(plant: Plant) {
  draggedPlant.value = plant
  draggedFurniture.value = null
}

function onFurnitureDrag(item: FurnitureItem) {
  draggedFurniture.value = item
  draggedPlant.value = null
}

function onDrop(event: DragEvent) {
  if (!event.dataTransfer || !canvasRef.value) return

  const plantData = event.dataTransfer.getData('plant')
  const furnitureData = event.dataTransfer.getData('furniture')

  const rect = event.currentTarget as HTMLElement
  const boundingRect = rect.getBoundingClientRect()
  const x = event.clientX - boundingRect.left - 50
  const y = event.clientY - boundingRect.top - 50

  if (plantData) {
    const plant = JSON.parse(plantData)
    canvasRef.value.addPlantElement(plant, Math.max(0, x), Math.max(0, y))
  } else if (furnitureData) {
    const furniture = JSON.parse(furnitureData)
    canvasRef.value.addFurnitureElement(furniture, Math.max(0, x), Math.max(0, y))
  }
}

function getThumbnail(): string {
  return canvasRef.value?.generateThumbnail() || ''
}

function onOpenPlan(plan: DesignPlan) {
  editorStore.loadFromPlan(plan)
}
</script>

<style scoped>
.editor-view {
  height: 100%;
  padding: 16px;
  background: #f3f4f6;
}

.editor-layout {
  display: grid;
  grid-template-columns: 280px 1fr 320px;
  gap: 16px;
  height: 100%;
  min-height: 700px;
}

.left-panel,
.right-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.panel-section {
  background: white;
  border-radius: 8px;
}

.center-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.canvas-container {
  flex: 1;
  background: white;
  border-radius: 8px;
  min-height: 500px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: auto;
}

.season-panel {
  background: white;
  border-radius: 8px;
}

:deep(.el-tabs) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.el-tabs__content) {
  flex: 1;
  overflow: auto;
}
</style>
