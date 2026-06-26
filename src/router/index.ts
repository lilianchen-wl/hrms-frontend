import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false, title: '登入' },
  },
  {
    path: '/sso',
    name: 'SsoCallback',
    component: () => import('@/views/SsoCallback.vue'),
    meta: { requiresAuth: false, title: 'SSO 登入中' },
  },
  {
    path: '/',
    component: () => import('@/components/layout/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '儀表板', icon: 'home' },
      },
      {
        path: 'personnel',
        name: 'Personnel',
        component: () => import('@/views/Personnel.vue'),
        meta: { title: '人員管理', icon: 'people', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'organizations',
        name: 'OrganizationManagement',
        component: () => import('@/views/OrganizationManagement.vue'),
        meta: { title: '機關管理', icon: 'business', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'certificates',
        name: 'CertificateManagement',
        component: () => import('@/views/CertificateManagement.vue'),
        meta: { title: '證照管理', icon: 'ribbon', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'training',
        name: 'TrainingManagement',
        component: () => import('@/views/TrainingManagement.vue'),
        meta: { title: '職能訓練', icon: 'school', roles: ['ADMIN', 'MANAGER', 'USER'] },
      },
      {
        path: 'approval-templates',
        name: 'ApprovalTemplateManagement',
        component: () => import('@/views/ApprovalTemplateManagement.vue'),
        meta: { title: '審核流程設定', icon: 'git-branch', roles: ['ADMIN'] },
      },
      {
        path: 'pending-tasks',
        name: 'PendingTasks',
        component: () => import('@/views/PendingTasks.vue'),
        meta: { title: '待處理工作', icon: 'clipboard' },
      },
      {
        path: 'field-management/personnel',
        name: 'PersonnelFieldManagement',
        component: () => import('@/views/FieldManagement.vue'),
        props: { tableName: 'personnel' },
        meta: { title: '人員欄位管理', icon: 'settings', roles: ['ADMIN'] },
      },
      {
        path: 'field-management/organization',
        name: 'OrganizationFieldManagement',
        component: () => import('@/views/FieldManagement.vue'),
        props: { tableName: 'organizations' },
        meta: { title: '機關欄位管理', icon: 'settings', roles: ['ADMIN'] },
      },
      {
        path: 'my-profile',
        name: 'MyProfile',
        component: () => import('@/views/MyProfile.vue'),
        meta: { title: '我的資料', icon: 'person' },
      },
      {
        path: 'activity-history',
        name: 'ActivityHistory',
        component: () => import('@/views/ActivityHistory.vue'),
        meta: { title: '我的活動紀錄', icon: 'time', backendRoles: ['HR_MANAGER'] },
      },
      {
        path: 'user-management',
        name: 'UserManagement',
        component: () => import('@/views/UserManagement.vue'),
        meta: { title: '帳號管理', icon: 'key', roles: ['ADMIN'] },
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/Settings.vue'),
        meta: { title: '系統設定', icon: 'cog', roles: ['ADMIN'] },
      },
      // P3-19 通知中心（任意 user）
      {
        path: 'notifications',
        name: 'NotificationCenter',
        component: () => import('@/views/NotificationCenter.vue'),
        meta: { title: '通知中心', icon: 'notifications' },
      },
      // P3-18 通知設定管理（DB_MANAGER）
      {
        path: 'notification-campaigns',
        name: 'NotificationCampaignManagement',
        component: () => import('@/views/NotificationCampaignManagement.vue'),
        meta: { title: '通知設定管理', icon: 'megaphone', backendRoles: ['DB_MANAGER'] },
      },
      // P3-19 未完成案件檢測（DB_MANAGER）
      {
        path: 'pending-cases',
        name: 'PendingCases',
        component: () => import('@/views/PendingCases.vue'),
        meta: { title: '未完成案件檢測', icon: 'alert-circle', backendRoles: ['DB_MANAGER'] },
      },
      // P3-11 CSV 匯入批次（HR_MANAGER / DB_MANAGER）
      {
        path: 'import-batches',
        name: 'ImportBatchList',
        component: () => import('@/views/ImportBatchList.vue'),
        meta: { title: 'CSV 匯入批次', icon: 'cloud-upload', backendRoles: ['HR_MANAGER', 'DB_MANAGER'] },
      },
      {
        path: 'import-batches/:id',
        name: 'ImportBatchReview',
        component: () => import('@/views/ImportBatchReview.vue'),
        meta: { title: '匯入批次審核', icon: 'cloud-upload', backendRoles: ['HR_MANAGER', 'DB_MANAGER'] },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Navigation guard
router.beforeEach((to, _from, next) => {
  // ★ 最先檢查：?jwt= 攔截到 SsoCallback（支援 TaipeiON SSO redirect 至任意路徑）
  if (to.query.jwt && to.name !== 'SsoCallback') {
    next({ name: 'SsoCallback', query: { jwt: to.query.jwt as string } })
    return
  }

  const userStore = useUserStore()

  // Initialize user from storage if not already done
  if (!userStore.user && userStore.token) {
    userStore.initUserFromStorage()
  }

  const isLoggedIn = userStore.isLoggedIn
  const requiresAuth = to.meta.requiresAuth !== false
  const requiredRoles = to.meta.roles as string[] | undefined

  // Redirect to dashboard if logged in and trying to access login
  if (to.name === 'Login' && isLoggedIn) {
    next({ name: 'Dashboard' })
    return
  }

  // Check authentication
  if (requiresAuth && !isLoggedIn) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }

  // Check role-based access
  if (requiredRoles && requiredRoles.length > 0 && isLoggedIn) {
    const userRole = userStore.userRole
    if (userRole && !requiredRoles.includes(userRole)) {
      next({ name: 'Dashboard' })
      return
    }
  }

  // Check backend-role-based access (細粒度，與 userRole 的 ADMIN/MANAGER/USER 收斂不同)
  const requiredBackendRoles = to.meta.backendRoles as string[] | undefined
  if (requiredBackendRoles && requiredBackendRoles.length > 0 && isLoggedIn) {
    const hasBackendRole = userStore.backendRoles.some((r) => requiredBackendRoles.includes(r))
    if (!hasBackendRole) {
      next({ name: 'Dashboard' })
      return
    }
  }

  // Update document title
  const appTitle = import.meta.env.VITE_APP_TITLE || '資通人力管理系統'
  document.title = to.meta.title ? `${to.meta.title} - ${appTitle}` : appTitle

  next()
})

export default router
