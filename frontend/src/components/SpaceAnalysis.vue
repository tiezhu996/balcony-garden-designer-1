<template>
  <div class="space-analysis">
    <h3 class="analysis-title">空间利用率分析</h3>
    
    <div class="gauge-container">
      <el-progress
        type="dashboard"
        :percentage="Math.round(editorStore.spaceAnalysis.usageRate)"
        :color="getGaugeColor(editorStore.spaceAnalysis.usageRate)"
      />
      <div class="gauge-label">已使用 {{ (editorStore.spaceAnalysis.usageRate).toFixed(1) }}%</div>
    </div>

    <div class="area-stats">
      <div class="stat-item">
        <span class="stat-label">总面积</span>
        <span class="stat-value">{{ (editorStore.spaceAnalysis.totalArea / 10000).toFixed(2) }} m²</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已使用</span>
        <span class="stat-value used">{{ (editorStore.spaceAnalysis.usedArea / 10000).toFixed(2) }} m²</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">可用</span>
        <span class="stat-value available">{{ (editorStore.spaceAnalysis.availableArea / 10000).toFixed(2) }} m²</span>
      </div>
    </div>

    <div class="suggestions">
      <h4>优化建议</h4>
      <ul>
        <li v-for="(suggestion, index) in editorStore.spaceAnalysis.suggestions" :key="index">
          <el-icon><InfoFilled /></el-icon>
          {{ suggestion }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEditorStore } from '@/stores/editor'
import { InfoFilled } from '@element-plus/icons-vue'

const editorStore = useEditorStore()

function getGaugeColor(rate: number): string {
  if (rate > 80) return '#ef4444'
  if (rate > 60) return '#f59e0b'
  return '#22c55e'
}
</script>

<style scoped>
.space-analysis {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.analysis-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.gauge-container {
  text-align: center;
  margin-bottom: 16px;
}

.gauge-label {
  margin-top: 8px;
  font-size: 14px;
  color: #6b7280;
}

.area-stats {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.stat-value.used {
  color: #f59e0b;
}

.stat-value.available {
  color: #22c55e;
}

.suggestions h4 {
  margin: 0 0 8px 0;
  font-size: 14px;
  color: #374151;
}

.suggestions ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.suggestions li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: #4b5563;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
}

.suggestions li:last-child {
  border-bottom: none;
}

.suggestions li .el-icon {
  color: #3b82f6;
  margin-top: 2px;
  flex-shrink: 0;
}
</style>
