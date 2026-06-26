import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type {
  NotificationCampaign,
  CreateNotificationCampaignRequest,
  UpdateNotificationCampaignRequest,
  MyNotification,
  UnreadCountResponse,
  GroupedPendingCaseResponse,
} from '@/types/notification'

interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export const notificationApi = {
  // ===== Campaign 管理 (DB_MANAGER) =====

  async createCampaign(data: CreateNotificationCampaignRequest): Promise<NotificationCampaign> {
    if (USE_MOCK) throw new Error('Mock 模式不支援通知建立')
    const response = await apiClient.post<ApiResponse<NotificationCampaign>>(
      '/notifications/campaigns',
      data,
    )
    return response.data.data
  },

  async listCampaigns(params: { page?: number; size?: number } = {}): Promise<PageResponse<NotificationCampaign>> {
    if (USE_MOCK) {
      return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 }
    }
    const response = await apiClient.get<ApiResponse<PageResponse<NotificationCampaign>>>(
      '/notifications/campaigns',
      { params },
    )
    return response.data.data
  },

  async getCampaign(id: string): Promise<NotificationCampaign> {
    const response = await apiClient.get<ApiResponse<NotificationCampaign>>(
      `/notifications/campaigns/${id}`,
    )
    return response.data.data
  },

  async updateCampaign(id: string, data: UpdateNotificationCampaignRequest): Promise<NotificationCampaign> {
    const response = await apiClient.put<ApiResponse<NotificationCampaign>>(
      `/notifications/campaigns/${id}`,
      data,
    )
    return response.data.data
  },

  async cancelCampaign(id: string): Promise<void> {
    await apiClient.post(`/notifications/campaigns/${id}/cancel`)
  },

  async resendCampaign(id: string): Promise<NotificationCampaign> {
    const response = await apiClient.post<ApiResponse<NotificationCampaign>>(
      `/notifications/campaigns/${id}/resend`,
    )
    return response.data.data
  },

  // ===== 我的通知 (任意 user) =====

  async listMyNotifications(params: { page?: number; size?: number } = {}): Promise<PageResponse<MyNotification>> {
    if (USE_MOCK) {
      return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 }
    }
    const response = await apiClient.get<ApiResponse<PageResponse<MyNotification>>>(
      '/notifications/me',
      { params },
    )
    return response.data.data
  },

  async getUnreadCount(): Promise<number> {
    if (USE_MOCK) return 0
    try {
      const response = await apiClient.get<ApiResponse<UnreadCountResponse>>(
        '/notifications/me/unread-count',
      )
      return response.data.data.count
    } catch {
      // 後端未上線時優雅降級為 0
      return 0
    }
  },

  async markViewed(id: string): Promise<void> {
    await apiClient.post(`/notifications/${id}/mark-viewed`)
  },

  // ===== 未完成案件檢測 (DB_MANAGER) =====

  async listPendingCases(): Promise<GroupedPendingCaseResponse> {
    if (USE_MOCK) {
      return { personnel: [], certificate: [], training_record: [], permission: [], total_count: 0 }
    }
    const response = await apiClient.get<ApiResponse<GroupedPendingCaseResponse>>(
      '/pending-cases',
    )
    return response.data.data
  },

  async remindPendingCase(flowId: string): Promise<NotificationCampaign> {
    const response = await apiClient.post<ApiResponse<NotificationCampaign>>(
      `/pending-cases/${flowId}/remind`,
    )
    return response.data.data
  },
}

export default notificationApi
