<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { NAlert, NButton } from 'naive-ui'
  import RoleBasedDashboard from '@/components/dashboard/RoleBasedDashboard.vue'
  import reportsApi, { type ReportReviewStatus } from '@/api/reports'
  import { useNotification } from '@/composables/useNotification'
  import { useUserStore } from '@/stores/user'

  const notification = useNotification()
  const userStore = useUserStore()

  // 活動 Banner 僅資通人力作業管理者（HR_MANAGER）需要。
  const showActivityBanner = computed(
    () => userStore.backendRoles.includes('HR_MANAGER')
  )

  const activityStatus = ref<ReportReviewStatus | null>(null)
  const isMarkingReviewed = ref(false)

  const activityBannerText = computed(() => {
    const status = activityStatus.value
    if (!status) return ''
    if (!status.lastActiveAt) {
      return `尚無活動紀錄，請按下「完成更新或檢視」以建立第一筆紀錄（活動週期 ${status.thresholdDays} 天）`
    }
    const formatted = formatDateTime(status.lastActiveAt)
    const days = status.daysSinceLastActive ?? 0
    if (status.overdue) {
      return `您已 ${days} 天未操作系統（最近更新時間：${formatted}），超過 ${status.thresholdDays} 天活動週期，請按下「完成更新或檢視」`
    }
    return `最近更新時間：${formatted}（${days} 天前），下次活動週期 ${status.thresholdDays} 天內`
  })

  function formatDateTime(value: string | null): string {
    if (!value) return '—'
    // 後端（Cloud Run JVM TZ=UTC）的 LocalDateTime 序列化為 UTC 牆鐘但無 TZ 尾綴；
    // 補上 'Z' 視為 UTC 後再以 timeZone: 'Asia/Taipei' 格式化，確保任何瀏覽器 TZ 下都顯示 +08。
    const iso = /[Z+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  async function loadActivityStatus() {
    try {
      activityStatus.value = await reportsApi.getReviewStatus()
    } catch (error) {
      console.error('Failed to load activity status:', error)
    }
  }

  async function markReviewed() {
    if (isMarkingReviewed.value) return
    isMarkingReviewed.value = true
    try {
      await reportsApi.markReviewed()
      await loadActivityStatus()
      notification.success('已記錄本次活動')
    } catch (error) {
      console.error('Failed to mark reviewed:', error)
      notification.error('記錄失敗，請稍後再試')
    } finally {
      isMarkingReviewed.value = false
    }
  }

  onMounted(() => {
    if (showActivityBanner.value) {
      loadActivityStatus()
    }
  })
</script>

<template>
  <div class="dashboard-page">
    <!-- User Activity Banner (僅 HR_MANAGER) -->
    <NAlert
      v-if="showActivityBanner && activityStatus"
      :type="activityStatus.overdue ? 'warning' : 'info'"
      :show-icon="true"
      class="mb-6"
    >
      <div class="activity-banner">
        <span class="activity-banner__text">{{ activityBannerText }}</span>
        <NButton
          type="primary"
          size="small"
          :loading="isMarkingReviewed"
          @click="markReviewed"
        >
          完成更新或檢視
        </NButton>
      </div>
    </NAlert>

    <!-- 依角色呈現儀表板面板 -->
    <RoleBasedDashboard />
  </div>
</template>

<style scoped>
  .activity-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .activity-banner__text {
    flex: 1;
    min-width: 0;
  }
</style>
