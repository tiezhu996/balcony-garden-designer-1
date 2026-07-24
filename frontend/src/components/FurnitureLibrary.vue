<template>
  <div class="furniture-library">
    <div class="category-tabs">
      <el-tabs v-model="activeCategory">
        <el-tab-pane label="花架" name="shelf">
          <div class="item-grid">
            <div
              v-for="item in shelfItems"
              :key="item.id"
              class="furniture-item"
              draggable="true"
              @dragstart="onDragStart($event, item)"
            >
              <div class="item-icon">{{ item.icon }}</div>
              <div class="item-name">{{ item.name }}</div>
              <div class="item-price">¥{{ item.price }}</div>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane label="家具" name="furniture">
          <div class="item-grid">
            <div
              v-for="item in furnitureItems"
              :key="item.id"
              class="furniture-item"
              draggable="true"
              @dragstart="onDragStart($event, item)"
            >
              <div class="item-icon">{{ item.icon }}</div>
              <div class="item-name">{{ item.name }}</div>
              <div class="item-price">¥{{ item.price }}</div>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane label="灯具" name="lamp">
          <div class="item-grid">
            <div
              v-for="item in lampItems"
              :key="item.id"
              class="furniture-item"
              draggable="true"
              @dragstart="onDragStart($event, item)"
            >
              <div class="item-icon">{{ item.icon }}</div>
              <div class="item-name">{{ item.name }}</div>
              <div class="item-price">¥{{ item.price }}</div>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane label="花盆" name="pot">
          <div class="item-grid">
            <div
              v-for="item in potItems"
              :key="item.id"
              class="furniture-item"
              draggable="true"
              @dragstart="onDragStart($event, item)"
            >
              <div class="item-icon">{{ item.icon }}</div>
              <div class="item-name">{{ item.name }}</div>
              <div class="item-price">¥{{ item.price }}</div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { furniture } from '@/mock/furniture'
import type { FurnitureItem } from '@/mock/furniture'

const activeCategory = ref('shelf')

const emit = defineEmits<{
  (e: 'furniture-drag', item: FurnitureItem): void
}>()

const shelfItems = computed(() => furniture.filter(f => f.type === 'shelf'))
const furnitureItems = computed(() => furniture.filter(f => f.type === 'table' || f.type === 'chair'))
const lampItems = computed(() => furniture.filter(f => f.type === 'lamp'))
const potItems = computed(() => furniture.filter(f => f.type === 'pot'))

function onDragStart(event: DragEvent, item: FurnitureItem) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('furniture', JSON.stringify(item))
    event.dataTransfer.effectAllowed = 'copy'
  }
  emit('furniture-drag', item)
}
</script>

<style scoped>
.furniture-library {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.category-tabs {
  margin-bottom: 16px;
}

.item-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.furniture-item {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px;
  text-align: center;
  cursor: grab;
  transition: all 0.2s;
}

.furniture-item:hover {
  border-color: #3b82f6;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.15);
}

.furniture-item:active {
  cursor: grabbing;
}

.item-icon {
  font-size: 36px;
  margin-bottom: 8px;
}

.item-name {
  font-size: 13px;
  color: #374151;
  margin-bottom: 4px;
}

.item-price {
  font-size: 12px;
  color: #16a34a;
  font-weight: 600;
}
</style>
