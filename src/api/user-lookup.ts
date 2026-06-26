import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'

export interface UserLookupItem {
  id: string
  username: string
  displayName: string
  organizationId: string
  organizationName: string
  roles: string[]
}

export interface UserLookupParams {
  role?: string
  organizationId?: string
  keyword?: string
  scope?: 'local' | 'coordinator'
}

// ===== Mock Data =====

const mockUsers: UserLookupItem[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    username: 'admin',
    displayName: '系統管理員',
    organizationId: '00000000-0000-0000-0000-000000000001',
    organizationName: '臺北市政府資訊局',
    roles: ['DB_MANAGER', 'ORG_MANAGER', 'HR_MANAGER'],
  },
  {
    id: 'mock-user-2',
    username: 'manager1',
    displayName: '王主管',
    organizationId: '00000000-0000-0000-0000-000000000001',
    organizationName: '臺北市政府資訊局',
    roles: ['ORG_MANAGER'],
  },
]

// ===== API =====

export const userLookupApi = {
  async lookup(params?: UserLookupParams): Promise<UserLookupItem[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      let result = [...mockUsers]
      if (params?.keyword) {
        const kw = params.keyword.toLowerCase()
        result = result.filter(
          (u) =>
            u.displayName.toLowerCase().includes(kw) ||
            u.username.toLowerCase().includes(kw),
        )
      }
      return result
    }
    const response = await apiClient.get<ApiResponse<UserLookupItem[]>>(
      '/users/lookup',
      { params },
    )
    return response.data.data
  },
}

export default userLookupApi
