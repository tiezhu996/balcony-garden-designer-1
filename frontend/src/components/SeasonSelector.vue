<template>
  <div class="season-selector">
    <h3 class="title">季节预览</h3>
    <div class="season-buttons">
      <el-radio-group v-model="currentSeason" @change="onSeasonChange">
        <el-radio-button value="spring">
          <span class="season-icon">🌸</span>
          <span>春</span>
        </el-radio-button>
        <el-radio-button value="summer">
          <span class="season-icon">☀️</span>
          <span>夏</span>
        </el-radio-button>
        <el-radio-button value="autumn">
          <span class="season-icon">🍂</span>
          <span>秋</span>
        </el-radio-button>
        <el-radio-button value="winter">
          <span class="season-icon">❄️</span>
          <span>冬</span>
        </el-radio-button>
      </el-radio-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import type { Season } from '@/types'

const editorStore = useEditorStore()

const currentSeason = computed({
  get: () => editorStore.currentSeason,
  set: (value: Season) => editorStore.setSeason(value)
})

function onSeasonChange(value: Season) {
  editorStore.setSeason(value)
}
</script>

<style scoped>
.season-selector {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.season-buttons {
  display: flex;
  justify-content: center;
}

.season-icon {
  margin-right: 4px;
}

:deep(.el-radio-button__inner) {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 70px;
}
</style>
