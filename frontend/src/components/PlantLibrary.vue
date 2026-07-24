<template>
  <div class="plant-library">
    <div class="search-bar">
      <el-input
        v-model="plantsStore.searchKeyword"
        placeholder="搜索植物..."
        clearable
        @input="plantsStore.setSearchKeyword(plantsStore.searchKeyword)"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
    </div>

    <div class="filters">
      <el-select
        v-model="plantsStore.selectedCategory"
        placeholder="类型"
        style="width: 120px"
        @change="plantsStore.setCategory"
      >
        <el-option
          v-for="cat in plantsStore.categories"
          :key="cat.value"
          :label="cat.label"
          :value="cat.value"
        />
      </el-select>

      <el-select
        v-model="plantsStore.selectedLight"
        placeholder="光照"
        style="width: 120px"
        @change="plantsStore.setLight"
      >
        <el-option
          v-for="light in plantsStore.lights"
          :key="light.value"
          :label="light.label"
          :value="light.value"
        />
      </el-select>

      <el-select
        v-model="plantsStore.selectedDifficulty"
        placeholder="难度"
        style="width: 120px"
        @change="plantsStore.setDifficulty"
      >
        <el-option
          v-for="diff in plantsStore.difficulties"
          :key="diff.value"
          :label="diff.label"
          :value="diff.value"
        />
      </el-select>

      <el-button @click="plantsStore.resetFilters">
        <el-icon><Refresh /></el-icon>
        重置
      </el-button>
    </div>

    <div class="plant-list">
      <el-loading v-if="plantsStore.loading" text="加载中..." />
      
      <el-empty v-else-if="plantsStore.filteredPlants.length === 0" description="暂无植物" />
      
      <div v-else class="plant-grid">
        <div
          v-for="plant in plantsStore.filteredPlants"
          :key="plant.id"
          class="plant-card"
          draggable="true"
          @dragstart="onDragStart($event, plant)"
        >
          <div class="plant-icon">{{ plant.seasons.spring }}</div>
          <div class="plant-info">
            <div class="plant-name">{{ plant.name }}</div>
            <div class="plant-tags">
              <el-tag size="small" type="success">{{ getLightText(plant.lightRequirement) }}</el-tag>
              <el-tag size="small" type="info">{{ getDifficultyText(plant.difficulty) }}</el-tag>
            </div>
            <div class="plant-size">
              <el-icon><Grid /></el-icon>
              <span>{{ plant.matureSize.width }}×{{ plant.matureSize.height }}cm</span>
            </div>
            <div class="plant-price">
              <span class="price-label">参考价:</span>
              <span class="price-value">¥{{ plant.price }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { usePlantsStore } from '@/stores/plants'
import { lightMap, difficultyMap } from '@/mock/plants'
import { Search, Refresh, Grid } from '@element-plus/icons-vue'
import type { Plant, LightRequirement, Difficulty } from '@/types'

const plantsStore = usePlantsStore()

const emit = defineEmits<{
  (e: 'plant-drag', plant: Plant): void
}>()

onMounted(() => {
  plantsStore.loadPlants()
})

function getLightText(value: LightRequirement): string {
  return lightMap[value] || value
}

function getDifficultyText(value: Difficulty): string {
  return difficultyMap[value] || value
}

function onDragStart(event: DragEvent, plant: Plant) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('plant', JSON.stringify(plant))
    event.dataTransfer.effectAllowed = 'copy'
  }
  emit('plant-drag', plant)
}
</script>

<style scoped>
.plant-library {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.search-bar {
  margin-bottom: 16px;
}

.filters {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.plant-list {
  flex: 1;
  overflow-y: auto;
}

.plant-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.plant-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px;
  cursor: grab;
  transition: all 0.2s;
}

.plant-card:hover {
  border-color: #3b82f6;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.15);
}

.plant-card:active {
  cursor: grabbing;
}

.plant-icon {
  text-align: center;
  font-size: 48px;
  margin-bottom: 8px;
}

.plant-info {
  text-align: center;
}

.plant-name {
  font-weight: 600;
  margin-bottom: 8px;
  color: #1f2937;
}

.plant-tags {
  display: flex;
  gap: 4px;
  justify-content: center;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.plant-size {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 4px;
}

.plant-price {
  font-size: 12px;
  color: #6b7280;
}

.price-value {
  color: #16a34a;
  font-weight: 600;
}
</style>
