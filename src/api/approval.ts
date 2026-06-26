import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type { ApprovalFlow, ApprovalSubmitRequest, RequestType, ApprovalStatus } from '@/types/approval'

// ===== Mock Data =====

const mockFlows: ApprovalFlow[] = [
  {
    id: 'mock-flow-1',
    requestId: 'mock-personnel-1',
    requestType: 'PERSONNEL_CHANGE',
    requestTypeDescription: '人員資料異動',
    organizationId: '00000000-0000-0000-0000-000000000001',
    organizationName: '臺北市政府資訊局',
    applicantId: 'mock-user-1',
    applicantName: '許祐銘',
    currentStep: 1,
    totalSteps: 2,
    status: 'SUBMITTED',
    statusDescription: '已送出',
    submittedAt: '2026-03-29T19:41:52',
    completedAt: null,
    steps: [
      {
        id: 'mock-step-f1-1',
        stepOrder: 1,
        approverId: 'mock-approver-1',
        approverName: '王主管',
        approverRole: 'ORG_MANAGER',
        status: 'SUBMITTED',
        statusDescription: '已送出',
        comment: null,
        actionAt: null,
      },
      {
        id: 'mock-step-f1-2',
        stepOrder: 2,
        approverId: 'mock-approver-2',
        approverName: '李處長',
        approverRole: 'DB_MANAGER',
        status: 'SUBMITTED',
        statusDescription: '已送出',
        comment: null,
        actionAt: null,
      },
    ],
    snapshot: {
      entityType: 'PERSONNEL',
      entityId: 'mock-personnel-1',
      beforeData: {
        name: '許祐銘',
        phone: '',
        email: 'yu@gov.tw',
        position: '分析師',
        employeeId: '12369',
      },
      afterData: {
        name: '許祐銘_修改',
        phone: '0912345678',
      },
    },
  },
  {
    id: 'mock-flow-2',
    requestId: 'mock-cert-1',
    requestType: 'CERTIFICATE_CHANGE',
    requestTypeDescription: '證照異動',
    organizationId: '00000000-0000-0000-0000-000000000001',
    organizationName: '臺北市政府資訊局',
    applicantId: 'mock-user-2',
    applicantName: '李大華',
    currentStep: 2,
    totalSteps: 2,
    status: 'REVIEWING',
    statusDescription: '審核中',
    submittedAt: '2026-03-28T10:00:00',
    completedAt: null,
    steps: [
      {
        id: 'mock-step-f2-1',
        stepOrder: 1,
        approverId: 'mock-approver-1',
        approverName: '王主管',
        approverRole: 'ORG_MANAGER',
        status: 'APPROVED',
        statusDescription: '已核准',
        comment: null,
        actionAt: '2026-03-28T14:30:00',
      },
      {
        id: 'mock-step-f2-2',
        stepOrder: 2,
        approverId: 'mock-approver-2',
        approverName: '李處長',
        approverRole: 'DB_MANAGER',
        status: 'SUBMITTED',
        statusDescription: '已送出',
        comment: null,
        actionAt: null,
      },
    ],
    snapshot: {
      entityType: 'CERTIFICATE',
      entityId: 'mock-cert-1',
      beforeData: null,
      afterData: {
        certificateName: 'CISSP 資訊安全專業認證',
        certificateType: 'CISSP',
        issuingAuthority: '(ISC)²',
      },
    },
  },
]

// ===== API =====

export const approvalApi = {
  async getPendingList(requestType?: RequestType): Promise<ApprovalFlow[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      let result = [...mockFlows]
      if (requestType) result = result.filter((f) => f.requestType === requestType)
      return result
    }
    const params: Record<string, string> = {}
    if (requestType) params.requestType = requestType
    const response = await apiClient.get<ApiResponse<ApprovalFlow[]>>(
      '/approvals/pending',
      { params },
    )
    return response.data.data
  },

  // 後端回傳格式：[{ requestType: "PERSONNEL_CHANGE", count: 5 }, ...]
  // 轉成前端方便使用的 { [requestType]: count } Map
  async getPendingCounts(): Promise<Record<string, number>> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      return { PERSONNEL_CHANGE: 2, CERTIFICATE_CHANGE: 1, TRAINING_CHANGE: 0, PERMISSION_GRANT: 1 }
    }
    const response = await apiClient.get<ApiResponse<Array<{ requestType: string; count: number }>>>(
      '/approvals/pending/counts',
    )
    const result: Record<string, number> = {}
    for (const item of response.data.data || []) {
      result[item.requestType] = item.count
    }
    return result
  },

  async getById(flowId: string): Promise<ApprovalFlow> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const flow = mockFlows.find((f) => f.id === flowId)
      if (flow) return flow
      throw new Error('找不到審核流程')
    }
    const response = await apiClient.get<ApiResponse<ApprovalFlow>>(
      `/approvals/${flowId}`,
    )
    return response.data.data
  },

  async submit(data: ApprovalSubmitRequest): Promise<ApprovalFlow> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const newFlow: ApprovalFlow = {
        id: `mock-flow-${Date.now()}`,
        requestId: data.entityId,
        requestType: data.requestType,
        requestTypeDescription: data.requestType,
        organizationId: data.organizationId,
        organizationName: '臺北市政府資訊局',
        applicantId: 'mock-current-user',
        applicantName: '目前使用者',
        currentStep: 1,
        totalSteps: 1,
        status: 'SUBMITTED',
        statusDescription: '已送出',
        submittedAt: new Date().toISOString(),
        completedAt: null,
        steps: [
          {
            id: `mock-step-${Date.now()}`,
            stepOrder: 1,
            approverId: 'mock-approver-1',
            approverName: '王主管',
            approverRole: 'ORG_MANAGER',
            status: 'SUBMITTED',
            statusDescription: '已送出',
            comment: null,
            actionAt: null,
          },
        ],
        snapshot: {
          entityType: data.entityType,
          entityId: data.entityId,
          beforeData: {},
          afterData: data.afterData,
        },
      }
      return newFlow
    }
    // afterData 內可能包含用戶主動清空的欄位（空字串），必須保留以便後端套用「清空」意圖；
    // 避免全域 removeEmptyStrings 把它剝掉導致審核通過後資料沒被清空。
    const response = await apiClient.post<ApiResponse<ApprovalFlow>>(
      '/approvals/submit',
      data,
      { _skipEmptyStrip: true } as any,
    )
    return response.data.data
  },

  async approve(flowId: string): Promise<ApprovalFlow> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const flow = mockFlows.find((f) => f.id === flowId)
      if (!flow) throw new Error('找不到審核流程')
      return { ...flow, status: 'APPROVED', statusDescription: '已核准' }
    }
    const response = await apiClient.post<ApiResponse<ApprovalFlow>>(
      `/approvals/${flowId}/approve`,
    )
    return response.data.data
  },

  async getMySubmissions(requestType?: RequestType, status?: ApprovalStatus): Promise<ApprovalFlow[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      let result = [...mockFlows]
      if (requestType) result = result.filter((f) => f.requestType === requestType)
      if (status) result = result.filter((f) => f.status === status)
      return result
    }
    const params: Record<string, string> = {}
    if (requestType) params.requestType = requestType
    if (status) params.status = status
    const response = await apiClient.get<ApiResponse<ApprovalFlow[]>>(
      '/approvals/my-submissions',
      { params },
    )
    return response.data.data
  },

  // 後端回傳格式：
  //   [{ requestType: "PERSONNEL_CHANGE", total: 3, statuses: [{ status: "SUBMITTED", count: 1 }, ...] }, ...]
  // 轉成前端方便使用的 { [requestType]: { total, SUBMITTED, APPROVED, ... } }
  async getMySubmissionCounts(): Promise<Record<string, Record<string, number>>> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      return {
        PERSONNEL_CHANGE: { total: 3, SUBMITTED: 1, APPROVED: 2 },
        CERTIFICATE_CHANGE: { total: 1, SUBMITTED: 1 },
        TRAINING_CHANGE: { total: 0 },
        PERMISSION_GRANT: { total: 0 },
      }
    }
    const response = await apiClient.get<ApiResponse<Array<{
      requestType: string
      total: number
      statuses: Array<{ status: string; count: number }>
    }>>>('/approvals/my-submissions/counts')
    const result: Record<string, Record<string, number>> = {}
    for (const item of response.data.data || []) {
      const statusMap: Record<string, number> = { total: item.total }
      for (const s of item.statuses || []) {
        statusMap[s.status] = s.count
      }
      result[item.requestType] = statusMap
    }
    return result
  },

  async reject(flowId: string, comment?: string): Promise<ApprovalFlow> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const flow = mockFlows.find((f) => f.id === flowId)
      if (!flow) throw new Error('找不到審核流程')
      return { ...flow, status: 'REJECTED', statusDescription: '退回' }
    }
    const response = await apiClient.post<ApiResponse<ApprovalFlow>>(
      `/approvals/${flowId}/reject`,
      { comment },
    )
    return response.data.data
  },

  async close(flowId: string, comment?: string): Promise<ApprovalFlow> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const flow = mockFlows.find((f) => f.id === flowId)
      if (!flow) throw new Error('找不到審核流程')
      return { ...flow, status: 'CLOSED', statusDescription: '不通過' }
    }
    const response = await apiClient.post<ApiResponse<ApprovalFlow>>(
      `/approvals/${flowId}/close`,
      comment ? { comment } : {},
    )
    return response.data.data
  },

  async resubmit(flowId: string, afterData: Record<string, any>): Promise<ApprovalFlow> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const flow = mockFlows.find((f) => f.id === flowId)
      if (!flow) throw new Error('找不到審核流程')
      return { ...flow, status: 'SUBMITTED', statusDescription: '已送出' }
    }
    const response = await apiClient.post<ApiResponse<ApprovalFlow>>(
      `/approvals/${flowId}/resubmit`,
      { afterData },
      { _skipEmptyStrip: true } as any,
    )
    return response.data.data
  },
}

export default approvalApi
