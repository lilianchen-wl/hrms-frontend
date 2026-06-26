// 後端角色列舉
export type BackendRole =
  | 'DB_MANAGER'
  | 'HR_MANAGER'
  | 'ORG_MANAGER'
  | 'HR_VIEWER'
  | 'GENERAL_USER'

// 前端存取層級（用於路由守衛）
export type UserRole = 'ADMIN' | 'MANAGER' | 'USER'

export interface User {
  id: string
  username: string
  name: string | null
  organizationId: string
  organizationName: string
  personnelId: string | null
  roles: BackendRole[]
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
  tokenType: string
  user: User
}

export interface UserProfile {
  id: string
  username: string
  personnelId: string | null
  personnelName: string | null
  organizationId: string
  organizationName: string
  roles: BackendRole[]
  lastLoginAt: string | null
  status: string
  createdAt: string
  updatedAt: string
}

export const ROLE_LABEL_MAP: Record<BackendRole, { label: string; type: 'success' | 'info' | 'warning' | 'error' | 'default' }> = {
  GENERAL_USER: { label: '一般使用者', type: 'default' },
  HR_MANAGER: { label: '資通人力作業管理者', type: 'info' },
  ORG_MANAGER: { label: '機關管理者', type: 'warning' },
  HR_VIEWER: { label: '資通人力作業檢視者', type: 'success' },
  DB_MANAGER: { label: '資料庫管理者', type: 'error' },
}
