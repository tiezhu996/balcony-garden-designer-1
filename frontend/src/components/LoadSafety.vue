<template>
  <div class="load-safety">
    <div class="header">
      <h3 class="title">阳台承重安全</h3>
      <el-tag
        :type="tagType"
        effect="dark"
        size="small"
      >
        {{ statusLabel }}
      </el-tag>
    </div>

    <div class="status-bar" :class="analysis.overallStatus">
      <div class="status-indicator">
        <el-icon :size="28"><component :is="statusIcon" /></el-icon>
      </div>
      <div class="status-text">
        <div class="status-main">{{ statusLabel }}</div>
        <div class="status-sub">{{ statusDescription }}</div>
      </div>
    </div>

    <div class="metrics">
      <div class="metric-item">
        <span class="metric-label">总重量</span>
        <span class="metric-value">{{ analysis.totalWeight.toFixed(1) }} <small>kg</small></span>
      </div>
      <div class="metric-item">
        <span class="metric-label">阳台面积</span>
        <span class="metric-value">{{ analysis.totalArea.toFixed(2) }} <small>m²</small></span>
      </div>
      <div class="metric-item">
        <span class="metric-label">平均荷载</span>
        <span class="metric-value" :class="getMetricClass(analysis.averageLoad)">
          {{ analysis.averageLoad.toFixed(1) }} <small>kg/㎡</small>
        </span>
      </div>
      <div class="metric-item">
        <span class="metric-label">最大局部荷载</span>
        <span class="metric-value" :class="getMetricClass(analysis.maxLocalLoad)">
          {{ analysis.maxLocalLoad.toFixed(1) }} <small>kg/㎡</small>
        </span>
      </div>
      <div class="metric-item">
        <span class="metric-label">允许荷载</span>
        <span class="metric-value">{{ analysis.allowedLoad }} <small>kg/㎡</small></span>
      </div>
    </div>

    <div class="load-bar">
      <div class="load-bar-track">
        <div
          class="load-bar-fill safe"
          :style="{ width: warningPercent + '%' }"
        />
        <div
          class="load-bar-fill warning"
          :style="{ width: dangerPercent + '%', left: warningPercent + '%' }"
        />
        <div
          class="load-bar-marker"
          :style="{ left: markerPercent + '%' }"
          :class="analysis.overallStatus"
          :title="`平均荷载 ${analysis.averageLoad.toFixed(1)} kg/㎡`"
        />
      </div>
      <div class="load-bar-labels">
        <span>0</span>
        <span>{{ (analysis.allowedLoad * 0.8).toFixed(0) }}</span>
        <span>{{ analysis.allowedLoad }}</span>
      </div>
    </div>

    <div class="risk-counts" v-if="analysis.warningCount + analysis.dangerCount > 0">
      <el-alert
        v-if="analysis.dangerCount > 0"
        type="error"
        :closable="false"
        show-icon
      >
        <template #title>发现 {{ analysis.dangerCount }} 个危险区域，已超出允许荷载，请立即调整布局。</template>
      </el-alert>
      <el-alert
        v-else-if="analysis.warningCount > 0"
        type="warning"
        :closable="false"
        show-icon
      >
        <template #title>发现 {{ analysis.warningCount }} 个警告区域，局部荷载接近上限，建议分散摆放。</template>
      </el-alert>
    </div>

    <div class="overlay-toggle">
      <el-switch
        :model-value="editorStore.showLoadOverlay"
        @change="editorStore.toggleLoadOverlay()"
      />
      <span>在画布上标记风险区域</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { CircleCheck, Warning, CircleClose } from '@element-plus/icons-vue'
import type { LoadStatus } from '@/types'

const editorStore = useEditorStore()
const analysis = computed(() => editorStore.loadAnalysis)

const tagType = computed(() => {
  switch (analysis.value.overallStatus) {
    case 'danger': return 'danger'
    case 'warning': return 'warning'
    default: return 'success'
  }
})

const statusIcon = computed(() => {
  switch (analysis.value.overallStatus) {
    case 'danger': return CircleClose
    case 'warning': return Warning
    default: return CircleCheck
  }
})

const statusLabelMap: Record<LoadStatus, string> = {
  safe: '安全',
  warning: '警告',
  danger: '危险'
}

const statusLabel = computed(() => statusLabelMap[analysis.value.overallStatus])

const statusDescription = computed(() => {
  switch (analysis.value.overallStatus) {
    case 'danger':
      return '局部或平均荷载超出允许值，存在安全隐患'
    case 'warning':
      return '荷载接近允许值，请注意分散摆放'
    default:
      return '荷载处于安全范围内'
  }
})

// Boundary semantics match classifyLoad in @/utils/load:
//  value >= allowedLoad           -> danger  (exactly 100% is danger)
//  value >= 0.8 * allowedLoad     -> warning (exactly 80% is warning)
//  otherwise                      -> safe
function getMetricClass(value: number): string {
  const allowed = analysis.value.allowedLoad
  if (allowed <= 0) return 'danger'
  if (value >= allowed) return 'danger'
  if (value >= allowed * 0.8) return 'warning'
  return 'safe'
}

const warningPercent = computed(() => 80)
const dangerPercent = computed(() => 20)
const markerPercent = computed(() => {
  const ratio = analysis.value.allowedLoad > 0
    ? (analysis.value.averageLoad / analysis.value.allowedLoad) * 100
    : 0
  return Math.min(Math.max(ratio, 0), 100)
})
</script>

<style scoped>
.load-safety {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.status-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 16px;
}

.status-bar.safe {
  background: #f0fdf4;
  color: #166534;
}

.status-bar.warning {
  background: #fffbeb;
  color: #92400e;
}

.status-bar.danger {
  background: #fef2f2;
  color: #991b1b;
}

.status-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-main {
  font-size: 16px;
  font-weight: 700;
}

.status-sub {
  font-size: 12px;
  opacity: 0.85;
  margin-top: 2px;
}

.metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 16px;
}

.metric-item {
  display: flex;
  flex-direction: column;
  padding: 10px;
  background: #f9fafb;
  border-radius: 6px;
}

.metric-label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 4px;
}

.metric-value {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.metric-value small {
  font-size: 11px;
  font-weight: 400;
  color: #6b7280;
  margin-left: 2px;
}

.metric-value.safe { color: #16a34a; }
.metric-value.warning { color: #d97706; }
.metric-value.danger { color: #dc2626; }

.load-bar {
  margin-bottom: 16px;
}

.load-bar-track {
  position: relative;
  height: 10px;
  background: #f3f4f6;
  border-radius: 5px;
  overflow: visible;
}

.load-bar-fill {
  position: absolute;
  top: 0;
  height: 100%;
  border-radius: 5px;
}

.load-bar-fill.safe {
  left: 0;
  background: #bbf7d0;
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

.load-bar-fill.warning {
  background: #fde68a;
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}

.load-bar-marker {
  position: absolute;
  top: 50%;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #16a34a;
  border: 2px solid white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transform: translate(-50%, -50%);
  transition: left 0.3s;
}

.load-bar-marker.warning { background: #d97706; }
.load-bar-marker.danger { background: #dc2626; }

.load-bar-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 10px;
  color: #9ca3af;
}

.risk-counts {
  margin-bottom: 12px;
}

.overlay-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #4b5563;
}
</style>
