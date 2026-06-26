export interface Organization {
  id: string
  code: string
  name: string
  shortName: string | null
  parentId: string | null
  parentName: string | null
  orgType: string
  orgTypeDescription: string | null

  orgLevel: string | null
  orgLevelDescription: string | null

  securityLevel: string | null
  securityLevelDescription: string | null

  isCoordinator: boolean
  coordinatedOrganizationIds?: string[]
  isCoordinatedByOther?: boolean
  coordinatorId?: string | null
  coordinatorName?: string | null
  staffSize: number | null
  totalStaffSize?: number
  requiredIctStaff?: number
  requiredSecurityStaff?: number

  requiredOrgType: string | null
  requiredOrgTypeDescription: string | null

  currentInfoUnitType: string | null
  currentInfoUnitTypeDescription: string | null

  primaryDeptName: string | null

  address: string | null
  phone: string | null
  fax: string | null
  email: string | null
  status: string
  personnelCount: number
  children?: Organization[]
  extraData?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface OrganizationCreateRequest {
  code: string
  name: string
  shortName?: string | null
  parentId?: string | null

  orgLevel?: string | null
  securityLevel?: string | null
  isCoordinator?: boolean
  coordinatedOrganizationIds?: string[]
  staffSize?: number | null
  requiredOrgType?: string | null
  currentInfoUnitType?: string | null
  primaryDeptName?: string | null

  address?: string | null
  phone?: string | null
  fax?: string | null
  email?: string | null
  extraData?: Record<string, any>
}

export interface OrganizationSearchParams {
  keyword?: string
  parentId?: string
  org_type?: string
  status?: string
  page?: number
  size?: number
  sortBy?: string
  sortDir?: string
}

export interface OrganizationUpdateRequest {
  id: string
  name?: string
  shortName?: string | null

  orgLevel?: string | null
  securityLevel?: string | null
  isCoordinator?: boolean
  coordinatedOrganizationIds?: string[]
  staffSize?: number | null
  requiredOrgType?: string | null
  currentInfoUnitType?: string | null
  primaryDeptName?: string | null

  address?: string | null
  phone?: string | null
  fax?: string | null
  email?: string | null
  extraData?: Record<string, any>
}
