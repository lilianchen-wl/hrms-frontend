import type { BackendRole } from './user'

export interface UserAccount {
  id: string
  username: string
  organizationId: string
  organizationName: string
  personnelId: string | null
  personnelName: string | null
  roles: BackendRole[]
  roleDetails: { code: string; name: string; description: string }[]
  status: 'ACTIVE' | 'INACTIVE'
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

export interface UserAccountSearchParams {
  keyword?: string
  organizationId?: string
  role?: string
  page?: number
  size?: number
}

export interface CreateUserRequest {
  username: string
  password: string
  organizationId: string
  personnelId?: string | null
  roleCodes: string[]
}

export interface UpdateUserRequest {
  password?: string
  organizationId?: string
  personnelId?: string | null
  status?: 'ACTIVE' | 'INACTIVE'
}

export interface UpdateUserRolesRequest {
  roleCodes: string[]
}
