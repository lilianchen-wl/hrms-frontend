import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type {
  ImportBatch,
  ImportBatchChange,
  ImportBatchApproveRequest,
  ImportBatchRejectRequest,
} from '@/types/import-batch'

interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export const importBatchApi = {
  // ===== 上傳 CSV =====

  async uploadPersonnelCsv(file: File): Promise<ImportBatch> {
    if (USE_MOCK) throw new Error('Mock 模式不支援 CSV 匯入')
    const form = new FormData()
    form.append('file', file)
    const response = await apiClient.post<ApiResponse<ImportBatch>>(
      '/personnel/import-csv',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data.data
  },

  async uploadOrganizationCsv(file: File): Promise<ImportBatch> {
    if (USE_MOCK) throw new Error('Mock 模式不支援 CSV 匯入')
    const form = new FormData()
    form.append('file', file)
    const response = await apiClient.post<ApiResponse<ImportBatch>>(
      '/organizations/import-csv',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data.data
  },

  // ===== 查詢 =====

  async list(params: { page?: number; size?: number } = {}): Promise<PageResponse<ImportBatch>> {
    if (USE_MOCK) {
      return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 }
    }
    const response = await apiClient.get<ApiResponse<PageResponse<ImportBatch>>>(
      '/import-batches',
      { params },
    )
    return response.data.data
  },

  async get(id: string): Promise<ImportBatch> {
    const response = await apiClient.get<ApiResponse<ImportBatch>>(
      `/import-batches/${id}`,
    )
    return response.data.data
  },

  async listChanges(
    id: string,
    params: { page?: number; size?: number } = {},
  ): Promise<PageResponse<ImportBatchChange>> {
    const response = await apiClient.get<ApiResponse<PageResponse<ImportBatchChange>>>(
      `/import-batches/${id}/changes`,
      { params },
    )
    return response.data.data
  },

  async detectConflicts(id: string): Promise<ImportBatchChange[]> {
    const response = await apiClient.get<ApiResponse<ImportBatchChange[]>>(
      `/import-batches/${id}/conflicts`,
    )
    return response.data.data
  },

  // ===== 通過 / 退回 =====

  async approve(id: string, data: ImportBatchApproveRequest = {}): Promise<ImportBatch> {
    const response = await apiClient.post<ApiResponse<ImportBatch>>(
      `/import-batches/${id}/approve`,
      data,
    )
    return response.data.data
  },

  async reject(id: string, data: ImportBatchRejectRequest = {}): Promise<ImportBatch> {
    const response = await apiClient.post<ApiResponse<ImportBatch>>(
      `/import-batches/${id}/reject`,
      data,
    )
    return response.data.data
  },
}

export default importBatchApi
