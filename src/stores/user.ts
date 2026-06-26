import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, LoginRequest, UserRole, BackendRole } from '@/types/user'
import authApi from '@/api/auth'

// 後端角色 → 前端存取層級對應
const ADMIN_ROLES: BackendRole[] = ['DB_MANAGER', 'ORG_MANAGER']
const MANAGER_ROLES: BackendRole[] = ['HR_MANAGER']

export const useUserStore = defineStore('user', () => {
  // State
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('accessToken'))
  const refreshToken = ref<string | null>(localStorage.getItem('refreshToken'))
  const isLoading = ref(false)

  // Getters
  const isLoggedIn = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => {
    if (!user.value) return false
    return (user.value.roles ?? []).some(r => ADMIN_ROLES.includes(r))
  })
  const isManager = computed(() => {
    if (!user.value) return false
    return isAdmin.value || (user.value.roles ?? []).some(r => MANAGER_ROLES.includes(r))
  })
  // 映射為前端角色，供路由守衛使用
  const userRole = computed<UserRole | null>(() => {
    if (!user.value) return null
    if (isAdmin.value) return 'ADMIN'
    if (isManager.value) return 'MANAGER'
    return 'USER'
  })

  /**
   * 後端細粒度角色(供儀表板等需要區分 HR_MANAGER vs HR_VIEWER、ORG_MANAGER vs DB_MANAGER 的 UI 使用)。
   * 優先序與後端 CustomUserDetails.getCurrentRole() 一致:
   *   DB_MANAGER > HR_MANAGER > ORG_MANAGER > HR_VIEWER > GENERAL_USER
   * 若使用者未登入或 roles 為空,回傳 'GENERAL_USER'。
   *
   * ⚠️ 注意:`backendRole` 僅取「一個主要角色」,用於需要單一值的 UI 決策
   * (例如「機關分布」vs「職稱分布」標題切換)。
   * 儀表板面板的 show/hide 請用 `backendRoles`(多角色陣列)做 union 判斷,
   * 避免多重角色使用者因優先序被收斂到單一角色而失去其他角色可見的面板。
   */
  const BACKEND_ROLE_PRIORITY: BackendRole[] = ['DB_MANAGER', 'HR_MANAGER', 'ORG_MANAGER', 'HR_VIEWER', 'GENERAL_USER']
  const backendRole = computed<BackendRole>(() => {
    const roles = user.value?.roles ?? []
    for (const role of BACKEND_ROLE_PRIORITY) {
      if (roles.includes(role)) return role
    }
    return 'GENERAL_USER'
  })

  /**
   * 使用者所有後端角色(union 判斷用)。例:`[HR_MANAGER, DB_MANAGER]`。
   * 儀表板面板可見性應以此為基礎,任一角色允許即顯示,避免多重角色被 `backendRole` 收斂後遺失面板。
   */
  const backendRoles = computed<BackendRole[]>(() => user.value?.roles ?? [])
  const userName = computed(() => user.value?.name || user.value?.username || '')
  const userOrganization = computed(() => user.value?.organizationName || '')

  // Actions
  async function login(credentials: LoginRequest) {
    isLoading.value = true
    try {
      const response = await authApi.login(credentials)

      token.value = response.accessToken
      refreshToken.value = response.refreshToken
      user.value = response.user

      localStorage.setItem('accessToken', response.accessToken)
      localStorage.setItem('refreshToken', response.refreshToken)
      localStorage.setItem('user', JSON.stringify(response.user))

      return response
    } finally {
      isLoading.value = false
    }
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch (error) {
      console.warn('Logout API failed:', error)
    } finally {
      clearUserData()
    }
  }

  function clearUserData() {
    token.value = null
    refreshToken.value = null
    user.value = null
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
  }

  /**
   * TaipeiON SSO 登入。
   *
   * TODO Phase 2: 補上「未綁定 → 帳密綁定」流程
   *   - 後端目前在 USER_NOT_BOUND 時直接回 401
   *   - Phase 2 後端會改回「待綁定」response，前端需新增 bindTaipeionAndLogin action
   */
  async function loginWithTaipeionSso(jwt: string) {
    isLoading.value = true
    try {
      const response = await authApi.loginWithTaipeionSso(jwt)

      token.value = response.accessToken
      refreshToken.value = response.refreshToken
      user.value = response.user

      localStorage.setItem('accessToken', response.accessToken)
      localStorage.setItem('refreshToken', response.refreshToken)
      localStorage.setItem('user', JSON.stringify(response.user))

      return response
    } finally {
      isLoading.value = false
    }
  }

  async function refreshTokenAction() {
    if (!refreshToken.value) {
      throw new Error('No refresh token available')
    }

    const response = await authApi.refreshToken(refreshToken.value)

    token.value = response.accessToken
    refreshToken.value = response.refreshToken
    user.value = response.user

    localStorage.setItem('accessToken', response.accessToken)
    localStorage.setItem('refreshToken', response.refreshToken)
    localStorage.setItem('user', JSON.stringify(response.user))

    return response
  }

  function initUserFromStorage() {
    const storedUser = localStorage.getItem('user')
    if (storedUser && token.value) {
      try {
        user.value = JSON.parse(storedUser)
      } catch (error) {
        console.warn('Failed to parse stored user:', error)
        clearUserData()
      }
    }
  }

  function hasPermission(permission: string): boolean {
    if (!user.value) return false
    if (isAdmin.value) return true
    if (permission.startsWith('personnel:') && isManager.value) return true
    return false
  }

  return {
    // State
    user,
    token,
    refreshToken,
    isLoading,

    // Getters
    isLoggedIn,
    userRole,
    backendRole,
    backendRoles,
    isAdmin,
    isManager,
    userName,
    userOrganization,

    // Actions
    login,
    loginWithTaipeionSso,
    logout,
    clearUserData,
    refreshTokenAction,
    initUserFromStorage,
    hasPermission,
  }
})
