import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type {
  ApprovalTemplate,
  TemplateCreateRequest,
  TemplateUpdateRequest,
  RequestType,
  ApproverType,
  ResolvedApproverPreview,
} from '@/types/approval'

// ===== Mock Data =====

const mockTemplates: ApprovalTemplate[] = [
  {
    id: 'mock-tpl-default-personnel',
    organizationId: null,
    organizationName: '系統',
    requestType: 'PERSONNEL_CHANGE',
    requestTypeDescription: '人員資料異動',
    isDefault: true,
    steps: [
      {
        id: 'mock-step-1',
        stepOrder: 1,
        approverType: 'UNIT_SUPERVISOR',
        approverTypeDescription: '單位主管',
        approverId: null,
        approverName: null,
      },
    ],
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-01T00:00:00',
  },
  {
    id: 'mock-tpl-default-cert',
    organizationId: null,
    organizationName: '系統',
    requestType: 'CERTIFICATE_CHANGE',
    requestTypeDescription: '證照異動',
    isDefault: true,
    steps: [
      {
        id: 'mock-step-2',
        stepOrder: 1,
        approverType: 'UNIT_SUPERVISOR',
        approverTypeDescription: '單位主管',
        approverId: null,
        approverName: null,
      },
    ],
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-01T00:00:00',
  },
  {
    id: 'mock-tpl-default-training',
    organizationId: null,
    organizationName: '系統',
    requestType: 'TRAINING_CHANGE',
    requestTypeDescription: '訓練紀錄異動',
    isDefault: true,
    steps: [
      {
        id: 'mock-step-3',
        stepOrder: 1,
        approverType: 'UNIT_SUPERVISOR',
        approverTypeDescription: '單位主管',
        approverId: null,
        approverName: null,
      },
    ],
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-01T00:00:00',
  },
]

// ===== API =====

export const approvalTemplateApi = {
  async getList(params?: {
    organizationId?: string
    requestType?: RequestType
  }): Promise<ApprovalTemplate[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      let result = [...mockTemplates]
      if (params?.organizationId) {
        result = result.filter(
          (t) => t.organizationId === params.organizationId || t.isDefault,
        )
      }
      if (params?.requestType) {
        result = result.filter((t) => t.requestType === params.requestType)
      }
      return result
    }
    const response = await apiClient.get<ApiResponse<ApprovalTemplate[]>>(
      '/approval-templates',
      { params },
    )
    return response.data.data
  },

  async getResolved(
    organizationId: string,
    requestType: RequestType,
  ): Promise<ApprovalTemplate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const custom = mockTemplates.find(
        (t) =>
          t.organizationId === organizationId &&
          t.requestType === requestType,
      )
      if (custom) return custom
      const defaultTpl = mockTemplates.find(
        (t) => t.isDefault && t.requestType === requestType,
      )
      if (defaultTpl) return defaultTpl
      throw new Error('找不到審核流程模板')
    }
    const response = await apiClient.get<ApiResponse<ApprovalTemplate>>(
      '/approval-templates/resolved',
      { params: { organizationId, requestType } },
    )
    return response.data.data
  },

  async create(data: TemplateCreateRequest): Promise<ApprovalTemplate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const newTpl: ApprovalTemplate = {
        id: `mock-tpl-${Date.now()}`,
        organizationId: data.organizationId,
        organizationName: '臺北市政府資訊局',
        requestType: data.requestType,
        requestTypeDescription: data.requestType,
        isDefault: false,
        steps: data.steps.map((s, i) => ({
          id: `mock-step-${Date.now()}-${i}`,
          stepOrder: s.stepOrder,
          approverType: s.approverType,
          approverTypeDescription:
            s.approverType === 'DESIGNATED_USER' ? '指定人員' : s.approverType === 'COORDINATOR_SUPERVISOR' ? '統籌機關主管' : '單位主管',
          approverId: s.approverId ?? null,
          approverName: null,
        })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      return newTpl
    }
    const response = await apiClient.post<ApiResponse<ApprovalTemplate>>(
      '/approval-templates',
      data,
    )
    return response.data.data
  },

  async update(
    id: string,
    data: TemplateUpdateRequest,
  ): Promise<ApprovalTemplate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const tpl = mockTemplates.find((t) => t.id === id)
      if (!tpl) throw new Error('找不到審核流程模板')
      return {
        ...tpl,
        steps: data.steps.map((s, i) => ({
          id: `mock-step-${Date.now()}-${i}`,
          stepOrder: s.stepOrder,
          approverType: s.approverType,
          approverTypeDescription:
            s.approverType === 'DESIGNATED_USER' ? '指定人員' : s.approverType === 'COORDINATOR_SUPERVISOR' ? '統籌機關主管' : '單位主管',
          approverId: s.approverId ?? null,
          approverName: null,
        })),
        updatedAt: new Date().toISOString(),
      }
    }
    const response = await apiClient.put<ApiResponse<ApprovalTemplate>>(
      `/approval-templates/${id}`,
      data,
    )
    return response.data.data
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    await apiClient.delete(`/approval-templates/${id}`)
  },

  async previewResolvedApprover(params: {
    approverType: ApproverType
    organizationId: string
    approverRole?: string
    approverId?: string
  }): Promise<ResolvedApproverPreview> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      if (params.approverType === 'UNIT_SUPERVISOR') {
        return { resolved: true, userId: 'mock-u-1', displayName: '王大明', organizationName: '臺北市政府資訊局' }
      }
      if (params.approverType === 'COORDINATOR_SUPERVISOR') {
        return { resolved: true, userId: 'mock-u-2', displayName: '李小華', organizationName: '臺北市政府' }
      }
      return { resolved: true, userId: 'mock-u-3', displayName: '張三', organizationName: '臺北市政府資訊局' }
    }
    const response = await apiClient.get<ApiResponse<ResolvedApproverPreview>>(
      '/approval-settings/resolved-approver',
      { params },
    )
    return response.data.data
  },
}

export default approvalTemplateApi
