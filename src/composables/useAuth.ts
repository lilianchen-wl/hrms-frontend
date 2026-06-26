import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import type { LoginRequest } from '@/types/user'

export function useAuth() {
  const router = useRouter()
  const userStore = useUserStore()

  const isLoggedIn = computed(() => userStore.isLoggedIn)
  const user = computed(() => userStore.user)
  const isAdmin = computed(() => userStore.isAdmin)
  const isManager = computed(() => userStore.isManager)
  const backendRole = computed(() => userStore.backendRole)
  const backendRoles = computed(() => userStore.backendRoles)
  const isLoading = computed(() => userStore.isLoading)

  async function login(credentials: LoginRequest) {
    const result = await userStore.login(credentials)
    router.push({ name: 'Dashboard' })
    return result
  }

  async function logout() {
    await userStore.logout()
    router.push({ name: 'Login' })
  }

  function hasPermission(permission: string): boolean {
    return userStore.hasPermission(permission)
  }

  function requireAuth() {
    if (!isLoggedIn.value) {
      router.push({ name: 'Login' })
      return false
    }
    return true
  }

  function requireRole(role: string): boolean {
    if (!isLoggedIn.value) {
      router.push({ name: 'Login' })
      return false
    }

    const userRole = userStore.userRole
    if (role === 'ADMIN' && userRole !== 'ADMIN') {
      router.push({ name: 'Dashboard' })
      return false
    }
    if (role === 'MANAGER' && userRole !== 'ADMIN' && userRole !== 'MANAGER') {
      router.push({ name: 'Dashboard' })
      return false
    }

    return true
  }

  return {
    isLoggedIn,
    user,
    isAdmin,
    isManager,
    backendRole,
    backendRoles,
    isLoading,
    login,
    logout,
    hasPermission,
    requireAuth,
    requireRole,
  }
}
