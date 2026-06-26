import type { BackendRole } from '@/types/user'

// 欄位類型枚舉
export type FieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'NUMBER'
  | 'DATE'
  | 'DATETIME'
  | 'SELECT'
  | 'MULTI_SELECT'
  | 'RADIO'
  | 'CHECKBOX'
  | 'FILE'
  | 'IMAGE'
  | 'PHONE'
  | 'EMAIL'
  | 'BOOLEAN'

// 對應後端 FieldDefinitionResponse
export interface FieldDefinition {
  id: string
  tableName: string
  fieldKey: string
  fieldName: string
  fieldType: FieldType
  fieldCategory: string
  description?: string
  isRequired: boolean
  isVisible: boolean
  isEditable: boolean
  requiresApproval: boolean
  isDynamic: boolean
  defaultValue?: string
  validationRule?: string
  options?: string          // 後端以 JSON 字串儲存
  viewRoles?: string
  editRoles?: string
  sortOrder: number
  status: 'ACTIVE' | 'INACTIVE'
  deactivatedAt?: string
  deactivatedBy?: string
  deactivationReason?: string
  createdAt: string
  updatedAt: string
}

// 欄位選項（用於 SELECT 類型）
export interface FieldOption {
  value: string
  label: string
  isDefault?: boolean
  order?: number
}

// 解析 options JSON
export function parseFieldOptions(optionsJson?: string): FieldOption[] {
  if (!optionsJson) return []
  try {
    return JSON.parse(optionsJson)
  } catch {
    return []
  }
}

// 解析 validationRule JSON
export interface ValidationRule {
  min?: number
  max?: number
  minLength?: number
  maxLength?: number
  pattern?: string
  message?: string
}

export function parseValidationRule(ruleJson?: string): ValidationRule | null {
  if (!ruleJson) return null
  try {
    return JSON.parse(ruleJson)
  } catch {
    return null
  }
}

// 將逗號分隔的角色字串解析為 BackendRole[]
export function parseRoles(rolesStr?: string): BackendRole[] {
  if (!rolesStr || !rolesStr.trim() || rolesStr.trim() === '[]') return []
  return rolesStr
    .split(',')
    .map((r) => r.trim())
    .filter((r): r is BackendRole => r.length > 0) as BackendRole[]
}

// 新增欄位請求
export interface FieldCreateRequest {
  tableName: string
  fieldKey: string
  fieldName: string
  fieldType: string
  fieldCategory?: string
  description?: string
  isRequired?: boolean
  isVisible?: boolean
  isEditable?: boolean
  requiresApproval?: boolean
  isDynamic?: boolean
  defaultValue?: string
  validationRule?: string
  options?: string
  viewRoles?: string
  editRoles?: string
  sortOrder?: number
}

// 更新欄位請求
export interface FieldUpdateRequest extends Partial<FieldCreateRequest> {
  id: string
}
