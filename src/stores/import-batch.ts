import { defineStore } from 'pinia'
import { ref } from 'vue'
import importBatchApi from '@/api/import-batch'
import type {
  ImportBatch,
  ImportBatchChange,
  ImportTargetTable,
} from '@/types/import-batch'

export const useImportBatchStore = defineStore('import-batch', () => {
  const batches = ref<ImportBatch[]>([])
  const total = ref(0)
  const page = ref(1)
  const size = ref(20)
  const isListLoading = ref(false)

  const currentBatch = ref<ImportBatch | null>(null)
  const currentChanges = ref<ImportBatchChange[]>([])
  const currentChangesTotal = ref(0)
  const currentConflicts = ref<ImportBatchChange[]>([])
  const isDetailLoading = ref(false)

  async function fetchList(p = 1, s = 20) {
    isListLoading.value = true
    try {
      const result = await importBatchApi.list({ page: p - 1, size: s })
      batches.value = result.content
      total.value = result.totalElements
      page.value = p
      size.value = s
    } finally {
      isListLoading.value = false
    }
  }

  async function fetchDetail(id: string) {
    isDetailLoading.value = true
    try {
      const [batch, changesPage, conflicts] = await Promise.all([
        importBatchApi.get(id),
        importBatchApi.listChanges(id, { page: 0, size: 1000 }),
        importBatchApi.detectConflicts(id),
      ])
      currentBatch.value = batch
      currentChanges.value = changesPage.content
      currentChangesTotal.value = changesPage.totalElements
      currentConflicts.value = conflicts
    } finally {
      isDetailLoading.value = false
    }
  }

  async function upload(target: ImportTargetTable, file: File): Promise<ImportBatch> {
    if (target === 'PERSONNEL') {
      return importBatchApi.uploadPersonnelCsv(file)
    } else {
      return importBatchApi.uploadOrganizationCsv(file)
    }
  }

  async function approve(id: string, force = false) {
    const updated = await importBatchApi.approve(id, { force_approve: force })
    if (currentBatch.value && currentBatch.value.id === id) {
      currentBatch.value = updated
    }
    const idx = batches.value.findIndex((b) => b.id === id)
    if (idx >= 0) batches.value[idx] = updated
    return updated
  }

  async function reject(id: string, reason?: string) {
    const updated = await importBatchApi.reject(id, { reason })
    if (currentBatch.value && currentBatch.value.id === id) {
      currentBatch.value = updated
    }
    const idx = batches.value.findIndex((b) => b.id === id)
    if (idx >= 0) batches.value[idx] = updated
    return updated
  }

  return {
    batches,
    total,
    page,
    size,
    isListLoading,
    currentBatch,
    currentChanges,
    currentChangesTotal,
    currentConflicts,
    isDetailLoading,
    fetchList,
    fetchDetail,
    upload,
    approve,
    reject,
  }
})
