<template>
  <div class="load-assessment">
    <div class="section-header">
      <h3 class="title">承重安全评估</h3>
      <el-tag :type="tagType" effect="dark" size="large">
        <el-icon class="status-icon"><component :is="statusIcon" /></el-icon>
        {{ riskLabel }}
      </el-tag>
    </div>

    <div class="assessment-content">
      <div class="load-gauge">
        <el-progress
          type="dashboard"
          :percentage="loadPercentage"
          :color="gaugeColor"
          :stroke-width="12"
          :width="120"
          :format="formatPercentage"
        />
        <div class="gauge-subtitle">
          局部最大荷载 {{ assessment.maxLocalLoad }} kg/㎡
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">{{ assessment.totalWeight }}</div>
          <div class="stat-label">总重量 (kg)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ assessment.averageLoad }}</div>
          <div class="stat-label">平均荷载 (kg/㎡)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ assessment.totalArea }}</div>
          <div class="stat-label">阳台面积 (㎡)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value allowable">{{ assessment.allowableLoad }}</div>
          <div class="stat-label">允许荷载 (kg/㎡)</div>
        </div>
      </div>

      <div v-if="assessment.elementWeights.length > 0" class="weight-breakdown">
        <h4>物品重量明细</h4>
        <div class="weight-list">
          <div
            v-for="ew in assessment.elementWeights"
            :key="ew.elementId"
            class="weight-item"
          >
            <span class="item-name">{{ ew.name }}</span>
            <span class="item-type">
              <el-tag size="small" type="info">{{ getTypeLabel(ew.type) }}</el-tag>
            </span>
            <span class="item-weight">{{ ew.weight }} kg</span>
          </div>
        </div>
      </div>

      <div class="suggestions">
        <h4>安全建议</h4>
        <ul>
          <li v-for="(suggestion, index) in assessment.suggestions" :key="index">
            <el-icon><InfoFilled /></el-icon>
            {{ suggestion }}
          </li>
        </ul>
      </div>

      <div class="legend">
        <span class="legend-title">风险图例:</span>
        <span class="legend-item safe">
          <span class="legend-dot" style="background: #22c55e"></span>
          安全 (&lt;80%)
        </span>
        <span class="legend-item warning">
          <span class="legend-dot" style="background: #f59e0b"></span>
          警告 (80-100%)
        </span>
        <span class="legend-item danger">
          <span class="legend-dot" style="background: #ef4444"></span>
          危险 (&gt;100%)
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { InfoFilled, CircleCheck, Warning, CircleClose } from '@element-plus/icons-vue'
import { getRiskLabel, getRiskColor } from '@/utils/load'
import type { ElementType, RiskLevel } from '@/types'

const editorStore = useEditorStore()

const assessment = computed(() => editorStore.loadAssessment)

const riskLabel = computed(() => getRiskLabel(assessment.value.overallRiskLevel))

const tagType = computed(() => {
  switch (assessment.value.overallRiskLevel) {
    case 'safe': return 'success'
    case 'warning': return 'warning'
    case 'danger': return 'danger'
  }
})

const statusIcon = computed(() => {
  switch (assessment.value.overallRiskLevel) {
    case 'safe': return CircleCheck
    case 'warning': return Warning
    case 'danger': return CircleClose
  }
})

const gaugeColor = computed(() => {
  const level = assessment.value.overallRiskLevel
  const color = getRiskColor(level)
  return [[loadPercentage.value / 100, color]]
})

const loadPercentage = computed(() => {
  const maxLoad = Math.max(assessment.value.averageLoad, assessment.value.maxLocalLoad)
  return Math.min(100, Math.round((maxLoad / assessment.value.allowableLoad) * 100))
})

function formatPercentage() {
  return `${loadPercentage.value}%`
}

const typeMap: Record<ElementType, string> = {
  plant: '植物',
  pot: '花盆',
  shelf: '花架',
  table: '桌子',
  chair: '椅子',
  lamp: '灯具'
}

function getTypeLabel(type: ElementType): string {
  return typeMap[type] || type
}
</script>

<style scoped>
.load-assessment {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.status-icon {
  margin-right: 4px;
  vertical-align: middle;
}

.assessment-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.load-gauge {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
}

.gauge-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: #6b7280;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.stat-card {
  padding: 10px;
  background: #f9fafb;
  border-radius: 6px;
  text-align: center;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #1f2937;
  line-height: 1.2;
}

.stat-value.allowable {
  color: #3b82f6;
}

.stat-label {
  font-size: 11px;
  color: #6b7280;
  margin-top: 2px;
}

.weight-breakdown h4 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #374151;
  font-weight: 600;
}

.weight-list {
  max-height: 150px;
  overflow-y: auto;
  border: 1px solid #f3f4f6;
  border-radius: 6px;
}

.weight-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  font-size: 12px;
  border-bottom: 1px solid #f9fafb;
}

.weight-item:last-child {
  border-bottom: none;
}

.item-name {
  flex: 1;
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-type {
  margin: 0 8px;
}

.item-weight {
  font-weight: 600;
  color: #1f2937;
  white-space: nowrap;
}

.suggestions h4 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #374151;
  font-weight: 600;
}

.suggestions ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.suggestions li {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  color: #4b5563;
  padding: 4px 0;
  line-height: 1.5;
}

.suggestions li .el-icon {
  color: #3b82f6;
  margin-top: 2px;
  flex-shrink: 0;
  font-size: 14px;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: #f9fafb;
  border-radius: 6px;
  font-size: 11px;
  color: #6b7280;
}

.legend-title {
  font-weight: 500;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
</style>
