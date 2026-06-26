import apiClient from './config'
import type { ApiResponse } from '@/types/api'
import type { PageResponse } from '@/types/personnel'
import type {
  UserAccount,
  UserAccountSearchParams,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateUserRolesRequest,
} from '@/types/user-management'

export const userManagementApi = {
  async getUsers(params?: UserAccountSearchParams): Promise<PageResponse<UserAccount>> {
    const response = await apiClient.get<ApiResponse<PageResponse<UserAccount>>>('/users', {
      params,
    })
    return response.data.data
  },

  async getUserById(id: string): Promise<UserAccount> {
    const response = await apiClient.get<ApiResponse<UserAccount>>(`/users/${id}`)
    return response.data.data
  },

  async createUser(data: CreateUserRequest): Promise<UserAccount> {
    const response = await apiClient.post<ApiResponse<UserAccount>>('/users', data)
    return response.data.data
  },

  async updateUser(id: string, data: UpdateUserRequest): Promise<UserAccount> {
    const response = await apiClient.put<ApiResponse<UserAccount>>(`/users/${id}`, data)
    return response.data.data
  },

  async updateUserRoles(id: string, data: UpdateUserRolesRequest): Promise<UserAccount> {
    const response = await apiClient.put<ApiResponse<UserAccount>>(`/users/${id}/roles`, data)
    return response.data.data
  },

  async deactivateUser(id: string): Promise<void> {
    await apiClient.delete(`/users/${id}`)
  },
}

export default userManagementApi
