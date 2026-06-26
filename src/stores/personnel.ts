import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  Personnel,
  PersonnelSearchParams,
} from '@/types/personnel'
import personnelApi from '@/api/personnel'

export const usePersonnelStore = defineStore('personnel', () => {
  // State
  const personnelList = ref<Personnel[]>([])
  const currentPersonnel = ref<Personnel | null>(null)
  const positions = ref<string[]>([])
  const totalElements = ref(0)
  const page = ref(0) // 後端 0-indexed
  const size = ref(10)
  const isLoading = ref(false)
  const searchParams = ref<PersonnelSearchParams>({})

  // Getters (對外顯示用 1-indexed)
  const displayPage = computed(() => page.value + 1)
  const totalPages = computed(() => Math.ceil(totalElements.value / size.value))
  const hasMore = computed(() => page.value + 1 < totalPages.value)

  // Actions
  async function fetchPersonnelList(params?: PersonnelSearchParams) {
    isLoading.value = true
    try {
      const mergedParams: PersonnelSearchParams = {
        ...searchParams.value,
        ...params,
        page: params?.page ?? page.value,
        size: params?.size ?? size.value,
      }

      const response = await personnelApi.getList(mergedParams)

      personnelList.value = response.content
      totalElements.value = response.totalElements
      page.value = response.page
      size.value = response.size

      return response
    } finally {
      isLoading.value = false
    }
  }

  async function fetchPersonnelById(id: string) {
    isLoading.value = true
    try {
      const response = await personnelApi.getById(id)
      currentPersonnel.value = response
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function createPersonnel(data: Parameters<typeof personnelApi.create>[0]) {
    isLoading.value = true
    try {
      const response = await personnelApi.create(data)
      await fetchPersonnelList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updatePersonnel(
    data: Parameters<typeof personnelApi.update>[0],
    options?: Parameters<typeof personnelApi.update>[1]
  ) {
    isLoading.value = true
    try {
      const response = await personnelApi.update(data, options)
      if (currentPersonnel.value?.id === data.id) {
        currentPersonnel.value = response
      }
      await fetchPersonnelList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function deletePersonnel(id: string) {
    isLoading.value = true
    try {
      await personnelApi.delete(id)
      if (currentPersonnel.value?.id === id) {
        currentPersonnel.value = null
      }
      await fetchPersonnelList()
    } finally {
      isLoading.value = false
    }
  }



  async function fetchPositions() {
    const response = await personnelApi.getPositions()
    positions.value = response
    return response
  }

  function setSearchParams(params: PersonnelSearchParams) {
    searchParams.value = params
  }

  function resetSearchParams() {
    searchParams.value = {}
    page.value = 0
  }

  // UI 傳入 1-indexed page，轉換為 0-indexed
  function setPage(newPage: number) {
    page.value = newPage - 1
  }

  function setPageSize(newSize: number) {
    size.value = newSize
    page.value = 0
  }

  /** 匯出人員 Excel，依 keyword 與 searchParams 篩選 */
  async function exportPersonnelExcel(params?: { keyword?: string; fieldKeys?: string }) {
    const { blob, filename } = await personnelApi.exportExcel({
      fieldKeys: params?.fieldKeys,
      keyword: params?.keyword ?? searchParams.value.keyword,
      organizationId: searchParams.value.organizationId,
      personnelType: searchParams.value.personnelType,
      ictPersonnelType: searchParams.value.ictPersonnelType,
      status: searchParams.value.status,
      approvalStatus: searchParams.value.approvalStatus,
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  /** 匯出人員 CSV */
  async function exportPersonnelCsv(params?: { keyword?: string; fieldKeys?: string }) {
    const { blob, filename } = await personnelApi.exportCsv({
      fieldKeys: params?.fieldKeys,
      keyword: params?.keyword ?? searchParams.value.keyword,
      organizationId: searchParams.value.organizationId,
      personnelType: searchParams.value.personnelType,
      ictPersonnelType: searchParams.value.ictPersonnelType,
      status: searchParams.value.status,
      approvalStatus: searchParams.value.approvalStatus,
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  /** 匯入人員 CSV，完成後刷新列表 */
  async function importPersonnelCsv(file: File) {
    const result = await personnelApi.importCsv(file)
    await fetchPersonnelList()
    return result
  }

  return {
    // State
    personnelList,
    currentPersonnel,

    positions,
    total: totalElements,
    page: displayPage,
    pageSize: size,
    isLoading,
    searchParams,

    // Getters
    totalPages,
    hasMore,

    // Actions
    fetchPersonnelList,
    fetchPersonnelById,
    createPersonnel,
    updatePersonnel,
    deletePersonnel,

    fetchPositions,
    setSearchParams,
    resetSearchParams,
    setPage,
    setPageSize,
    exportPersonnelExcel,
    exportPersonnelCsv,
    importPersonnelCsv,
  }
})
