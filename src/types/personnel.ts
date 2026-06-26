// 對應後端 PersonnelResponse
export interface Personnel {
  id: string
  employeeId: string
  name: string
  organizationId: string
  organizationName: string

  position: string
  personnelType: string | null
  personnelTypeDescription: string | null
  ictPersonnelType: string | null
  ictPersonnelTypeDescription: string | null

  employmentStatus: string | null
  employmentStatusDescription: string | null

  grade: string | null
  gradeDescription: string | null

  jobSeries: string | null
  hasIctQualification: boolean | null
  gender: string | null
  genderDescription: string | null
  isDefinedIctPersonnel: boolean | null
  ictSupervisorType: string | null
  ictSupervisorTypeDescription: string | null
  hasItJobSeriesQualification: boolean | null

  qualificationCriteria: string | null
  qualificationCriteriaDescription: string | null

  transferCondition: string | null
  ictBackground: string | null
  trainingStandard: string | null
  trainingNote: string | null

  phone: string | null
  email: string | null
  taipeiPassAccount: string | null
  isIctContact: boolean | null
  startDate: string | null
  endDate: string | null

  annualTrainingAchieved: boolean | null
  annualSecurityTrainingAchieved: boolean | null

  school: string | null
  majorDegree: string | null
  note: string | null
  attachmentPath: string | null
  extraData: Record<string, any>
  status: string
  approvalStatus: string
  certificateCount: number
  trainingRecordCount: number
  createdAt: string
  updatedAt: string
}

// 對應後端 PersonnelQueryRequest
export interface PersonnelSearchParams {
  keyword?: string
  organizationId?: string

  personnelType?: string
  ictPersonnelType?: string
  status?: string
  approvalStatus?: string
  page?: number
  size?: number
  sortBy?: string
  sortDir?: string
}

// 對應後端 PersonnelCreateRequest
export interface PersonnelCreateRequest {
  employeeId: string
  name: string
  organizationId: string

  position: string
  personnelType?: string
  ictPersonnelType?: string

  employmentStatus?: string
  grade?: string
  jobSeries?: string
  hasIctQualification?: boolean
  gender?: string
  isDefinedIctPersonnel?: boolean
  ictSupervisorType?: string
  hasItJobSeriesQualification?: boolean
  qualificationCriteria?: string

  transferCondition?: string
  ictBackground?: string
  trainingStandard?: string
  trainingNote?: string

  phone?: string
  email?: string
  taipeiPassAccount?: string
  isIctContact?: boolean
  startDate?: string
  endDate?: string

  annualTrainingAchieved?: boolean
  annualSecurityTrainingAchieved?: boolean

  school?: string
  majorDegree?: string
  note?: string
  attachmentPath?: string
  extraData?: Record<string, any>
}

export interface PersonnelUpdateRequest extends Partial<PersonnelCreateRequest> {
  id: string
}

// 對應後端 BindablePersonnelResponse
export interface BindablePersonnel {
  id: string
  name: string
  employeeId: string
  bound: boolean
}

// 後端回傳的分頁格式
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}
