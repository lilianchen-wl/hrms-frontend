import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  Organization,
  OrganizationCreateRequest,
  OrganizationUpdateRequest,
  OrganizationSearchParams,
} from '@/types/organization'
import organizationApi from '@/api/organization'

export const useOrganizationStore = defineStore('organization', () => {
  // State
  const organizationList = ref<Organization[]>([])
  const allOrganizations = ref<Organization[]>([])
  const organizationTree = ref<Organization[]>([])
  const currentOrganization = ref<Organization | null>(null)
  const availableForCoordination = ref<Organization[]>([])
  const isLoading = ref(false)
  const totalElements = ref(0)
  const page = ref(0) // 後端 0-indexed
  const size = ref(10)
  const searchParams = ref<OrganizationSearchParams>({})

  // Getters (對外顯示用 1-indexed)
  const displayPage = computed(() => page.value + 1)
  const totalPages = computed(() => Math.ceil(totalElements.value / size.value))

  // Actions
  async function fetchOrganizationList(params?: OrganizationSearchParams) {
    isLoading.value = true
    try {
      const mergedParams: OrganizationSearchParams = {
        ...searchParams.value,
        ...params,
        page: params?.page ?? page.value,
        size: params?.size ?? size.value,
      }
      const response = await organizationApi.getList(mergedParams)
      organizationList.value = response.content
      totalElements.value = response.totalElements
      page.value = response.page
      size.value = response.size
      return response
    } finally {
      isLoading.value = false
    }
  }

  function setPage(newPage: number) {
    page.value = newPage - 1
  }

  function setPageSize(newSize: number) {
    size.value = newSize
    page.value = 0
  }

  function setSearchParams(params: OrganizationSearchParams) {
    searchParams.value = params
  }

  function resetSearchParams() {
    searchParams.value = {}
    page.value = 0
  }

  async function fetchAllOrganizations() {
    try {
      const response = await organizationApi.getOptions()
      allOrganizations.value = response as Organization[]
      return response
    } catch (e) {
      allOrganizations.value = []
      throw e
    }
  }

  async function fetchOrganizationTree() {
    isLoading.value = true
    try {
      const response = await organizationApi.getTree()
      organizationTree.value = response
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function fetchOrganizationById(id: string) {
    isLoading.value = true
    try {
      const response = await organizationApi.getById(id)
      currentOrganization.value = response
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function createOrganization(data: OrganizationCreateRequest) {
    isLoading.value = true
    try {
      const response = await organizationApi.create(data)
      await fetchOrganizationList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updateOrganization(data: OrganizationUpdateRequest) {
    isLoading.value = true
    try {
      const response = await organizationApi.update(data)
      if (currentOrganization.value?.id === data.id) {
        currentOrganization.value = response
      }
      await fetchOrganizationList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function deleteOrganization(id: string) {
    isLoading.value = true
    try {
      await organizationApi.delete(id)
      if (currentOrganization.value?.id === id) {
        currentOrganization.value = null
      }
      await fetchOrganizationList()
    } finally {
      isLoading.value = false
    }
  }

  async function searchOrganizations(keyword: string) {
    searchParams.value = { keyword }
    page.value = 0
    return fetchOrganizationList({ keyword, page: 0 })
  }

  /** 匯出機關 Excel，依 keyword 與篩選條件 */
  async function exportOrganizationExcel(params?: {
    keyword?: string
    parentId?: string
    status?: string
    fieldKeys?: string
  }) {
    const { blob, filename } = await organizationApi.exportExcel({
      fieldKeys: params?.fieldKeys,
      keyword: params?.keyword,
      parentId: params?.parentId,
      status: params?.status,
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  /** 匯出機關 CSV */
  async function exportOrganizationCsv(params?: {
    keyword?: string
    parentId?: string
    status?: string
    fieldKeys?: string
  }) {
    const { blob, filename } = await organizationApi.exportCsv({
      fieldKeys: params?.fieldKeys,
      keyword: params?.keyword,
      parentId: params?.parentId,
      status: params?.status,
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  async function fetchAvailableForCoordination(coordinatorId?: string) {
    const response = await organizationApi.getAvailableForCoordination(coordinatorId)
    availableForCoordination.value = response
    return response
  }

  /** 匯入機關 CSV，完成後刷新列表 */
  async function importOrganizationCsv(file: File) {
    const result = await organizationApi.importCsv(file)
    await fetchOrganizationList()
    return result
  }

  return {
    // State
    organizationList,
    allOrganizations,
    organizationTree,
    currentOrganization,
    availableForCoordination,
    isLoading,
    total: totalElements,
    page: displayPage,
    pageSize: size,

    // Getters
    totalPages,

    // Actions
    fetchOrganizationList,
    fetchAllOrganizations,
    fetchOrganizationTree,
    fetchOrganizationById,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    searchOrganizations,
    fetchAvailableForCoordination,
    exportOrganizationExcel,
    exportOrganizationCsv,
    importOrganizationCsv,
    setPage,
    setPageSize,
    setSearchParams,
    resetSearchParams,
  }
})
