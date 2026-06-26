import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type {
  Certificate,
  CertificateFile,
  CertificateCreateRequest,
  CertificateUpdateRequest,
  CertificateSearchParams,
  PageResponse,
} from '@/types/certificate'

// ===== Mock Data =====

const mockCertificates: Certificate[] = [
  {
    id: 'mock-cert-1',
    personnelId: 'mock-1',
    personnelName: '王小明',
    certificateType: 'CISSP',
    certificateTypeDescription: 'CISSP (Certified Information Systems Security Professional)',
    certificateName: 'CISSP 資訊安全專業認證',
    issuingAuthority: '(ISC)²',
    certificateNumber: 'CISSP-2024-001',
    issueDate: '2024-06-15',
    expiryDate: '2027-06-15',
    filePath: null,
    status: 'VALID',
    statusDescription: '有效',
    approvalStatus: 'APPROVED',
    createdAt: '2024-06-20T10:00:00',
    updatedAt: '2024-06-20T10:00:00',
    expired: false,
    expiringSoon: false,
    daysUntilExpiry: 450,
  },
  {
    id: 'mock-cert-2',
    personnelId: 'mock-2',
    personnelName: '李大華',
    certificateType: 'PMP',
    certificateTypeDescription: 'PMP (Project Management Professional)',
    certificateName: 'PMP 專案管理專業認證',
    issuingAuthority: 'PMI',
    certificateNumber: 'PMP-2023-042',
    issueDate: '2023-03-10',
    expiryDate: '2026-03-10',
    filePath: null,
    status: 'VALID',
    statusDescription: '有效',
    approvalStatus: 'DRAFT',
    createdAt: '2023-03-15T14:30:00',
    updatedAt: '2023-03-15T14:30:00',
    expired: false,
    expiringSoon: true,
    daysUntilExpiry: 10,
  },
]

const mockFiles: CertificateFile[] = [
  {
    id: 'mock-file-1',
    certificateId: 'mock-cert-1',
    originalName: 'cissp-certificate.pdf',
    contentType: 'application/pdf',
    fileSize: 524288,
    downloadUrl: '/api/certificates/mock-cert-1/files/mock-file-1/download',
    uploadedBy: 'admin',
    createdAt: '2024-06-20T10:05:00',
  },
]

function getMockCertificateList(params?: CertificateSearchParams): PageResponse<Certificate> {
  const page = params?.page ?? 0
  const size = params?.size ?? 20
  return {
    content: mockCertificates,
    page,
    size,
    totalElements: mockCertificates.length,
    totalPages: 1,
    first: true,
    last: true,
  }
}

// ===== API =====

export const certificateApi = {
  // --- CRUD ---

  async getList(params?: CertificateSearchParams): Promise<PageResponse<Certificate>> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return getMockCertificateList(params)
    }
    const response = await apiClient.get<ApiResponse<PageResponse<Certificate>>>('/certificates', {
      params,
    })
    return response.data.data
  },

  async getById(id: string): Promise<Certificate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const cert = mockCertificates.find((c) => c.id === id)
      if (cert) return cert
      throw new Error('找不到證照資料')
    }
    const response = await apiClient.get<ApiResponse<Certificate>>(`/certificates/${id}`)
    return response.data.data
  },

  async create(data: CertificateCreateRequest): Promise<Certificate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const newCert: Certificate = {
        id: `mock-${Date.now()}`,
        personnelId: data.personnelId,
        personnelName: '模擬人員',
        certificateType: data.certificateType,
        certificateTypeDescription: data.certificateType,
        certificateName: data.certificateName,
        issuingAuthority: data.issuingAuthority ?? null,
        certificateNumber: data.certificateNumber ?? null,
        issueDate: data.issueDate ?? null,
        expiryDate: data.expiryDate ?? null,
        filePath: null,
        status: 'VALID',
        statusDescription: '有效',
        approvalStatus: 'DRAFT',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        expired: false,
        expiringSoon: false,
        daysUntilExpiry: 365,
      }
      return newCert
    }
    const response = await apiClient.post<ApiResponse<Certificate>>('/certificates', data)
    return response.data.data
  },

  async update(id: string, data: CertificateUpdateRequest): Promise<Certificate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const cert = mockCertificates.find((c) => c.id === id)
      if (!cert) throw new Error('找不到證照資料')
      return { ...cert, ...data, updatedAt: new Date().toISOString() } as Certificate
    }
    const response = await apiClient.put<ApiResponse<Certificate>>(`/certificates/${id}`, data)
    return response.data.data
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    await apiClient.delete(`/certificates/${id}`)
  },

  async submit(id: string): Promise<Certificate> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const cert = mockCertificates.find((c) => c.id === id)
      if (!cert) throw new Error('找不到證照資料')
      return { ...cert, approvalStatus: 'SUBMITTED' }
    }
    const response = await apiClient.post<ApiResponse<Certificate>>(`/certificates/${id}/submit`)
    return response.data.data
  },

  async getExpiring(days: number = 30): Promise<Certificate[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return mockCertificates.filter((c) => c.expiringSoon)
    }
    const response = await apiClient.get<ApiResponse<Certificate[]>>('/certificates/expiring', {
      params: { days },
    })
    return response.data.data
  },

  async getExpired(): Promise<Certificate[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return mockCertificates.filter((c) => c.expired)
    }
    const response = await apiClient.get<ApiResponse<Certificate[]>>('/certificates/expired')
    return response.data.data
  },

  // --- 檔案管理 ---

  async uploadFile(certificateId: string, file: File): Promise<CertificateFile> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 800))
      return {
        id: `mock-file-${Date.now()}`,
        certificateId,
        originalName: file.name,
        contentType: 'application/pdf',
        fileSize: file.size,
        downloadUrl: `/api/certificates/${certificateId}/files/mock-${Date.now()}/download`,
        uploadedBy: 'admin',
        createdAt: new Date().toISOString(),
      }
    }
    const formData = new FormData()
    formData.append('file', file)
    const response = await apiClient.post<ApiResponse<CertificateFile>>(
      `/certificates/${certificateId}/files`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data.data
  },

  async listFiles(certificateId: string): Promise<CertificateFile[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return mockFiles.filter((f) => f.certificateId === certificateId)
    }
    const response = await apiClient.get<ApiResponse<CertificateFile[]>>(
      `/certificates/${certificateId}/files`,
    )
    return response.data.data
  },

  async downloadFile(certificateId: string, fileId: string): Promise<Blob> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return new Blob(['mock pdf content'], { type: 'application/pdf' })
    }
    const response = await apiClient.get(
      `/certificates/${certificateId}/files/${fileId}/download`,
      { responseType: 'blob' },
    )
    return response.data as Blob
  },

  async deleteFile(certificateId: string, fileId: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    await apiClient.delete(`/certificates/${certificateId}/files/${fileId}`)
  },
}

export default certificateApi
