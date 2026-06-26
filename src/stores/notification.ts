import { defineStore } from 'pinia'
import { ref } from 'vue'
import notificationApi from '@/api/notification'
import type {
  NotificationCampaign,
  MyNotification,
  GroupedPendingCaseResponse,
  CreateNotificationCampaignRequest,
  UpdateNotificationCampaignRequest,
} from '@/types/notification'

export const useNotificationStore = defineStore('notification', () => {
  // ===== State =====
  const myNotifications = ref<MyNotification[]>([])
  const myNotifPage = ref(1)
  const myNotifSize = ref(20)
  const myNotifTotal = ref(0)
  const unreadCount = ref(0)
  const isMyLoading = ref(false)

  const campaigns = ref<NotificationCampaign[]>([])
  const campaignTotal = ref(0)
  const isCampaignsLoading = ref(false)

  const pendingCases = ref<GroupedPendingCaseResponse | null>(null)
  const isPendingLoading = ref(false)

  // ===== My notifications =====

  async function fetchMyNotifications(page = 1, size = 20) {
    isMyLoading.value = true
    try {
      const result = await notificationApi.listMyNotifications({ page: page - 1, size })
      myNotifications.value = result.content
      myNotifTotal.value = result.totalElements
      myNotifPage.value = page
      myNotifSize.value = size
    } finally {
      isMyLoading.value = false
    }
  }

  async function fetchUnreadCount() {
    unreadCount.value = await notificationApi.getUnreadCount()
  }

  async function markViewed(id: string) {
    await notificationApi.markViewed(id)
    // 樂觀更新本地狀態
    const notif = myNotifications.value.find((n) => n.id === id)
    if (notif && !notif.is_read) {
      notif.is_read = true
      notif.read_at = new Date().toISOString()
    }
    if (unreadCount.value > 0) unreadCount.value -= 1
  }

  // ===== Campaign 管理 =====

  async function fetchCampaigns(page = 1, size = 20) {
    isCampaignsLoading.value = true
    try {
      const result = await notificationApi.listCampaigns({ page: page - 1, size })
      campaigns.value = result.content
      campaignTotal.value = result.totalElements
    } finally {
      isCampaignsLoading.value = false
    }
  }

  async function createCampaign(data: CreateNotificationCampaignRequest) {
    const created = await notificationApi.createCampaign(data)
    campaigns.value.unshift(created)
    return created
  }

  async function updateCampaign(id: string, data: UpdateNotificationCampaignRequest) {
    const updated = await notificationApi.updateCampaign(id, data)
    const idx = campaigns.value.findIndex((c) => c.id === id)
    if (idx >= 0) campaigns.value[idx] = updated
    return updated
  }

  async function cancelCampaign(id: string) {
    await notificationApi.cancelCampaign(id)
    const c = campaigns.value.find((x) => x.id === id)
    if (c) c.status = 'CANCELLED'
  }

  async function resendCampaign(id: string) {
    return notificationApi.resendCampaign(id)
  }

  // ===== 未完成案件 =====

  async function fetchPendingCases() {
    isPendingLoading.value = true
    try {
      pendingCases.value = await notificationApi.listPendingCases()
    } finally {
      isPendingLoading.value = false
    }
  }

  async function remindPendingCase(flowId: string) {
    return notificationApi.remindPendingCase(flowId)
  }

  return {
    // State
    myNotifications,
    myNotifPage,
    myNotifSize,
    myNotifTotal,
    unreadCount,
    isMyLoading,
    campaigns,
    campaignTotal,
    isCampaignsLoading,
    pendingCases,
    isPendingLoading,

    // Actions
    fetchMyNotifications,
    fetchUnreadCount,
    markViewed,
    fetchCampaigns,
    createCampaign,
    updateCampaign,
    cancelCampaign,
    resendCampaign,
    fetchPendingCases,
    remindPendingCase,
  }
})
