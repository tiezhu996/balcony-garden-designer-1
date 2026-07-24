<template>
  <div class="shopping-list">
    <div class="list-header">
      <h3 class="title">采购清单</h3>
      <el-button @click="exportExcel" :disabled="editorStore.shoppingList.length === 0">
        <el-icon><Download /></el-icon>
        导出Excel
      </el-button>
    </div>

    <el-empty v-if="editorStore.shoppingList.length === 0" description="暂无物品" />

    <el-table v-else :data="editorStore.shoppingList" stripe style="width: 100%">
      <el-table-column prop="name" label="物品名称" min-width="110" />
      <el-table-column prop="type" label="类型" width="68">
        <template #default="{ row }">
          <el-tag size="small">{{ getTypeLabel(row.type) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="specification" label="规格" min-width="130" show-overflow-tooltip />
      <el-table-column prop="quantity" label="数量" width="56" align="center" />
      <el-table-column label="单件重量" width="88" align="right">
        <template #default="{ row }">
          {{ formatWeight(row.unitWeight) }}
        </template>
      </el-table-column>
      <el-table-column label="合计重量" width="88" align="right">
        <template #default="{ row }">
          <span class="weight-cell">{{ formatWeight(row.totalWeight) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="price" label="单价(元)" width="78" align="right" />
      <el-table-column prop="totalPrice" label="小计(元)" width="78" align="right">
        <template #default="{ row }">
          <span class="total-price">{{ row.totalPrice }}</span>
        </template>
      </el-table-column>
    </el-table>

    <div v-if="editorStore.shoppingList.length > 0" class="total-row">
      <div class="total-metrics">
        <div class="total-metric">
          <span class="total-label">总重量:</span>
          <span class="total-weight">{{ totalWeight.toFixed(1) }} kg</span>
        </div>
        <div class="total-metric">
          <span class="total-label">合计:</span>
          <span class="total-amount">¥{{ editorStore.totalCost }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { exportShoppingList } from '@/utils/excel'
import { Download } from '@element-plus/icons-vue'
import type { ElementType } from '@/types'

const editorStore = useEditorStore()

const typeMap: Record<ElementType, string> = {
  plant: '植物',
  pot: '花盆',
  shelf: '花架',
  table: '桌子',
  chair: '椅子',
  lamp: '灯具'
}

const totalWeight = computed(() => {
  return editorStore.shoppingList.reduce((sum, item) => sum + item.totalWeight, 0)
})

function getTypeLabel(type: ElementType): string {
  return typeMap[type] || type
}

function formatWeight(weight: number): string {
  if (!Number.isFinite(weight) || weight <= 0) return '—'
  return `${weight % 1 === 0 ? weight.toFixed(0) : weight.toFixed(1)} kg`
}

function exportExcel() {
  exportShoppingList(editorStore.shoppingList)
}
</script>

<style scoped>
.shopping-list {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.list-header {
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

.total-row {
  padding: 12px 16px;
  margin-top: 12px;
  background: #f0f9eb;
  border-radius: 8px;
}

.total-metrics {
  display: flex;
  justify-content: flex-end;
  gap: 24px;
  align-items: center;
}

.total-metric {
  display: flex;
  align-items: center;
  gap: 6px;
}

.total-label {
  font-size: 14px;
  color: #374151;
}

.total-amount {
  font-size: 20px;
  font-weight: 700;
  color: #16a34a;
}

.total-weight {
  font-size: 18px;
  font-weight: 700;
  color: #2563eb;
}

.total-price {
  color: #16a34a;
  font-weight: 500;
}

.weight-cell {
  color: #2563eb;
  font-weight: 500;
}
</style>
