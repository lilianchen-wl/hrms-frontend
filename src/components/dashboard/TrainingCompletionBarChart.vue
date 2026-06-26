<script setup lang="ts">
  import { ref, onMounted, computed } from 'vue'
  import { Bar } from 'vue-chartjs'
  import { NEmpty, NSpin } from 'naive-ui'
  import dashboardApi from '@/api/dashboard'
  import type { TrainingCompletionByOrganization } from '@/mock/dashboard'

  const props = withDefaults(
    defineProps<{
      year?: number
      sort?: 'ASC' | 'DESC'
      limit?: number
    }>(),
    {
      sort: 'ASC',
      limit: 10,
    }
  )

  const isLoading = ref(true)
  const rows = ref<TrainingCompletionByOrganization[]>([])

  const chartData = computed(() => ({
    labels: rows.value.map((r) => r.organizationName),
    datasets: [
      {
        label: '訓練完成率 (%)',
        data: rows.value.map((r) => r.completionRate),
        backgroundColor: rows.value.map((r) => rateColor(r.completionRate)),
      },
    ],
  }))

  const chartOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        min: 0,
        max: 100,
        ticks: { callback: (v: number | string) => `${v}%` },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { raw: unknown }) => `${ctx.raw}%`,
        },
      },
    },
  }

  function rateColor(rate: number): string {
    if (rate < 40) return '#FF4D4F'
    if (rate < 70) return '#FAAD14'
    return '#52C41A'
  }

  onMounted(async () => {
    try {
      rows.value = await dashboardApi.getTrainingCompletionByOrganization({
        year: props.year,
        sort: props.sort,
        limit: props.limit,
      })
    } catch (error) {
      console.error('Failed to load training completion by organization:', error)
    } finally {
      isLoading.value = false
    }
  })
</script>

<template>
  <NSpin :show="isLoading">
    <div style="height: 360px">
      <Bar v-if="rows.length > 0" :data="chartData" :options="chartOptions" />
      <NEmpty v-else description="暫無資料" />
    </div>
  </NSpin>
</template>
