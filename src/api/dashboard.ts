import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import {
  getDashboardStats,
  getDepartmentDistribution,
  getTrainingTrends,
  getPendingItems,
  getIctStaffByOrganization,
  getTrainingCompletionByOrganization,
  getPendingItemsCount,
  type DashboardStats,
  type DepartmentDistribution,
  type TrainingTrend,
  type PendingItem,
  type IctStaffCountByOrganization,
  type TrainingCompletionByOrganization,
  type PendingItemsCount,
} from '@/mock/dashboard'

export interface TrainingCompletionQuery {
  year?: number
  sort?: 'ASC' | 'DESC'
  limit?: number
}

export const dashboardApi = {
  async getStats(): Promise<DashboardStats> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return getDashboardStats()
    }

    const response = await apiClient.get<ApiResponse<DashboardStats>>('/dashboard/stats')
    return response.data.data
  },

  async getDepartmentDistribution(): Promise<DepartmentDistribution[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return getDepartmentDistribution()
    }

    const response = await apiClient.get<ApiResponse<DepartmentDistribution[]>>(
      '/dashboard/department-distribution'
    )
    return response.data.data
  },

  async getTrainingTrends(): Promise<TrainingTrend[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return getTrainingTrends()
    }

    const response = await apiClient.get<ApiResponse<TrainingTrend[]>>('/dashboard/training-trends')
    return response.data.data
  },

  async getPendingItems(): Promise<PendingItem[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return getPendingItems()
    }

    const response = await apiClient.get<ApiResponse<PendingItem[]>>('/dashboard/pending-items')
    return response.data.data
  },

  async getIctStaffByOrganization(): Promise<IctStaffCountByOrganization[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return getIctStaffByOrganization()
    }

    const response = await apiClient.get<ApiResponse<IctStaffCountByOrganization[]>>(
      '/dashboard/ict-staff-by-organization'
    )
    return response.data.data
  },

  async getTrainingCompletionByOrganization(
    params?: TrainingCompletionQuery
  ): Promise<TrainingCompletionByOrganization[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return getTrainingCompletionByOrganization(params)
    }

    const response = await apiClient.get<ApiResponse<TrainingCompletionByOrganization[]>>(
      '/dashboard/training-completion-by-organization',
      { params }
    )
    return response.data.data
  },

  async getPendingItemsCount(): Promise<PendingItemsCount> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      return getPendingItemsCount()
    }

    const response = await apiClient.get<ApiResponse<PendingItemsCount>>(
      '/dashboard/pending-items-count'
    )
    return response.data.data
  },
}

export default dashboardApi
