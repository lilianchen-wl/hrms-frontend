import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type { FieldDefinition, FieldCreateRequest, FieldUpdateRequest } from '@/types/field'

// Mock field definitions
const mockFields: FieldDefinition[] = [
  {
    id: '1',
    tableName: 'personnel',
    fieldKey: 'employeeId',
    fieldName: '員工編號',
    description: '員工的唯一識別編號',
    fieldType: 'TEXT',
    fieldCategory: '基本資料',
    isRequired: true,
    isVisible: true,
    isEditable: true,
    requiresApproval: true,
    isDynamic: false,
    sortOrder: 1,
    status: 'ACTIVE',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    tableName: 'personnel',
    fieldKey: 'name',
    fieldName: '姓名',
    description: '員工姓名',
    fieldType: 'TEXT',
    fieldCategory: '基本資料',
    isRequired: true,
    isVisible: true,
    isEditable: true,
    requiresApproval: true,
    isDynamic: false,
    sortOrder: 2,
    status: 'ACTIVE',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '3',
    tableName: 'personnel',
    fieldKey: 'gender',
    fieldName: '性別',
    fieldType: 'SELECT',
    fieldCategory: '基本資料',
    isRequired: true,
    isVisible: true,
    isEditable: true,
    requiresApproval: true,
    isDynamic: false,
    sortOrder: 3,
    status: 'ACTIVE',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
]

export const fieldApi = {
  /**
   * 取得所有欄位定義
   */
  async getList(): Promise<FieldDefinition[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockFields
    }

    const response =
      await apiClient.get<ApiResponse<FieldDefinition[]>>('/fields')
    return response.data.data
  },

  /**
   * 依資料表名稱取得欄位定義
   */
  async getByTableName(tableName: string): Promise<FieldDefinition[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockFields.filter(f => f.tableName === tableName)
    }

    const response = await apiClient.get<ApiResponse<FieldDefinition[]>>(`/fields/table/${tableName}`)
    return response.data.data
  },

  async getById(id: string): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const field = mockFields.find((f) => f.id === id)
      if (field) {
        return field
      }
      throw new Error('找不到欄位定義')
    }

    const response = await apiClient.get<ApiResponse<FieldDefinition>>(`/fields/${id}`)
    return response.data.data
  },

  /**
   * 新增欄位定義
   */
  async create(data: FieldCreateRequest): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const newField: FieldDefinition = {
        ...data,
        id: `mock-${Date.now()}`,
        fieldType: data.fieldType as FieldDefinition['fieldType'],
        fieldCategory: data.fieldCategory || '',
        isRequired: data.isRequired ?? false,
        isVisible: data.isVisible ?? true,
        isEditable: data.isEditable ?? true,
        requiresApproval: data.requiresApproval ?? true,
        isDynamic: data.isDynamic ?? true,
        sortOrder: data.sortOrder ?? mockFields.length + 1,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      return newField
    }

    const response = await apiClient.post<ApiResponse<FieldDefinition>>('/fields', data)
    return response.data.data
  },

  /**
   * 更新欄位定義
   */
  async update(data: FieldUpdateRequest): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const index = mockFields.findIndex((f) => f.id === data.id)
      if (index >= 0) {
        const updated = { ...mockFields[index], ...data, updatedAt: new Date().toISOString() }
        return updated as FieldDefinition
      }
      throw new Error('找不到欄位定義')
    }

    const response = await apiClient.put<ApiResponse<FieldDefinition>>(`/fields/${data.id}`, data)
    return response.data.data
  },

  /**
   * 更新固定欄位 UI 設定（以 tableName + fieldKey 定位）
   */
  async updateUiConfig(tableName: string, fieldKey: string, data: FieldUpdateRequest): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const index = mockFields.findIndex((f) => f.tableName === tableName && f.fieldKey === fieldKey)
      if (index >= 0) {
        const updated = { ...mockFields[index], ...data, updatedAt: new Date().toISOString() }
        return updated as FieldDefinition
      }
      throw new Error('找不到欄位定義')
    }

    const response = await apiClient.put<ApiResponse<FieldDefinition>>(
      `/fields/ui-config/${tableName}/${fieldKey}`,
      data
    )
    return response.data.data
  },

  /**
   * 停用欄位（軟刪除）
   */
  async deactivate(id: string, reason?: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }

    await apiClient.delete(`/fields/${id}`, { params: { reason } })
  },

  /**
   * 重新啟用欄位
   */
  async reactivate(id: string): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const existing = mockFields.find((f) => f.id === id)
      if (!existing) throw new Error('找不到欄位定義')
      return { ...existing, status: 'ACTIVE' }
    }

    const response = await apiClient.post<ApiResponse<FieldDefinition>>(`/fields/${id}/reactivate`)
    return response.data.data
  },

  async updateOrder(fieldIds: string[]): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }

    await apiClient.put('/fields/order', { fieldIds })
  },
}

export default fieldApi
