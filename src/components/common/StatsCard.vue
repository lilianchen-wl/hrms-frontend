<script setup lang="ts">
  import { computed, type Component } from 'vue'
  import { NCard, NStatistic, NIcon, NProgress } from 'naive-ui'
  import {
    TrendingUpOutline,
    TrendingDownOutline,
  } from '@vicons/ionicons5'

  interface Props {
    title: string
    value: number | string
    suffix?: string
    prefix?: string
    trend?: number
    trendLabel?: string
    progress?: number
    progressStatus?: 'success' | 'info' | 'warning' | 'error'
    icon?: Component
    iconColor?: string
    loading?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    loading: false,
    iconColor: '#18A0A0',
    progressStatus: 'info',
  })

  const trendIcon = computed(() => {
    if (!props.trend) return undefined
    return props.trend > 0 ? TrendingUpOutline : TrendingDownOutline
  })

  const trendColor = computed(() => {
    if (!props.trend) return 'inherit'
    return props.trend > 0 ? '#52C41A' : '#FF4D4F'
  })
</script>

<template>
  <NCard class="stats-card" :bordered="true" hoverable>
    <div class="flex items-start justify-between">
      <div class="flex-1">
        <div class="text-gray-500 text-sm mb-2">{{ title }}</div>
        <NStatistic :value="value" class="stats-value">
          <template v-if="prefix" #prefix>{{ prefix }}</template>
          <template v-if="suffix" #suffix>{{ suffix }}</template>
        </NStatistic>

        <!-- Trend -->
        <div v-if="trend !== undefined" class="flex items-center gap-1 mt-2">
          <NIcon v-if="trendIcon" :component="trendIcon" :color="trendColor" size="16" />
          <span :style="{ color: trendColor }" class="text-sm">
            {{ Math.abs(trend) }}%
          </span>
          <span v-if="trendLabel" class="text-gray-400 text-xs ml-1">
            {{ trendLabel }}
          </span>
        </div>

        <!-- Progress -->
        <NProgress
          v-if="progress !== undefined"
          type="line"
          :percentage="progress"
          :status="progressStatus"
          :show-indicator="false"
          class="mt-2"
        />
      </div>

      <!-- Icon -->
      <div
        v-if="icon"
        class="w-12 h-12 rounded-full flex items-center justify-center"
        :style="{ backgroundColor: `${iconColor}20` }"
      >
        <NIcon :component="icon" :color="iconColor" size="24" />
      </div>
    </div>
  </NCard>
</template>

<style scoped>
  .stats-card {
    min-height: 120px;
  }

  .stats-value :deep(.n-statistic-value__content) {
    font-size: 28px;
    font-weight: 600;
    color: #333;
  }
</style>
