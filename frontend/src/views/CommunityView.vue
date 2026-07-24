<template>
  <div class="community-view">
    <div class="view-header">
      <h2 class="page-title">社区方案</h2>
      <p class="page-desc">精选阳台设计方案，为您提供灵感</p>
    </div>

    <div class="filter-bar">
      <el-select
        v-model="communityStore.selectedStyle"
        placeholder="选择风格"
        style="width: 160px"
        @change="communityStore.setStyle"
      >
        <el-option
          v-for="style in communityStore.styles"
          :key="style.value"
          :label="style.label"
          :value="style.value"
        />
      </el-select>

      <div class="area-filter">
        <span class="filter-label">面积范围:</span>
        <el-input-number
          v-model="minAreaValue"
          :min="0"
          :max="20"
          :step="0.5"
          controls-position="right"
          placeholder="最小"
          style="width: 120px"
        />
        <span class="separator">-</span>
        <el-input-number
          v-model="maxAreaValue"
          :min="0"
          :max="20"
          :step="0.5"
          controls-position="right"
          placeholder="最大"
          style="width: 120px"
        />
        <el-button @click="applyAreaFilter">应用</el-button>
        <el-button link @click="resetFilters">重置</el-button>
      </div>
    </div>

    <el-loading v-if="communityStore.loading" text="加载中..." />

    <el-empty v-else-if="communityStore.filteredPlans.length === 0" description="暂无符合条件的方案" />

    <div v-else class="plan-grid">
      <div
        v-for="plan in communityStore.filteredPlans"
        :key="plan.id"
        class="community-card"
      >
        <div class="card-image">
          <img :src="plan.thumbnail" :alt="plan.name" />
        </div>
        <div class="card-content">
          <h3 class="plan-name">{{ plan.name }}</h3>
          <div class="plan-meta">
            <span class="author">
              <el-icon><User /></el-icon>
              {{ plan.author }}
            </span>
            <el-tag size="small" type="success">{{ styleMap[plan.style] }}</el-tag>
          </div>
          <div class="plan-stats">
            <span class="stat">
              <el-icon><Grid /></el-icon>
              {{ plan.balconySize.length }}×{{ plan.balconySize.width }}m
            </span>
            <span class="stat likes">
              <el-button
                link
                :type="plan.isFavorite ? 'danger' : 'default'"
                @click="toggleFavorite(plan.id)"
              >
                <el-icon><Star :filled="plan.isFavorite" /></el-icon>
                {{ plan.likes }}
              </el-button>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useCommunityStore } from '@/stores/community'
import { styleMap } from '@/mock/community'
import { User, Grid, Star } from '@element-plus/icons-vue'

const communityStore = useCommunityStore()

const minAreaValue = ref<number | null>(null)
const maxAreaValue = ref<number | null>(null)

onMounted(() => {
  communityStore.loadPlans()
})

function applyAreaFilter() {
  communityStore.setAreaRange(minAreaValue.value, maxAreaValue.value)
}

function resetFilters() {
  minAreaValue.value = null
  maxAreaValue.value = null
  communityStore.resetFilters()
}

function toggleFavorite(id: string) {
  communityStore.toggleFavorite(id)
}
</script>

<style scoped>
.community-view {
  padding: 24px;
  background: #f3f4f6;
  min-height: 100%;
}

.view-header {
  margin-bottom: 24px;
}

.page-title {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.page-desc {
  margin: 0;
  color: #6b7280;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  padding: 16px;
  background: white;
  border-radius: 8px;
  flex-wrap: wrap;
}

.area-filter {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-label {
  color: #374151;
  font-size: 14px;
}

.separator {
  color: #9ca3af;
}

.plan-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.community-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
}

.community-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.card-image {
  width: 100%;
  height: 180px;
  overflow: hidden;
  background: #f3f4f6;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-content {
  padding: 16px;
}

.plan-name {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.plan-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.author {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #6b7280;
}

.plan-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #f3f4f6;
}

.stat {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #6b7280;
}

.stat.likes {
  color: #ef4444;
}
</style>
