import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type {
  Organization,
  OrganizationCreateRequest,
  OrganizationUpdateRequest,
  OrganizationSearchParams,
} from '@/types/organization'
import type { PageResponse } from '@/types/personnel'
import { mockOrganizations } from '@/mock/organization'

export const organizationApi = {
  async getList(params?: OrganizationSearchParams): Promise<PageResponse<Organization>> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const page = params?.page ?? 0
      const size = params?.size ?? 20
      let filtered = [...mockOrganizations]
      if (params?.keyword) {
        const kw = params.keyword.toLowerCase()
        filtered = filtered.filter(
          (o) => o.name.toLowerCase().includes(kw) || o.code.toLowerCase().includes(kw)
        )
      }
      const start = page * size
      const content = filtered.slice(start, start + size)
      return {
        content,
        page,
        size,
        totalElements: filtered.length,
        totalPages: Math.ceil(filtered.length / size),
        first: page === 0,
        last: start + size >= filtered.length,
      }
    }

    const response = await apiClient.get<ApiResponse<PageResponse<Organization>>>('/organizations', {
      params,
    })
    return response.data.data
  },

  async getTree(): Promise<Organization[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      // 簡單模擬樹狀結構
      const root = mockOrganizations.find((o) => !o.parentId)
      if (root) {
        root.children = mockOrganizations.filter((o) => o.parentId === root.id)
        return [root]
      }
      return []
    }

    const response = await apiClient.get<ApiResponse<Organization[]>>('/organizations/tree')
    return response.data.data
  },

  async getById(id: string): Promise<Organization> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const org = mockOrganizations.find((o) => o.id === id)
      if (org) {
        return org
      }
      throw new Error('找不到機關資料')
    }

    const response = await apiClient.get<ApiResponse<Organization>>(`/organizations/${id}`)
    return response.data.data
  },

  async create(data: OrganizationCreateRequest): Promise<Organization> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const newOrg: Organization = {
        id: `mock-${Date.now()}`,
        code: data.code,
        name: data.name,
        shortName: data.shortName || null,
        parentId: data.parentId || null,
        parentName: null, // Mock update needed if parentName required
        orgType: '',
        orgTypeDescription: null,
        orgLevel: data.orgLevel || null,
        orgLevelDescription: null,
        securityLevel: data.securityLevel || null,
        securityLevelDescription: null,
        isCoordinator: data.isCoordinator || false,
        requiredOrgType: data.requiredOrgType || null,
        requiredOrgTypeDescription: null,
        currentInfoUnitType: data.currentInfoUnitType || null,
        currentInfoUnitTypeDescription: null,
        primaryDeptName: data.primaryDeptName || null,
        staffSize: data.staffSize || null,
        address: data.address || null,
        phone: data.phone || null,
        fax: data.fax || null,
        email: data.email || null,
        status: 'ACTIVE',
        personnelCount: 0,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      return newOrg
    }

    const response = await apiClient.post<ApiResponse<Organization>>('/organizations', data)
    return response.data.data
  },

  async update(data: OrganizationUpdateRequest): Promise<Organization> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const index = mockOrganizations.findIndex((o) => o.id === data.id)
      if (index >= 0) {
        const updated = {
          ...mockOrganizations[index],
          ...data,
          updatedAt: new Date().toISOString(),
        }
        return updated as Organization
      }
      throw new Error('找不到機關資料')
    }

    const response = await apiClient.put<ApiResponse<Organization>>(
      `/organizations/${data.id}`,
      data
    )
    return response.data.data
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }

    await apiClient.delete(`/organizations/${id}`)
  },

  async search(keyword: string): Promise<Organization[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizations.filter((o) => o.name.includes(keyword) || o.code.includes(keyword))
    }

    const response = await apiClient.get<ApiResponse<Organization[]>>('/organizations/search', {
      params: { keyword },
    })
    return response.data.data
  },

  async getOptions(): Promise<{ id: string; name: string }[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return mockOrganizations.map((o) => ({ id: o.id, name: o.name }))
    }

    const response = await apiClient.get<ApiResponse<{ id: string; name: string }[]>>(
      '/organizations/options'
    )
    return response.data.data
  },

  async getAvailableForCoordination(coordinatorId?: string): Promise<Organization[]> {
    const response = await apiClient.get<ApiResponse<Organization[]>>(
      '/organizations/available-for-coordination',
      { params: coordinatorId ? { coordinatorId } : {} }
    )
    return response.data.data
  },

  /**
   * 匯出機關 Excel。以 GET + responseType blob 下載，手動組 query 維持 camelCase 符合後端。
   * 回傳 { blob, filename } 供下載使用。
   */
  async exportExcel(params?: {
    fieldKeys?: string
    keyword?: string
    parentId?: string
    status?: string
  }): Promise<{ blob: Blob; filename: string }> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      throw new Error('Mock 模式不支援匯出，請使用實際 API')
    }

    const searchParams = new URLSearchParams()
    if (params?.fieldKeys) searchParams.append('fieldKeys', params.fieldKeys)
    if (params?.keyword) searchParams.append('keyword', params.keyword)
    if (params?.parentId) searchParams.append('parentId', params.parentId)
    if (params?.status) searchParams.append('status', params.status)

    const query = searchParams.toString()
    const url = query ? `/organizations/export?${query}` : '/organizations/export'

    const response = await apiClient.get(url, { responseType: 'blob' })
    const blob = response.data as Blob
    const contentDisposition = response.headers['content-disposition'] as string | undefined
    let filename = 'organizations_export.xlsx'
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
   * 匯出機關 CSV。
   */
  async exportCsv(params?: {
    fieldKeys?: string
    keyword?: string
    parentId?: string
    status?: string
  }): Promise<{ blob: Blob; filename: string }> {
    if (USE_MOCK) {
      throw new Error('Mock 模式不支援匯出，請使用實際 API')
    }

    const searchParams = new URLSearchParams()
    if (params?.fieldKeys) searchParams.append('fieldKeys', params.fieldKeys)
    if (params?.keyword) searchParams.append('keyword', params.keyword)
    if (params?.parentId) searchParams.append('parentId', params.parentId)
    if (params?.status) searchParams.append('status', params.status)

    const query = searchParams.toString()
    const url = query ? `/organizations/export-csv?${query}` : '/organizations/export-csv'

    const response = await apiClient.get(url, { responseType: 'blob' })
    const blob = response.data as Blob
    const contentDisposition = response.headers['content-disposition'] as string | undefined
    let filename = 'organizations_export.csv'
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
   * 匯入機關 CSV。
   */
  async importCsv(file: File): Promise<{ message: string }> {
    if (USE_MOCK) {
      throw new Error('Mock 模式不支援匯入，請使用實際 API')
    }

    const formData = new FormData()
    formData.append('file', file)
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
      '/organizations/import-csv',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return response.data.data
  },
}

export default organizationApi
