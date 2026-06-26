<script setup lang="ts">
  import { computed, h, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import {
    NBreadcrumb,
    NBreadcrumbItem,
    NDropdown,
    NAvatar,
    NBadge,
    NButton,
    NIcon,
  } from 'naive-ui'
  import {
    MenuOutline,
    NotificationsOutline,
    PersonCircleOutline,
    LogOutOutline,
    SettingsOutline,
  } from '@vicons/ionicons5'
  import { useUserStore } from '@/stores/user'
  import { useNotificationStore } from '@/stores/notification'
  import { useAuth } from '@/composables/useAuth'

  defineProps<{
    collapsed: boolean
  }>()

  const emit = defineEmits<{
    toggleCollapse: []
  }>()

  const route = useRoute()
  const router = useRouter()
  const userStore = useUserStore()
  const notificationStore = useNotificationStore()
  const { logout } = useAuth()

  const pageTitle = computed(() => (route.meta.title as string) || '儀表板')

  // 右上角鈴鐺徽章：P3-19 通知未讀數
  const pendingNotificationCount = computed(() => notificationStore.unreadCount)

  function handleBellClick() {
    router.push({ name: 'NotificationCenter' })
  }

  onMounted(() => {
    notificationStore.fetchUnreadCount()
  })

  const userDropdownOptions = [
    {
      label: '個人設定',
      key: 'profile',
      icon: () => h(NIcon, null, { default: () => h(PersonCircleOutline) }),
    },
    {
      label: '系統設定',
      key: 'settings',
      icon: () => h(NIcon, null, { default: () => h(SettingsOutline) }),
      show: userStore.isAdmin,
    },
    {
      type: 'divider',
      key: 'd1',
    },
    {
      label: '登出',
      key: 'logout',
      icon: () => h(NIcon, null, { default: () => h(LogOutOutline) }),
    },
  ]

  async function handleUserAction(key: string) {
    if (key === 'logout') {
      await logout()
    } else if (key === 'profile') {
      // Navigate to profile
    } else if (key === 'settings') {
      // Navigate to settings
    }
  }
</script>

<template>
  <div class="flex items-center justify-between w-full">
    <div class="flex items-center gap-4">
      <NButton quaternary circle @click="emit('toggleCollapse')">
        <template #icon>
          <NIcon :component="MenuOutline" />
        </template>
      </NButton>

      <NBreadcrumb>
        <NBreadcrumbItem>
          {{ userStore.userOrganization || '臺北市政府資訊局' }}
        </NBreadcrumbItem>
        <NBreadcrumbItem>
          {{ pageTitle }}
        </NBreadcrumbItem>
      </NBreadcrumb>
    </div>

    <div class="flex items-center gap-4">
      <!-- Notifications (P3-19 通知中心) -->
      <NBadge :value="pendingNotificationCount" :max="99" :show="pendingNotificationCount > 0">
        <NButton quaternary circle @click="handleBellClick">
          <template #icon>
            <NIcon :component="NotificationsOutline" />
          </template>
        </NButton>
      </NBadge>

      <!-- User Menu -->
      <NDropdown
        trigger="click"
        :options="userDropdownOptions"
        @select="handleUserAction"
      >
        <div class="flex items-center gap-2 cursor-pointer hover:bg-gray-100 rounded-lg px-3 py-2">
          <NAvatar
            round
            size="small"
            :style="{ backgroundColor: '#18A0A0' }"
          >
            {{ userStore.userName?.charAt(0) || 'U' }}
          </NAvatar>
          <span class="text-sm font-medium">{{ userStore.userName || '使用者' }}</span>
        </div>
      </NDropdown>
    </div>
  </div>
</template>
