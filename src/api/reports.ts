import apiClient from './config'
import type { ApiResponse } from '@/types/api'

export type ReportReviewType = 'MANUAL' | 'DATA_CREATE' | 'DATA_UPDATE'

export interface ReportReviewStatus {
  lastActiveAt: string | null
  daysSinceLastActive: number | null
  thresholdDays: number
  overdue: boolean
}

export interface ReportReviewLog {
  id: string
  reviewedAt: string
  reviewedByUserId: string | null
  reviewedByUsername: string | null
  reviewType: ReportReviewType
  reviewTypeDescription: string | null
  sourceEntity: string | null
  sourceEntityId: string | null
  note: string | null
}

export interface ReportReviewPage {
  content: ReportReviewLog[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface MarkReviewedRequest {
  note?: string
}

export const reportsApi = {
  async getReviewStatus(): Promise<ReportReviewStatus> {
    const response = await apiClient.get<ApiResponse<ReportReviewStatus>>('/reports/review/status')
    return response.data.data
  },

  async markReviewed(payload?: MarkReviewedRequest): Promise<ReportReviewLog> {
    const response = await apiClient.post<ApiResponse<ReportReviewLog>>(
      '/reports/review',
      payload ?? {}
    )
    return response.data.data
  },

  async getReviewHistory(params: { page?: number; size?: number } = {}): Promise<ReportReviewPage> {
    const response = await apiClient.get<ApiResponse<ReportReviewPage>>('/reports/review/history', {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    })
    return response.data.data
  },
}

export default reportsApi
