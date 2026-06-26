import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserAccount, UserAccountSearchParams } from '@/types/user-management'
import userManagementApi from '@/api/user-management'

export const useUserManagementStore = defineStore('userManagement', () => {
  // State
  const userList = ref<UserAccount[]>([])
  const totalElements = ref(0)
  const page = ref(0) // 後端 0-indexed
  const size = ref(20)
  const isLoading = ref(false)
  const searchParams = ref<UserAccountSearchParams>({})

  // Getters (對外顯示用 1-indexed)
  const displayPage = computed(() => page.value + 1)
  const totalPages = computed(() => Math.ceil(totalElements.value / size.value))

  // Actions
  async function fetchUserList(params?: UserAccountSearchParams) {
    isLoading.value = true
    try {
      const mergedParams: UserAccountSearchParams = {
        ...searchParams.value,
        ...params,
        page: params?.page ?? page.value,
        size: params?.size ?? size.value,
      }

      const response = await userManagementApi.getUsers(mergedParams)

      userList.value = response.content
      totalElements.value = response.totalElements
      page.value = response.page
      size.value = response.size

      return response
    } finally {
      isLoading.value = false
    }
  }

  async function createUser(data: Parameters<typeof userManagementApi.createUser>[0]) {
    isLoading.value = true
    try {
      const response = await userManagementApi.createUser(data)
      await fetchUserList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updateUser(id: string, data: Parameters<typeof userManagementApi.updateUser>[1]) {
    isLoading.value = true
    try {
      const response = await userManagementApi.updateUser(id, data)
      await fetchUserList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updateUserRoles(id: string, roleCodes: string[]) {
    isLoading.value = true
    try {
      const response = await userManagementApi.updateUserRoles(id, { roleCodes })
      await fetchUserList()
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function deactivateUser(id: string) {
    isLoading.value = true
    try {
      await userManagementApi.deactivateUser(id)
      await fetchUserList()
    } finally {
      isLoading.value = false
    }
  }

  function setSearchParams(params: UserAccountSearchParams) {
    searchParams.value = params
  }

  function resetSearchParams() {
    searchParams.value = {}
    page.value = 0
  }

  function setPage(newPage: number) {
    page.value = newPage - 1
  }

  function setPageSize(newSize: number) {
    size.value = newSize
    page.value = 0
  }

  return {
    // State
    userList,
    total: totalElements,
    page: displayPage,
    pageSize: size,
    isLoading,
    searchParams,

    // Getters
    totalPages,

    // Actions
    fetchUserList,
    createUser,
    updateUser,
    updateUserRoles,
    deactivateUser,
    setSearchParams,
    resetSearchParams,
    setPage,
    setPageSize,
  }
})
