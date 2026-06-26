<script setup lang="ts">
  import { computed, h, onMounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { storeToRefs } from 'pinia'
  import {
    NCard,
    NDataTable,
    NButton,
    NTag,
    NSpace,
    NPagination,
    NUpload,
    NUploadDragger,
    NSelect,
    NIcon,
    NText,
    useMessage,
    type DataTableColumns,
    type UploadFileInfo,
    type UploadCustomRequestOptions,
  } from 'naive-ui'
  import { CloudUploadOutline } from '@vicons/ionicons5'
  import { useImportBatchStore } from '@/stores/import-batch'
  import type { ImportBatch, ImportBatchStatus, ImportTargetTable } from '@/types/import-batch'

  const store = useImportBatchStore()
  const router = useRouter()
  const message = useMessage()
  const { batches, total, isListLoading } = storeToRefs(store)

  const page = ref(1)
  const pageSize = ref(20)
  const target = ref<ImportTargetTable>('PERSONNEL')
  const uploading = ref(false)
  const fileList = ref<UploadFileInfo[]>([])

  const targetOptions = [
    { label: '人員 (personnel)', value: 'PERSONNEL' },
    { label: '機關 (organizations)', value: 'ORGANIZATION' },
  ]

  onMounted(() => {
    store.fetchList(page.value, pageSize.value)
  })

  watch(page, () => store.fetchList(page.value, pageSize.value))

  const statusTagType: Record<ImportBatchStatus, 'default' | 'info' | 'success' | 'error' | 'warning'> = {
    DRAFT: 'default',
    PENDING_APPROVAL: 'warning',
    APPROVED: 'info',
    REJECTED: 'error',
    APPLIED: 'success',
    FAILED: 'error',
  }

  function statusLabel(s: ImportBatchStatus) {
    return {
      DRAFT: '草稿',
      PENDING_APPROVAL: '審核中',
      APPROVED: '已通過',
      REJECTED: '已退回',
      APPLIED: '已套用',
      FAILED: '解析失敗',
    }[s]
  }

  function targetLabel(t: ImportTargetTable) {
    return t === 'PERSONNEL' ? '人員' : '機關'
  }

  function formatDate(s: string | null) {
    return s ? new Date(s).toLocaleString('zh-TW', { hour12: false }) : '-'
  }

  const columns = computed<DataTableColumns<ImportBatch>>(() => [
    {
      title: 'ID',
      key: 'id',
      width: 100,
      render: (r) =>
        h('span', { class: 'font-mono text-xs' }, r.id.substring(0, 8)),
    },
    { title: '對象', key: 'target_table', width: 80, render: (r) => targetLabel(r.target_table) },
    { title: '檔名', key: 'file_name', width: 240, ellipsis: { tooltip: true } },
    { title: '行數', key: 'row_count', width: 80 },
    { title: '變動', key: 'change_count', width: 80 },
    {
      title: '狀態',
      key: 'status',
      width: 100,
      render: (r) =>
        h(NTag, { type: statusTagType[r.status], size: 'small' }, { default: () => statusLabel(r.status) }),
    },
    { title: '建立時間', key: 'created_at', width: 170, render: (r) => formatDate(r.created_at) },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      fixed: 'right',
      render: (r) =>
        h(
          NButton,
          {
            size: 'small',
            type: 'primary',
            quaternary: true,
            onClick: () => router.push({ name: 'ImportBatchReview', params: { id: r.id } }),
          },
          { default: () => '檢視' },
        ),
    },
  ])

  /** 自訂上傳：用 store 處理 */
  async function customRequest({
    file,
    onFinish,
    onError,
  }: UploadCustomRequestOptions) {
    if (!file.file) {
      onError()
      return
    }
    // 前端先擋 .xlsx
    const lower = file.name.toLowerCase()
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      message.error('僅支援 CSV (UTF-8 with BOM)，不支援 .xlsx')
      onError()
      return
    }
    uploading.value = true
    try {
      const batch = await store.upload(target.value, file.file)
      message.success(`匯入批次已建立，共 ${batch.change_count} 筆變動`)
      onFinish()
      fileList.value = []
      await store.fetchList(page.value, pageSize.value)
      router.push({ name: 'ImportBatchReview', params: { id: batch.id } })
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || '上傳失敗'
      message.error(msg)
      onError()
    } finally {
      uploading.value = false
    }
  }
</script>

<template>
  <div class="space-y-4">
    <NCard title="上傳 CSV (P3-11)">
      <div class="mb-3 flex items-center gap-3">
        <span>匯入對象：</span>
        <NSelect
          v-model:value="target"
          :options="targetOptions"
          style="width: 220px"
        />
      </div>
      <NUpload
        v-model:file-list="fileList"
        :custom-request="customRequest"
        :max="1"
        accept=".csv,text/csv"
        :show-file-list="false"
      >
        <NUploadDragger>
          <div style="margin-bottom: 12px">
            <NIcon size="48" :depth="3">
              <CloudUploadOutline />
            </NIcon>
          </div>
          <NText style="font-size: 16px">點擊或拖曳 CSV 檔案到此區塊</NText>
          <div class="text-xs text-gray-400 mt-2">
            僅支援 CSV (UTF-8 with BOM)；單批次上限 5000 列
          </div>
        </NUploadDragger>
      </NUpload>
    </NCard>

    <NCard title="匯入批次列表">
      <NDataTable
        :columns="columns"
        :data="batches"
        :loading="isListLoading"
        :scroll-x="1100"
        :max-height="500"
        :row-key="(r: any) => r.id"
      />
      <div class="mt-4 flex justify-end">
        <NPagination v-model:page="page" :page-size="pageSize" :item-count="total" />
      </div>
    </NCard>
  </div>
</template>
