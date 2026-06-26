export interface DashboardStats {
  totalPersonnel: number
  activePersonnel: number
  trainingCompletionRate: number
  pendingApprovals: number
  expiredCertificates: number
  upcomingExpirations: number
}

export interface DepartmentDistribution {
  name: string
  value: number
}

export interface TrainingTrend {
  month: string
  completed: number
  enrolled: number
}

export interface PendingItem {
  id: string
  type: 'CERTIFICATE_VERIFICATION' | 'TRAINING_APPROVAL' | 'PROFILE_UPDATE'
  title: string
  description: string
  requestedBy: string
  requestedAt: string
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
}

export const mockDashboardStats: DashboardStats = {
  totalPersonnel: 156,
  activePersonnel: 148,
  trainingCompletionRate: 78.5,
  pendingApprovals: 12,
  expiredCertificates: 8,
  upcomingExpirations: 15,
}

export const mockDepartmentDistribution: DepartmentDistribution[] = [
  { name: '系統開發科', value: 42 },
  { name: '系統維運科', value: 38 },
  { name: '資安管理科', value: 28 },
  { name: '行政管理科', value: 25 },
  { name: '資料治理科', value: 23 },
]

export const mockTrainingTrends: TrainingTrend[] = [
  { month: '2024-07', completed: 45, enrolled: 52 },
  { month: '2024-08', completed: 38, enrolled: 48 },
  { month: '2024-09', completed: 52, enrolled: 60 },
  { month: '2024-10', completed: 48, enrolled: 55 },
  { month: '2024-11', completed: 55, enrolled: 62 },
  { month: '2024-12', completed: 42, enrolled: 50 },
]

export const mockPendingItems: PendingItem[] = [
  {
    id: '1',
    type: 'CERTIFICATE_VERIFICATION',
    title: '證照驗證待審核',
    description: '李美玲 - AWS Solutions Architect 證照驗證申請',
    requestedBy: '李美玲',
    requestedAt: '2024-12-01T09:30:00Z',
    priority: 'HIGH',
  },
  {
    id: '2',
    type: 'TRAINING_APPROVAL',
    title: '訓練申請待審核',
    description: '陳小華 - Docker & Kubernetes 進階課程報名申請',
    requestedBy: '陳小華',
    requestedAt: '2024-12-01T10:15:00Z',
    priority: 'MEDIUM',
  },
  {
    id: '3',
    type: 'PROFILE_UPDATE',
    title: '資料異動待審核',
    description: '張建國 - 聯絡電話變更申請',
    requestedBy: '張建國',
    requestedAt: '2024-12-01T11:00:00Z',
    priority: 'LOW',
  },
  {
    id: '4',
    type: 'CERTIFICATE_VERIFICATION',
    title: '證照驗證待審核',
    description: '林志明 - CEH 證照續證驗證申請',
    requestedBy: '林志明',
    requestedAt: '2024-12-01T14:20:00Z',
    priority: 'HIGH',
  },
]

export function getDashboardStats(): DashboardStats {
  return mockDashboardStats
}

export function getDepartmentDistribution(): DepartmentDistribution[] {
  return mockDepartmentDistribution
}

export function getTrainingTrends(): TrainingTrend[] {
  return mockTrainingTrends
}

export function getPendingItems(): PendingItem[] {
  return mockPendingItems
}

// ============================================================
// 角色化儀表板:以下為後端 add-role-based-dashboard change 新增端點的型別與 mock
// ============================================================

export interface IctStaffCountByOrganization {
  organizationId: string
  organizationName: string
  ictSupervisorCount: number
  ictBusinessStaffCount: number
  securitySpecialistCount: number
  totalCount: number
}

export interface TrainingCompletionByOrganization {
  organizationId: string
  organizationName: string
  completedCount: number
  totalIctPersonnelCount: number
  completionRate: number
}

export interface PendingItemsCount {
  count: number
}

export const mockIctStaffByOrganization: IctStaffCountByOrganization[] = [
  {
    organizationId: 'org-001',
    organizationName: '資訊局',
    ictSupervisorCount: 2,
    ictBusinessStaffCount: 18,
    securitySpecialistCount: 4,
    totalCount: 24,
  },
  {
    organizationId: 'org-002',
    organizationName: '秘書處',
    ictSupervisorCount: 1,
    ictBusinessStaffCount: 6,
    securitySpecialistCount: 1,
    totalCount: 8,
  },
  {
    organizationId: 'org-003',
    organizationName: '教育局',
    ictSupervisorCount: 1,
    ictBusinessStaffCount: 12,
    securitySpecialistCount: 2,
    totalCount: 15,
  },
]

export const mockTrainingCompletionByOrganization: TrainingCompletionByOrganization[] = [
  { organizationId: 'org-004', organizationName: '交通局', completedCount: 2, totalIctPersonnelCount: 10, completionRate: 20.0 },
  { organizationId: 'org-005', organizationName: '文化局', completedCount: 4, totalIctPersonnelCount: 12, completionRate: 33.33 },
  { organizationId: 'org-002', organizationName: '秘書處', completedCount: 4, totalIctPersonnelCount: 8, completionRate: 50.0 },
  { organizationId: 'org-003', organizationName: '教育局', completedCount: 9, totalIctPersonnelCount: 15, completionRate: 60.0 },
  { organizationId: 'org-001', organizationName: '資訊局', completedCount: 20, totalIctPersonnelCount: 24, completionRate: 83.33 },
]

export const mockPendingItemsCount: PendingItemsCount = { count: 12 }

export function getIctStaffByOrganization(): IctStaffCountByOrganization[] {
  return mockIctStaffByOrganization
}

export function getTrainingCompletionByOrganization(params?: {
  year?: number
  sort?: 'ASC' | 'DESC'
  limit?: number
}): TrainingCompletionByOrganization[] {
  const sort = params?.sort ?? 'ASC'
  const limit = params?.limit ?? 10
  const sorted = [...mockTrainingCompletionByOrganization].sort((a, b) =>
    sort === 'ASC' ? a.completionRate - b.completionRate : b.completionRate - a.completionRate
  )
  return sorted.slice(0, limit)
}

export function getPendingItemsCount(): PendingItemsCount {
  return mockPendingItemsCount
}
