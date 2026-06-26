import type { LoginResponse, User } from '@/types/user'

export const mockUsers: Record<string, { password: string; user: User }> = {
  admin: {
    password: 'admin123',
    user: {
      id: '1',
      username: 'admin',
      name: '系統管理員',
      organizationId: '1',
      organizationName: '臺北市政府資訊局',
      personnelId: '1',
      roles: ['DB_MANAGER', 'HR_MANAGER', 'ORG_MANAGER'],
    },
  },
  manager: {
    password: 'manager123',
    user: {
      id: '2',
      username: 'manager',
      name: '單位主管',
      organizationId: '1',
      organizationName: '臺北市政府資訊局',
      personnelId: '2',
      roles: ['HR_MANAGER'],
    },
  },
  user: {
    password: 'user123',
    user: {
      id: '3',
      username: 'user',
      name: '一般使用者',
      organizationId: '1',
      organizationName: '臺北市政府資訊局',
      personnelId: '3',
      roles: ['GENERAL_USER'],
    },
  },
}

export function mockLogin(username: string, password: string): LoginResponse | null {
  const userRecord = mockUsers[username]
  if (userRecord && userRecord.password === password) {
    return {
      accessToken: `mock-jwt-token-${username}-${Date.now()}`,
      refreshToken: `mock-refresh-token-${username}-${Date.now()}`,
      expiresIn: 3600,
      tokenType: 'Bearer',
      user: userRecord.user,
    }
  }
  return null
}

export function mockRefreshToken(refreshToken: string): LoginResponse | null {
  // Extract username from refresh token for mock
  const match = refreshToken.match(/mock-refresh-token-(\w+)-/)
  if (match && match[1]) {
    const username = match[1]
    const userRecord = mockUsers[username]
    if (userRecord) {
      return {
        accessToken: `mock-jwt-token-${username}-${Date.now()}`,
        refreshToken: `mock-refresh-token-${username}-${Date.now()}`,
        expiresIn: 3600,
        tokenType: 'Bearer',
        user: userRecord.user,
      }
    }
  }
  return null
}
