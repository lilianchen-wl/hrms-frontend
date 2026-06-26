import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  Certificate,
  CertificateFile,
  CertificateSearchParams,
} from '@/types/certificate'
import certificateApi from '@/api/certificate'

export const useCertificateStore = defineStore('certificate', () => {
  // State
  const certificateList = ref<Certificate[]>([])
  const currentCertificate = ref<Certificate | null>(null)
  const currentFiles = ref<CertificateFile[]>([])
  const totalElements = ref(0)
  const page = ref(0) // 後端 0-indexed
  const size = ref(20)
  const isLoading = ref(false)
  const isFileLoading = ref(false)
  const searchParams = ref<CertificateSearchParams>({})

  // Getters (對外顯示用 1-indexed)
  const displayPage = computed(() => page.value + 1)
  const totalPages = computed(() => Math.ceil(totalElements.value / size.value))

  // Actions — CRUD

  async function fetchCertificateList(params?: CertificateSearchParams) {
    isLoading.value = true
    try {
      const mergedParams: CertificateSearchParams = {
        ...searchParams.value,
        ...params,
        page: params?.page ?? page.value,
        size: params?.size ?? size.value,
      }
      const response = await certificateApi.getList(mergedParams)
      certificateList.value = response.content
      totalElements.value = response.totalElements
      page.value = response.page
      size.value = response.size
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function fetchCertificateById(id: string) {
    isLoading.value = true
    try {
      const response = await certificateApi.getById(id)
      currentCertificate.value = response
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function createCertificate(data: Parameters<typeof certificateApi.create>[0]) {
    isLoading.value = true
    try {
      const response = await certificateApi.create(data)
      await fetchCertificateList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updateCertificate(
    id: string,
    data: Parameters<typeof certificateApi.update>[1],
  ) {
    isLoading.value = true
    try {
      const response = await certificateApi.update(id, data)
      if (currentCertificate.value?.id === id) {
        currentCertificate.value = response
      }
      await fetchCertificateList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function deleteCertificate(id: string) {
    isLoading.value = true
    try {
      await certificateApi.delete(id)
      if (currentCertificate.value?.id === id) {
        currentCertificate.value = null
      }
      await fetchCertificateList()
    } finally {
      isLoading.value = false
    }
  }

  async function submitCertificate(id: string) {
    isLoading.value = true
    try {
      const response = await certificateApi.submit(id)
      if (currentCertificate.value?.id === id) {
        currentCertificate.value = response
      }
      await fetchCertificateList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  // Actions — 檔案管理

  async function fetchFiles(certificateId: string) {
    isFileLoading.value = true
    try {
      currentFiles.value = await certificateApi.listFiles(certificateId)
    } finally {
      isFileLoading.value = false
    }
  }

  async function uploadFile(certificateId: string, file: File) {
    isFileLoading.value = true
    try {
      const response = await certificateApi.uploadFile(certificateId, file)
      await fetchFiles(certificateId)
      return response
    } finally {
      isFileLoading.value = false
    }
  }

  async function deleteFile(certificateId: string, fileId: string) {
    isFileLoading.value = true
    try {
      await certificateApi.deleteFile(certificateId, fileId)
      await fetchFiles(certificateId)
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

  function setSearchParams(params: CertificateSearchParams) {
    searchParams.value = params
  }

  function resetSearchParams() {
    searchParams.value = {}
    page.value = 0
  }

  return {
    // State
    certificateList,
    currentCertificate,
    currentFiles,
    total: totalElements,
    page: displayPage,
    pageSize: size,
    isLoading,
    isFileLoading,
    searchParams,

    // Getters
    totalPages,

    // Actions — CRUD
    fetchCertificateList,
    fetchCertificateById,
    createCertificate,
    updateCertificate,
    deleteCertificate,
    submitCertificate,

    // Actions — 檔案
    fetchFiles,
    uploadFile,
    deleteFile,

    // Pagination
    setPage,
    setPageSize,
    setSearchParams,
    resetSearchParams,
  }
})
