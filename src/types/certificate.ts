import type { PageResponse } from '@/types/personnel'

// 對應後端 CertificateResponse
export interface Certificate {
  id: string
  personnelId: string
  personnelName: string
  certificateType: string
  certificateTypeDescription: string
  certificateName: string
  issuingAuthority: string | null
  certificateNumber: string | null
  issueDate: string | null
  expiryDate: string | null
  filePath: string | null
  status: string
  statusDescription: string
  approvalStatus: string
  createdAt: string
  updatedAt: string
  expired: boolean
  expiringSoon: boolean
  daysUntilExpiry: number
}

// 對應後端 CertificateFileResponse
export interface CertificateFile {
  id: string
  certificateId: string
  originalName: string
  contentType: string
  fileSize: number
  downloadUrl: string
  uploadedBy: string
  createdAt: string
}

// 對應後端 CertificateCreateRequest
export interface CertificateCreateRequest {
  personnelId: string
  certificateType: string
  certificateName: string
  issuingAuthority?: string
  certificateNumber?: string
  issueDate?: string
  expiryDate?: string
}

// 對應後端 CertificateUpdateRequest
export interface CertificateUpdateRequest {
  certificateType?: string
  certificateName?: string
  issuingAuthority?: string
  certificateNumber?: string
  issueDate?: string
  expiryDate?: string
}

export interface CertificateSearchParams {
  keyword?: string
  organizationId?: string
  certificateType?: string
  page?: number
  size?: number
  sortBy?: string
  sortDir?: string
}

// 證照類型選項（對應後端 CertificateType enum）
export const CERTIFICATE_TYPE_OPTIONS = [
  { label: 'CEH (Certified Ethical Hacker)', value: 'CEH' },
  { label: 'CISSP (Certified Information Systems Security Professional)', value: 'CISSP' },
  { label: 'ISO 27001 Lead Auditor/Implementer', value: 'ISO_27001' },
  { label: 'PMP (Project Management Professional)', value: 'PMP' },
  { label: 'CISA (Certified Information Systems Auditor)', value: 'CISA' },
  { label: 'CISM (Certified Information Security Manager)', value: 'CISM' },
  { label: 'AWS Certified', value: 'AWS' },
  { label: 'GCP Certified', value: 'GCP' },
  { label: 'Azure Certified', value: 'AZURE' },
  { label: '其他', value: 'OTHER' },
]

export type { PageResponse }
