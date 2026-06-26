// 審核狀態
export type ApprovalStatus = 'DRAFT' | 'SUBMITTED' | 'REVIEWING' | 'APPROVED' | 'REJECTED' | 'CLOSED'

// 申請類型（由後端 GET /api/metadata/enums/request-type 動態取得）
export type RequestType = string

// 審核人類型（與後端 ApproverType.java 對齊；透過 /api/metadata/enums/approver-type 動態取得選項）
// 註:DESIGNATED_ROLE(指定角色)已由直接型角色取代,不再開放於審核流程設定選擇;
// 後端 enum 仍保留以相容既有資料,但 metadata API 已於 /approver-type 回應中過濾掉此值。
export type ApproverType =
  | 'DESIGNATED_USER'
  | 'UNIT_SUPERVISOR'
  | 'COORDINATOR_SUPERVISOR'
  | 'HR_MANAGER'
  | 'ORG_MANAGER'
  | 'DB_MANAGER'

// REQUEST_TYPE_OPTIONS 由 GET /api/metadata/enums/request-type 動態取得，不再硬編碼
// APPROVER_TYPE_OPTIONS 由 GET /api/metadata/enums/approver-type 動態取得，不再硬編碼

// --- 模板相關 ---

export interface TemplateStepResponse {
  id: string
  stepOrder: number
  approverType: ApproverType
  approverTypeDescription: string
  approverId: string | null
  approverName: string | null
}

export interface ApprovalTemplate {
  id: string
  organizationId: string | null
  organizationName: string
  requestType: RequestType
  requestTypeDescription: string
  isDefault: boolean
  steps: TemplateStepResponse[]
  createdAt: string
  updatedAt: string
}

export interface TemplateStepDto {
  stepOrder: number
  approverType: ApproverType
  approverId?: string
}

export interface TemplateCreateRequest {
  organizationId: string
  requestType: RequestType
  steps: TemplateStepDto[]
}

export interface TemplateUpdateRequest {
  steps: TemplateStepDto[]
}

// --- 審核流程相關 ---

export interface ApprovalStep {
  id: string
  stepOrder: number
  approverId: string
  approverName: string | null
  approverRole: string | null
  status: ApprovalStatus
  statusDescription: string
  comment: string | null
  actionAt: string | null
}

export interface ApprovalSnapshot {
  entityType: string
  entityId: string
  entityDisplayName?: string | null
  beforeData: Record<string, any> | null
  afterData: Record<string, any>
}

export interface ApprovalFlow {
  id: string
  requestId: string
  requestType: RequestType
  requestTypeDescription: string
  organizationId: string
  organizationName: string
  applicantId: string
  applicantName: string | null
  currentStep: number
  totalSteps: number
  status: ApprovalStatus
  statusDescription: string
  submittedAt: string
  completedAt: string | null
  steps: ApprovalStep[]
  snapshot: ApprovalSnapshot
}

export interface ApprovalSubmitRequest {
  organizationId: string
  requestType: RequestType
  entityType: string
  entityId: string
  afterData: Record<string, any>
}

export interface RejectRequest {
  comment: string
}

// --- 審核人預覽 ---

export type ApproverPreviewReason =
  | 'NO_SUPERVISOR'
  | 'NO_COORDINATOR'
  | 'NO_ROLE_HOLDER'
  | 'NO_DESIGNATED_USER'
  | 'INVALID_ROLE'

export interface ResolvedApproverPreview {
  resolved: boolean
  userId?: string
  username?: string
  displayName?: string
  organizationId?: string
  organizationName?: string
  reason?: ApproverPreviewReason
  message?: string
}
