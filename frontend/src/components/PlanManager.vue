<template>
  <div class="plan-manager">
    <div class="manager-header">
      <h3 class="title">我的方案</h3>
      <el-button type="primary" @click="showCreateDialog = true">
        <el-icon><Plus /></el-icon>
        新建方案
      </el-button>
    </div>

    <el-loading v-if="plansStore.loading" text="加载中..." />

    <el-empty v-else-if="plansStore.plans.length === 0" description="暂无保存的方案" />

    <div v-else class="plan-list">
      <div
        v-for="plan in plansStore.plans"
        :key="plan.id"
        class="plan-card"
      >
        <div class="plan-preview">
          <img :src="plan.thumbnail" :alt="plan.name" />
        </div>
        <div class="plan-info">
          <div class="plan-name">{{ plan.name }}</div>
          <div class="plan-date">{{ formatDate(plan.createdAt) }}</div>
          <div class="plan-size">
            {{ plan.balconyConfig.length }}×{{ plan.balconyConfig.width }}m
          </div>
        </div>
        <div class="plan-actions">
          <el-tooltip content="打开">
            <el-button link type="primary" @click="openPlan(plan)">
              <el-icon><FolderOpened /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="复制">
            <el-button link type="primary" @click="duplicatePlan(plan.id)">
              <el-icon><CopyDocument /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="重命名">
            <el-button link type="primary" @click="showRenameDialog(plan)">
              <el-icon><Edit /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="删除">
            <el-button link type="danger" @click="deletePlan(plan.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </div>
    </div>

    <el-dialog v-model="showCreateDialog" title="保存方案" width="400px">
      <el-form label-width="80px">
        <el-form-item label="方案名称">
          <el-input v-model="newPlanName" placeholder="请输入方案名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="saveNewPlan">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showRenameDialogVisible" title="重命名方案" width="400px">
      <el-form label-width="80px">
        <el-form-item label="新名称">
          <el-input v-model="renameName" placeholder="请输入新名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showRenameDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmRename">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { usePlansStore } from '@/stores/plans'
import { useEditorStore } from '@/stores/editor'
import type { DesignPlan } from '@/types'
import { Plus, FolderOpened, CopyDocument, Edit, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps<{
  getThumbnail?: () => string
}>()

const emit = defineEmits<{
  (e: 'open-plan', plan: DesignPlan): void
}>()

const plansStore = usePlansStore()
const editorStore = useEditorStore()

const showCreateDialog = ref(false)
const showRenameDialogVisible = ref(false)
const newPlanName = ref('')
const renameName = ref('')
const currentRenamingPlan = ref<DesignPlan | null>(null)

onMounted(() => {
  plansStore.loadPlans()
})

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN')
}

function openPlan(plan: DesignPlan) {
  emit('open-plan', plan)
}

async function duplicatePlan(id: string) {
  await plansStore.duplicatePlan(id)
  ElMessage.success('方案已复制')
}

async function deletePlan(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个方案吗？此操作不可恢复。', '删除确认', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await plansStore.deletePlan(id)
    ElMessage.success('方案已删除')
  } catch {
    // 用户取消
  }
}

function showRenameDialog(plan: DesignPlan) {
  currentRenamingPlan.value = plan
  renameName.value = plan.name
  showRenameDialogVisible.value = true
}

async function confirmRename() {
  if (!currentRenamingPlan.value || !renameName.value.trim()) {
    ElMessage.warning('请输入方案名称')
    return
  }
  await plansStore.renamePlan(currentRenamingPlan.value.id, renameName.value.trim())
  showRenameDialogVisible.value = false
  ElMessage.success('重命名成功')
}

async function saveNewPlan() {
  if (!newPlanName.value.trim()) {
    ElMessage.warning('请输入方案名称')
    return
  }

  const thumbnail = props.getThumbnail ? props.getThumbnail() : ''
  
  await editorStore.savePlan(newPlanName.value.trim(), thumbnail)
  await plansStore.loadPlans()
  showCreateDialog.value = false
  newPlanName.value = ''
  ElMessage.success('方案已保存')
}
</script>

<style scoped>
.plan-manager {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.manager-header {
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

.plan-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.plan-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  transition: all 0.2s;
}

.plan-card:hover {
  border-color: #3b82f6;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.1);
}

.plan-preview {
  width: 80px;
  height: 60px;
  border-radius: 4px;
  overflow: hidden;
  background: #f3f4f6;
  flex-shrink: 0;
}

.plan-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.plan-info {
  flex: 1;
  min-width: 0;
}

.plan-name {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plan-date {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 2px;
}

.plan-size {
  font-size: 12px;
  color: #9ca3af;
}

.plan-actions {
  display: flex;
  gap: 8px;
}
</style>
