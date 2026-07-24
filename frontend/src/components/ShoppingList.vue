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

    <el-table v-else :data="editorStore.shoppingList" stripe style="width: 100%" size="small">
      <el-table-column prop="name" label="物品名称" min-width="100" />
      <el-table-column prop="type" label="类型" width="60">
        <template #default="{ row }">
          <el-tag size="small">{{ getTypeLabel(row.type) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="quantity" label="数量" width="50" align="center" />
      <el-table-column prop="unitWeight" label="单重(kg)" width="75" align="right">
        <template #default="{ row }">
          {{ row.unitWeight }}
        </template>
      </el-table-column>
      <el-table-column prop="totalWeight" label="总重(kg)" width="75" align="right">
        <template #default="{ row }">
          <span class="weight-value">{{ row.totalWeight }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="price" label="单价(元)" width="75" align="right" />
      <el-table-column prop="totalPrice" label="小计(元)" width="75" align="right">
        <template #default="{ row }">
          <span class="total-price">{{ row.totalPrice }}</span>
        </template>
      </el-table-column>
    </el-table>

    <div v-if="editorStore.shoppingList.length > 0" class="total-row">
      <div class="total-item">
        <span class="total-label">总重量:</span>
        <span class="total-value weight-total">{{ editorStore.totalWeight.toFixed(1) }} kg</span>
      </div>
      <div class="total-item">
        <span class="total-label">合计:</span>
        <span class="total-amount">¥{{ editorStore.totalCost }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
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

function getTypeLabel(type: ElementType): string {
  return typeMap[type] || type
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

.weight-value {
  color: #6366f1;
  font-weight: 500;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-top: 12px;
  background: #f0f9eb;
  border-radius: 8px;
}

.total-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.total-label {
  font-size: 14px;
  color: #374151;
}

.total-value {
  font-size: 16px;
  font-weight: 700;
}

.weight-total {
  color: #6366f1;
}

.total-amount {
  font-size: 20px;
  font-weight: 700;
  color: #16a34a;
}

.total-price {
  color: #16a34a;
  font-weight: 500;
}
</style>
