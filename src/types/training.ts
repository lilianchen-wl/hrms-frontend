import type { ApprovalStatus } from './approval'

export interface TrainingRecord {
  id: string
  personnelId: string
  personnelName: string
  trainingYear: number
  trainingName: string
  trainingType: TrainingType | null
  trainingTypeDescription: string | null
  trainingHours: number | null
  trainingDate: string | null
  trainingLocation: string | null
  trainingProvider: string | null
  isCompleted: boolean
  approvalStatus: ApprovalStatus
  createdAt: string
  updatedAt: string
}

export interface TrainingFile {
  id: string
  trainingRecordId: string
  originalName: string
  contentType: string
  fileSize: number
  downloadUrl: string
  uploadedBy: string | null
  createdAt: string
}

export interface TrainingRecordCreateRequest {
  personnelId: string
  trainingYear: number
  trainingName: string
  trainingType?: TrainingType
  trainingHours?: number
  trainingDate?: string
  trainingLocation?: string
  trainingProvider?: string
  isCompleted?: boolean
}

export interface TrainingRecordUpdateRequest {
  trainingYear?: number
  trainingName?: string
  trainingType?: TrainingType
  trainingHours?: number
  trainingDate?: string
  trainingLocation?: string
  trainingProvider?: string
  isCompleted?: boolean
}

export interface TrainingSearchParams {
  personnelId?: string
  year?: number
  trainingType?: TrainingType
  keyword?: string
  isCompleted?: boolean
  organizationId?: string
  page?: number
  size?: number
}

export interface ImportResult {
  totalRows: number
  successCount: number
  errorCount: number
  errors: string[]
}

export type TrainingType = 'SECURITY' | 'TECHNOLOGY' | 'MANAGEMENT' | 'OTHER'

export const TRAINING_TYPE_OPTIONS: { label: string; value: TrainingType }[] = [
  { label: '資安', value: 'SECURITY' },
  { label: '資通技術', value: 'TECHNOLOGY' },
  { label: '管理', value: 'MANAGEMENT' },
  { label: '其他', value: 'OTHER' },
]
