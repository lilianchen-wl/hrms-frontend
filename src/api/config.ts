import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiResponse } from '@/types/api'
import { useUserStore } from '@/stores/user'
import { camelToSnake, snakeToCamel, removeEmptyStrings } from '@/utils/caseConverter'

// Check if mock mode is enabled
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const userStore = useUserStore()
    const token = userStore.token

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Convert data to snake_case if it's a JSON request
    // 預設移除空字串避免後端反序列化錯誤（特別是列舉型態）
    // 但若呼叫端標記 _skipEmptyStrip=true（例如 diff-based 部分更新需把「清空」意圖傳至後端），
    // 則保留空字串讓後端 Mapper 正確設回空值。
    // FormData（檔案上傳）不做轉換
    if (config.data && !(config.data instanceof FormData)) {
      const skipEmptyStrip = (config as unknown as { _skipEmptyStrip?: boolean })._skipEmptyStrip === true
      config.data = camelToSnake(skipEmptyStrip ? config.data : removeEmptyStrings(config.data))
    }

    // Convert params to snake_case
    if (config.params) {
      config.params = camelToSnake(config.params)
    }

    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    // Skip conversion for blob (e.g. Excel export) - snakeToCamel would corrupt binary
    if (response.data && !(response.data instanceof Blob)) {
      response.data = snakeToCamel(response.data)
    }
    return response
  },
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // Handle 401 Unauthorized - Token expired (skip for login endpoint)
    const isLoginEndpoint = originalRequest.url?.includes('/auth/login')
    if (error.response?.status === 401 && !originalRequest._retry && !isLoginEndpoint) {
      originalRequest._retry = true

      const userStore = useUserStore()

      try {
        await userStore.refreshTokenAction()
        const newToken = userStore.token
        if (newToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
        }
        return apiClient(originalRequest)
      } catch (refreshError) {
        userStore.logout()
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }

    // Handle other errors
    const message = error.response?.data?.message || error.message || '請求失敗'
    console.error('API Error:', message)

    // Convert error response data to camelCase (skip Blob, e.g. export 4xx/5xx)
    if (error.response?.data && !(error.response.data instanceof Blob)) {
      error.response.data = snakeToCamel(error.response.data)
    }

    return Promise.reject(error)
  }
)

export { apiClient, USE_MOCK }
export default apiClient
