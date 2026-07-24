<template>
  <div class="balcony-config">
    <h3 class="config-title">阳台设置</h3>
    
    <el-form label-width="80px" :model="config" :rules="rules" ref="formRef">
      <el-form-item label="长度" prop="length">
        <el-input-number
          v-model="config.length"
          :min="1"
          :max="10"
          :step="0.5"
          controls-position="right"
          @change="updateConfig('length', config.length)"
        />
        <span class="unit">米</span>
      </el-form-item>
      
      <el-form-item label="宽度" prop="width">
        <el-input-number
          v-model="config.width"
          :min="0.5"
          :max="5"
          :step="0.5"
          controls-position="right"
          @change="updateConfig('width', config.width)"
        />
        <span class="unit">米</span>
      </el-form-item>
      
      <el-form-item label="朝向" prop="orientation">
        <el-select v-model="config.orientation" @change="updateConfig('orientation', config.orientation)">
          <el-option label="东向" value="east" />
          <el-option label="南向" value="south" />
          <el-option label="西向" value="west" />
          <el-option label="北向" value="north" />
        </el-select>
      </el-form-item>
      
      <el-form-item label="楼层" prop="floor">
        <el-input-number
          v-model="config.floor"
          :min="1"
          :max="50"
          controls-position="right"
          @change="updateConfig('floor', config.floor)"
        />
        <span class="unit">层</span>
      </el-form-item>
      
      <el-form-item label="网格" prop="gridSize">
        <el-select v-model="config.gridSize" @change="updateConfig('gridSize', config.gridSize)">
          <el-option label="10cm" :value="10" />
          <el-option label="20cm" :value="20" />
          <el-option label="30cm" :value="30" />
        </el-select>
      </el-form-item>

      <el-divider content-position="left">承重安全</el-divider>

      <el-form-item label="允许荷载" prop="allowedLoad">
        <el-input-number
          v-model="config.allowedLoad"
          :min="50"
          :max="1000"
          :step="10"
          controls-position="right"
          @change="updateConfig('allowedLoad', config.allowedLoad)"
        />
        <span class="unit">kg/㎡</span>
      </el-form-item>
      <div class="load-hint">
        <el-icon><InfoFilled /></el-icon>
        <span>普通住宅阳台设计荷载通常约 200~250 kg/㎡，请按房屋实际情况设置。</span>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import { useEditorStore } from '@/stores/editor'
import type { FormInstance, FormRules } from 'element-plus'
import type { BalconyConfig } from '@/types'
import { InfoFilled } from '@element-plus/icons-vue'

const editorStore = useEditorStore()
const formRef = ref<FormInstance>()

const config = reactive<BalconyConfig>({ ...editorStore.balconyConfig })

const rules: FormRules = {
  length: [{ type: 'number', required: true, message: '请输入阳台长度', trigger: 'change' }],
  width: [{ type: 'number', required: true, message: '请输入阳台宽度', trigger: 'change' }],
  orientation: [{ required: true, message: '请选择阳台朝向', trigger: 'change' }],
  floor: [{ type: 'number', required: true, message: '请输入楼层', trigger: 'change' }],
  allowedLoad: [{ type: 'number', required: true, message: '请输入允许荷载', trigger: 'change' }]
}

function updateConfig(key: keyof BalconyConfig, value: any) {
  editorStore.setBalconyConfig({ [key]: value })
}

watch(() => editorStore.balconyConfig, (newConfig) => {
  Object.assign(config, newConfig)
}, { deep: true })
</script>

<style scoped>
.balcony-config {
  background: white;
  border-radius: 8px;
  padding: 16px;
}

.config-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.unit {
  margin-left: 8px;
  color: #6b7280;
}

.load-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: -4px;
  padding: 8px 10px;
  background: #eff6ff;
  border-radius: 6px;
  font-size: 12px;
  color: #1d4ed8;
  line-height: 1.5;
}

.load-hint .el-icon {
  margin-top: 2px;
  flex-shrink: 0;
}
</style>
