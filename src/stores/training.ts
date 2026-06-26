import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  TrainingRecord,
  TrainingFile,
  TrainingSearchParams,
} from '@/types/training'
import trainingApi from '@/api/training'

export const useTrainingStore = defineStore('training', () => {
  // State
  const trainingList = ref<TrainingRecord[]>([])
  const currentRecord = ref<TrainingRecord | null>(null)
  const currentFiles = ref<TrainingFile[]>([])
  const totalElements = ref(0)
  const page = ref(0)
  const size = ref(20)
  const isLoading = ref(false)
  const isFileLoading = ref(false)
  const searchParams = ref<TrainingSearchParams>({})
  const availableYears = ref<number[]>([])

  // Getters
  const displayPage = computed(() => page.value + 1)
  const totalPages = computed(() => Math.ceil(totalElements.value / size.value))

  // Actions — CRUD

  async function fetchList(params?: TrainingSearchParams) {
    isLoading.value = true
    try {
      const mergedParams: TrainingSearchParams = {
        ...searchParams.value,
        ...params,
        page: params?.page ?? page.value,
        size: params?.size ?? size.value,
      }
      const response = await trainingApi.getList(mergedParams)
      trainingList.value = response.content
      totalElements.value = response.totalElements
      page.value = response.page
      size.value = response.size
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function fetchById(id: string) {
    isLoading.value = true
    try {
      const response = await trainingApi.getById(id)
      currentRecord.value = response
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function create(data: Parameters<typeof trainingApi.create>[0]) {
    isLoading.value = true
    try {
      const response = await trainingApi.create(data)
      await fetchList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function update(id: string, data: Parameters<typeof trainingApi.update>[1]) {
    isLoading.value = true
    try {
      const response = await trainingApi.update(id, data)
      if (currentRecord.value?.id === id) {
        currentRecord.value = response
      }
      await fetchList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function remove(id: string) {
    isLoading.value = true
    try {
      await trainingApi.delete(id)
      if (currentRecord.value?.id === id) {
        currentRecord.value = null
      }
      await fetchList()
    } finally {
      isLoading.value = false
    }
  }

  async function fetchYears() {
    try {
      availableYears.value = await trainingApi.getYears()
    } catch {
      // ignore
    }
  }

  // Actions — Files

  async function fetchFiles(recordId: string) {
    isFileLoading.value = true
    try {
      currentFiles.value = await trainingApi.listFiles(recordId)
    } finally {
      isFileLoading.value = false
    }
  }

  async function uploadFile(recordId: string, file: File) {
    isFileLoading.value = true
    try {
      const response = await trainingApi.uploadFile(recordId, file)
      await fetchFiles(recordId)
      return response
    } finally {
      isFileLoading.value = false
    }
  }

  async function deleteFile(recordId: string, fileId: string) {
    isFileLoading.value = true
    try {
      await trainingApi.deleteFile(recordId, fileId)
      await fetchFiles(recordId)
    } finally {
      isFileLoading.value = false
    }
  }

  // Pagination

  function setPage(newPage: number) {
    page.value = newPage - 1
  }

  function setPageSize(newSize: number) {
    size.value = newSize
    page.value = 0
  }

  function setSearchParams(params: TrainingSearchParams) {
    searchParams.value = params
  }

  function resetSearchParams() {
    searchParams.value = {}
    page.value = 0
  }

  return {
    trainingList,
    currentRecord,
    currentFiles,
    total: totalElements,
    page: displayPage,
    pageSize: size,
    isLoading,
    isFileLoading,
    searchParams,
    availableYears,
    totalPages,
    fetchList,
    fetchById,
    create,
    update,
    remove,
    fetchYears,
    fetchFiles,
    uploadFile,
    deleteFile,
    setPage,
    setPageSize,
    setSearchParams,
    resetSearchParams,
  }
})
