import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type { LoginRequest, LoginResponse, UserProfile } from '@/types/user'
import { mockLogin, mockRefreshToken } from '@/mock/auth'

export const authApi = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    if (USE_MOCK) {
      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 500))
      const result = mockLogin(data.username, data.password)
      if (result) {
        return result
      }
      throw new Error('帳號或密碼錯誤')
    }

    const response = await apiClient.post<ApiResponse<LoginResponse>>('/auth/login', data)
    return response.data.data
  },

  async logout(): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return
    }

    await apiClient.post('/auth/logout')
  },

  async refreshToken(refreshToken: string): Promise<LoginResponse> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const result = mockRefreshToken(refreshToken)
      if (result) {
        return result
      }
      throw new Error('Token 刷新失敗')
    }

    const response = await apiClient.post<ApiResponse<LoginResponse>>('/auth/refresh', {
      refreshToken,
    })
    return response.data.data
  },

  async getCurrentUser(): Promise<UserProfile> {
    if (USE_MOCK) {
      throw new Error('請重新登入')
    }

    const response = await apiClient.get<ApiResponse<UserProfile>>('/auth/me')
    return response.data.data
  },

  /**
   * TaipeiON SSO 登入。
   * 後端會先驗證 TSMPC，再以 personnel.taipeion_login_id 找 ACTIVE User。
   * 失敗（含未綁定）皆 throw，由呼叫端統一處理。
   */
  async loginWithTaipeionSso(jwt: string): Promise<LoginResponse> {
    if (USE_MOCK) {
      throw new Error('Mock 模式不支援 TaipeiON SSO 登入')
    }

    const response = await apiClient.post<ApiResponse<LoginResponse>>(
      '/auth/sso/taipeion',
      { jwt },
    )
    return response.data.data
  },
}

export default authApi
