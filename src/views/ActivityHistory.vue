<script setup lang="ts">
  import { h, onMounted, reactive, ref } from 'vue'
  import { NCard, NDataTable, NTag } from 'naive-ui'
  import type { DataTableColumns } from 'naive-ui'
  import reportsApi, {
    type ReportReviewLog,
    type ReportReviewType,
  } from '@/api/reports'
  import { useNotification } from '@/composables/useNotification'

  const notification = useNotification()

  const logs = ref<ReportReviewLog[]>([])
  const loading = ref(false)

  const pagination = reactive({
    page: 1,
    pageSize: 20,
    itemCount: 0,
    showSizePicker: true,
    pageSizes: [10, 20, 50],
    onChange: (p: number) => {
      pagination.page = p
      loadHistory()
    },
    onUpdatePageSize: (size: number) => {
      pagination.pageSize = size
      pagination.page = 1
      loadHistory()
    },
  })

  const typeTagMap: Record<ReportReviewType, { label: string; type: 'success' | 'info' | 'warning' }> = {
    MANUAL: { label: '手動完成更新', type: 'success' },
    DATA_CREATE: { label: '資料新增', type: 'info' },
    DATA_UPDATE: { label: '資料編輯', type: 'warning' },
  }

  // 受監控 entity（與後端 ReportReviewEntityListener 監聽列表一致）類別名 → 中文
  const sourceEntityLabelMap: Record<string, string> = {
    Personnel: '人員',
    Organization: '機關',
    Certificate: '證照',
    TrainingRecord: '訓練紀錄',
  }

  const columns: DataTableColumns<ReportReviewLog> = [
    {
      title: '時間',
      key: 'reviewedAt',
      width: 180,
      render: (row) => formatDateTime(row.reviewedAt),
    },
    {
      title: '類型',
      key: 'reviewType',
      width: 140,
      render: (row) => {
        const cfg = typeTagMap[row.reviewType] ?? { label: row.reviewType, type: 'info' as const }
        return h(NTag, { type: cfg.type, size: 'small', bordered: false }, () => cfg.label)
      },
    },
    {
      title: '來源資料',
      key: 'sourceEntity',
      width: 160,
      render: (row) => {
        if (!row.sourceEntity) return '—'
        return sourceEntityLabelMap[row.sourceEntity] ?? row.sourceEntity
      },
    },
    {
      title: '備註',
      key: 'note',
      ellipsis: { tooltip: true },
      render: (row) => row.note ?? '—',
    },
  ]

  function formatDateTime(value: string | null): string {
    if (!value) return '—'
    // 後端（Cloud Run JVM TZ=UTC）的 LocalDateTime 序列化為 UTC 牆鐘但無 TZ 尾綴；
    // 補上 'Z' 視為 UTC 後再以 timeZone: 'Asia/Taipei' 格式化，確保任何瀏覽器 TZ 下都顯示 +08。
    const iso = /[Z+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  async function loadHistory() {
    loading.value = true
    try {
      const page = await reportsApi.getReviewHistory({
        page: pagination.page - 1,
        size: pagination.pageSize,
      })
      logs.value = page.content ?? []
      pagination.itemCount = page.totalElements ?? 0
    } catch (error) {
      console.error('Failed to load history:', error)
      notification.error('載入歷次紀錄失敗')
    } finally {
      loading.value = false
    }
  }

  onMounted(loadHistory)
</script>

<template>
  <div class="activity-history-page">
    <NCard title="我的活動紀錄" class="mb-4" />

    <NCard>
      <NDataTable
        :columns="columns"
        :data="logs"
        :pagination="pagination"
        :loading="loading"
        :bordered="false"
        :single-line="false"
        remote
        size="small"
      />
    </NCard>
  </div>
</template>

<style scoped>
  .activity-history-page {
    padding: 0;
  }
</style>
