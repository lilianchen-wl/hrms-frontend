// P3-11 CSV 匯入批次型別

export type ImportBatchStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'APPLIED'
  | 'FAILED'

export type ImportTargetTable = 'PERSONNEL' | 'ORGANIZATION'

export interface ImportBatch {
  id: string
  target_table: ImportTargetTable
  submitted_by: string
  file_name: string | null
  row_count: number
  change_count: number
  status: ImportBatchStatus
  approval_flow_id: string | null
  error_message: string | null
  created_at: string
  applied_at: string | null
}

export interface ImportBatchChange {
  id: string
  batch_id: string
  target_id: string
  row_number: number
  field_key: string
  old_value: string | null
  new_value: string | null
  has_conflict: boolean
  conflict_value: string | null
}

export interface ImportBatchApproveRequest {
  force_approve?: boolean
}

export interface ImportBatchRejectRequest {
  reason?: string
}
