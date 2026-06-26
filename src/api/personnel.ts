import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type {
  Personnel,
  PersonnelSearchParams,
  PersonnelCreateRequest,
  PersonnelUpdateRequest,
  PageResponse,
  BindablePersonnel,
} from '@/types/personnel'
import {
  getPersonnelList,
  mockPersonnel,
} from '@/mock/personnel'

export const personnelApi = {
  async getList(params?: PersonnelSearchParams): Promise<PageResponse<Personnel>> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return getPersonnelList(params)
    }

    const response = await apiClient.get<ApiResponse<PageResponse<Personnel>>>('/personnel', {
      params,
    })
    return response.data.data
  },

  async getById(id: string): Promise<Personnel> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const personnel = mockPersonnel.find((p) => p.id === id)
      if (personnel) {
        return personnel
      }
      throw new Error('找不到人員資料')
    }

    const response = await apiClient.get<ApiResponse<Personnel>>(`/personnel/${id}`)
    return response.data.data
  },

  async create(data: PersonnelCreateRequest): Promise<Personnel> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      // Mock mode: return simplified data
      // Real API will return complete data with all *Description fields populated by backend
      const newPersonnel: Personnel = {
        id: `mock-${Date.now()}`,
        employeeId: data.employeeId,
        name: data.name,
        organizationId: data.organizationId || '',
        organizationName: '臺北市政府資訊局',

        position: data.position,
        personnelType: data.personnelType ?? null,
        personnelTypeDescription: null, // Backend will populate
        ictPersonnelType: data.ictPersonnelType ?? null,
        ictPersonnelTypeDescription: null, // Backend will populate
        employmentStatus: data.employmentStatus ?? null,
        employmentStatusDescription: null, // Backend will populate
        grade: data.grade ?? null,
        gradeDescription: null, // Backend will populate
        jobSeries: data.jobSeries ?? null,
        hasIctQualification: data.hasIctQualification ?? null,
        gender: data.gender ?? null,
        genderDescription: null,
        isDefinedIctPersonnel: data.isDefinedIctPersonnel ?? null,
        ictSupervisorType: data.ictSupervisorType ?? null,
        ictSupervisorTypeDescription: null,
        hasItJobSeriesQualification: data.hasItJobSeriesQualification ?? null,
        qualificationCriteria: data.qualificationCriteria ?? null,
        qualificationCriteriaDescription: null, // Backend will populate
        transferCondition: data.transferCondition ?? null,
        ictBackground: data.ictBackground ?? null,
        trainingStandard: data.trainingStandard ?? null,
        trainingNote: data.trainingNote ?? null,
        phone: data.phone ?? null,
        email: data.email ?? null,
        taipeiPassAccount: data.taipeiPassAccount ?? null,
        isIctContact: data.isIctContact ?? null,
        startDate: data.startDate ?? null,
        endDate: data.endDate ?? null,
        annualTrainingAchieved: data.annualTrainingAchieved ?? null,
        annualSecurityTrainingAchieved: data.annualSecurityTrainingAchieved ?? null,
        school: data.school ?? null,
        majorDegree: data.majorDegree ?? null,
        note: data.note ?? null,
        attachmentPath: data.attachmentPath ?? null,
        extraData: data.extraData ?? {},
        status: 'ACTIVE',
        approvalStatus: 'DRAFT',
        certificateCount: 0,
        trainingRecordCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      return newPersonnel
    }

    const response = await apiClient.post<ApiResponse<Personnel>>('/personnel', data)
    return response.data.data
  },

  async update(
    data: PersonnelUpdateRequest,
    options: { skipEmptyStrip?: boolean } = {}
  ): Promise<Personnel> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const index = mockPersonnel.findIndex((p) => p.id === data.id)
      if (index >= 0) {
        const updated = { ...mockPersonnel[index], ...data, updatedAt: new Date().toISOString() }
        return updated as Personnel
      }
      throw new Error('找不到人員資料')
    }

    // diff-based 部分更新需保留空字串（表達「清空」意圖），讓後端 Mapper 正確寫回空值；
    // 全欄位 payload（含初始為 '' 的列舉預設值）則維持預設剝除以避免列舉反序列化錯誤。
    const config = options.skipEmptyStrip ? { _skipEmptyStrip: true } : undefined
    const response = await apiClient.put<ApiResponse<Personnel>>(
      `/personnel/${data.id}`,
      data,
      config as any
    )
    return response.data.data
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }

    await apiClient.delete(`/personnel/${id}`)
  },


  // 後端回傳 List<String>，不是物件陣列
  async getPositions(): Promise<string[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return ['局長', '副局長', '科長', '股長', '專員', '科員', '約聘人員']
    }

    const response = await apiClient.get<ApiResponse<string[]>>('/positions')
    return response.data.data
  },

  /**
   * 匯出人員 Excel。以 GET + responseType blob 下載，手動組 query 維持 camelCase 符合後端。
   * 回傳 { blob, filename } 供下載使用。
   */
  async exportExcel(params?: {
    fieldKeys?: string
    keyword?: string
    organizationId?: string
    personnelType?: string
    ictPersonnelType?: string
    status?: string
    approvalStatus?: string
  }): Promise<{ blob: Blob; filename: string }> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      throw new Error('Mock 模式不支援匯出，請使用實際 API')
    }

    const searchParams = new URLSearchParams()
    if (params?.fieldKeys) searchParams.append('fieldKeys', params.fieldKeys)
    if (params?.keyword) searchParams.append('keyword', params.keyword)
    if (params?.organizationId) searchParams.append('organizationId', params.organizationId)
    if (params?.personnelType) searchParams.append('personnelType', params.personnelType)
    if (params?.ictPersonnelType) searchParams.append('ictPersonnelType', params.ictPersonnelType)
    if (params?.status) searchParams.append('status', params.status)
    if (params?.approvalStatus) searchParams.append('approvalStatus', params.approvalStatus)

    const query = searchParams.toString()
    const url = query ? `/personnel/export?${query}` : '/personnel/export'

    const response = await apiClient.get(url, { responseType: 'blob' })
    const blob = response.data as Blob
    const contentDisposition = response.headers['content-disposition'] as string | undefined
    let filename = 'personnel_export.xlsx'
    if (contentDisposition) {
      const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i)
        ?? contentDisposition.match(/filename=["']?([^"';]+)["']?/i)
      if (match?.[1]) {
        filename = decodeURIComponent(match[1].trim())
      }
    }
    return { blob, filename }
  },
  /**
   * 匯出人員 CSV。
   */
  async exportCsv(params?: {
    fieldKeys?: string
    keyword?: string
    organizationId?: string
    personnelType?: string
    ictPersonnelType?: string
    status?: string
    approvalStatus?: string
  }): Promise<{ blob: Blob; filename: string }> {
    if (USE_MOCK) {
      throw new Error('Mock 模式不支援匯出，請使用實際 API')
    }

    const searchParams = new URLSearchParams()
    if (params?.fieldKeys) searchParams.append('fieldKeys', params.fieldKeys)
    if (params?.keyword) searchParams.append('keyword', params.keyword)
    if (params?.organizationId) searchParams.append('organizationId', params.organizationId)
    if (params?.personnelType) searchParams.append('personnelType', params.personnelType)
    if (params?.ictPersonnelType) searchParams.append('ictPersonnelType', params.ictPersonnelType)
    if (params?.status) searchParams.append('status', params.status)
    if (params?.approvalStatus) searchParams.append('approvalStatus', params.approvalStatus)

    const query = searchParams.toString()
    const url = query ? `/personnel/export-csv?${query}` : '/personnel/export-csv'

    const response = await apiClient.get(url, { responseType: 'blob' })
    const blob = response.data as Blob
    const contentDisposition = response.headers['content-disposition'] as string | undefined
    let filename = 'personnel_export.csv'
    if (contentDisposition) {
      const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i)
        ?? contentDisposition.match(/filename=["']?([^"';]+)["']?/i)
      if (match?.[1]) {
        filename = decodeURIComponent(match[1].trim())
      }
    }
    return { blob, filename }
  },

  /**
   * 匯入人員 CSV。
   */
  async importCsv(file: File): Promise<{ message: string }> {
    if (USE_MOCK) {
      throw new Error('Mock 模式不支援匯入，請使用實際 API')
    }

    const formData = new FormData()
    formData.append('file', file)
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
      '/personnel/import-csv',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return response.data.data
  },

  async getBindableByOrg(organizationId: string, excludeUserId?: string): Promise<BindablePersonnel[]> {
    const params: Record<string, string> = { organizationId }
    if (excludeUserId) {
      params.excludeUserId = excludeUserId
    }
    const response = await apiClient.get<ApiResponse<BindablePersonnel[]>>('/personnel/bindable', { params })
    return response.data.data
  },
}

export default personnelApi
