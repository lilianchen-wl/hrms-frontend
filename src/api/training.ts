import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type { PageResponse } from '@/types/personnel'
import type {
  TrainingRecord,
  TrainingFile,
  TrainingRecordCreateRequest,
  TrainingRecordUpdateRequest,
  TrainingSearchParams,
  ImportResult,
} from '@/types/training'

// ===== Mock Data =====

const mockRecords: TrainingRecord[] = [
  {
    id: 'mock-tr-1',
    personnelId: 'mock-p-1',
    personnelName: '王小明',
    trainingYear: 2026,
    trainingName: '資安意識訓練',
    trainingType: 'SECURITY',
    trainingTypeDescription: '資安',
    trainingHours: 8,
    trainingDate: '2026-03-15',
    trainingLocation: '線上',
    trainingProvider: '資安院',
    isCompleted: true,
    approvalStatus: 'DRAFT',
    createdAt: '2026-03-15T10:00:00',
    updatedAt: '2026-03-15T10:00:00',
  },
  {
    id: 'mock-tr-2',
    personnelId: 'mock-p-2',
    personnelName: '李小華',
    trainingYear: 2026,
    trainingName: 'GCP 雲端架構師培訓',
    trainingType: 'TECHNOLOGY',
    trainingTypeDescription: '資通技術',
    trainingHours: 40,
    trainingDate: '2026-04-01',
    trainingLocation: '台北市政府',
    trainingProvider: 'Google',
    isCompleted: false,
    approvalStatus: 'DRAFT',
    createdAt: '2026-04-01T10:00:00',
    updatedAt: '2026-04-01T10:00:00',
  },
]

// ===== API =====

export const trainingApi = {
  async getList(params?: TrainingSearchParams): Promise<PageResponse<TrainingRecord>> {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 300))
      return {
        content: mockRecords,
        page: 0,
        size: 20,
        totalElements: mockRecords.length,
        totalPages: 1,
        first: true,
        last: true,
      }
    }
    const response = await apiClient.get<ApiResponse<PageResponse<TrainingRecord>>>(
      '/training-records',
      { params },
    )
    return response.data.data
  },

  async getById(id: string): Promise<TrainingRecord> {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 200))
      return mockRecords[0]!
    }
    const response = await apiClient.get<ApiResponse<TrainingRecord>>(`/training-records/${id}`)
    return response.data.data
  },

  async create(data: TrainingRecordCreateRequest): Promise<TrainingRecord> {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 500))
      return { ...mockRecords[0], id: `mock-${Date.now()}`, ...data } as TrainingRecord
    }
    const response = await apiClient.post<ApiResponse<TrainingRecord>>('/training-records', data)
    return response.data.data
  },

  async update(id: string, data: TrainingRecordUpdateRequest): Promise<TrainingRecord> {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 500))
      return { ...mockRecords[0], ...data } as TrainingRecord
    }
    const response = await apiClient.put<ApiResponse<TrainingRecord>>(
      `/training-records/${id}`,
      data,
    )
    return response.data.data
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 300))
      return
    }
    await apiClient.delete(`/training-records/${id}`)
  },

  async getYears(): Promise<number[]> {
    if (USE_MOCK) {
      return [2026, 2025]
    }
    const response = await apiClient.get<ApiResponse<number[]>>('/training-records/years')
    return response.data.data
  },

  // ===== 檔案管理 =====

  async listFiles(recordId: string): Promise<TrainingFile[]> {
    if (USE_MOCK) {
      return []
    }
    const response = await apiClient.get<ApiResponse<TrainingFile[]>>(
      `/training-records/${recordId}/files`,
    )
    return response.data.data
  },

  async uploadFile(recordId: string, file: File): Promise<TrainingFile> {
    const formData = new FormData()
    formData.append('file', file)
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 800))
      return { id: 'mock-file-1', trainingRecordId: recordId, originalName: file.name, contentType: 'application/pdf', fileSize: file.size, downloadUrl: '#', uploadedBy: null, createdAt: new Date().toISOString() }
    }
    const response = await apiClient.post<ApiResponse<TrainingFile>>(
      `/training-records/${recordId}/files`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data.data
  },

  async downloadFile(recordId: string, fileId: string): Promise<Blob> {
    if (USE_MOCK) {
      return new Blob()
    }
    const response = await apiClient.get(
      `/training-records/${recordId}/files/${fileId}/download`,
      { responseType: 'blob' },
    )
    return response.data
  },

  async deleteFile(recordId: string, fileId: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 300))
      return
    }
    await apiClient.delete(`/training-records/${recordId}/files/${fileId}`)
  },

  // ===== Excel 匯入匯出 =====

  async exportExcel(params?: TrainingSearchParams): Promise<void> {
    const response = await apiClient.get('/training-records/export', {
      params,
      responseType: 'blob',
    })
    const blob = response.data as Blob
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const disposition = response.headers['content-disposition']
    const filename = disposition
      ? decodeURIComponent(disposition.split("filename*=UTF-8''")[1] || disposition.split('filename=')[1]?.replace(/"/g, '') || 'training_records.xlsx')
      : 'training_records.xlsx'
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)
  },

  async importExcel(file: File): Promise<ImportResult> {
    const formData = new FormData()
    formData.append('file', file)
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 1000))
      return { totalRows: 10, successCount: 8, errorCount: 2, errors: ['第 3 列：人員編號不存在', '第 7 列：訓練年度為空'] }
    }
    const response = await apiClient.post<ApiResponse<ImportResult>>(
      '/training-records/import',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data.data
  },
}

export default trainingApi
