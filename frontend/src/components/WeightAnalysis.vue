<template>
  <div class="weight-analysis">
    <h3 class="analysis-title">承重安全评估</h3>

    <div class="risk-banner" :class="analysis.overallRisk">
      <span class="risk-badge">{{ riskLabelMap[analysis.overallRisk] }}</span>
      <span class="risk-text">整体平均荷载 {{ analysis.averageLoad.toFixed(1) }} / {{ analysis.allowedLoad }} kg/㎡</span>
    </div>

    <div class="weight-stats">
      <div class="stat-item">
        <span class="stat-label">总重量</span>
        <span class="stat-value">{{ analysis.totalWeight.toFixed(1) }} kg</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">平均荷载</span>
        <span class="stat-value" :style="{ color: riskColorMap[analysis.overallRisk] }">
          {{ analysis.averageLoad.toFixed(1) }} kg/㎡
        </span>
      </div>
      <div class="stat-item">
        <span class="stat-label">峰值荷载</span>
        <span class="stat-value" :style="{ color: riskColorMap[peakRisk] }">
          {{ analysis.peakLoad.toFixed(1) }} kg/㎡
        </span>
      </div>
    </div>

    <div class="risk-summary">
      <div class="summary-line">
        <span>允许荷载</span>
        <span>{{ analysis.allowedLoad }} kg/㎡</span>
      </div>
      <div class="summary-line">
        <span>局部超载区域</span>
        <span :class="{ 'has-risk': analysis.riskCells.length > 0 }">
          {{ analysis.riskCells.length }} 处
        </span>
      </div>
    </div>

    <el-alert
      v-if="analysis.overallRisk === 'danger'"
      type="error"
      :closable="false"
      show-icon
      title="整体荷载已超出允许值，请减少植物或家具重量"
    />
    <el-alert
      v-else-if="analysis.overallRisk === 'warning'"
      type="warning"
      :closable="false"
      show-icon
      title="整体荷载接近允许上限，建议留出安全余量"
    />
    <el-alert
      v-else-if="analysis.riskCells.length > 0"
      type="warning"
      :closable="false"
      show-icon
      title="存在局部超载区域，建议分散重物摆放位置"
    />
    <el-alert
      v-else
      type="success"
      :closable="false"
      show-icon
      title="当前布局承重安全"
    />

    <el-button
      class="toggle-btn"
      :type="editorStore.showWeightRisk ? 'danger' : 'default'"
      @click="editorStore.toggleWeightRisk"
    >
      <el-icon><Warning /></el-icon>
      {{ editorStore.showWeightRisk ? '隐藏风险区域' : '在画布标出风险区域' }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { riskLabelMap, riskColorMap, riskLevelFromLoad } from '@/utils/weight'
import { Warning } from '@element-plus/icons-vue'

const editorStore = useEditorStore()

const analysis = computed(() => editorStore.weightAnalysis)

// 峰值荷载对应的风险等级，用于峰值数值配色。
const peakRisk = computed(() =>
  riskLevelFromLoad(analysis.value.peakLoad, analysis.value.allowedLoad)
)
</script>

<style scoped>
.weight-analysis {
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

.risk-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  margin-bottom: 12px;
}

.risk-banner.safe {
  background: #f0fdf4;
}

.risk-banner.warning {
  background: #fffbeb;
}

.risk-banner.danger {
  background: #fef2f2;
}

.risk-badge {
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  color: white;
}

.risk-banner.safe .risk-badge {
  background: #22c55e;
}

.risk-banner.warning .risk-badge {
  background: #f59e0b;
}

.risk-banner.danger .risk-badge {
  background: #ef4444;
}

.risk-text {
  font-size: 13px;
  color: #4b5563;
}

.weight-stats {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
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

.risk-summary {
  margin-bottom: 12px;
}

.summary-line {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #4b5563;
  padding: 6px 0;
  border-bottom: 1px solid #f3f4f6;
}

.summary-line .has-risk {
  color: #ef4444;
  font-weight: 600;
}

.toggle-btn {
  width: 100%;
  margin-top: 12px;
}
</style>
