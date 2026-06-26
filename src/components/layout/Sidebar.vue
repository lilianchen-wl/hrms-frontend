<script setup lang="ts">
  import { computed, h } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { NMenu, type MenuOption } from 'naive-ui'
  import {
    HomeOutline,
    PeopleOutline,
    SettingsOutline,
    PersonOutline,
    OptionsOutline,
    BusinessOutline,
    RibbonOutline,
    SchoolOutline,
    CheckmarkCircleOutline,
    ClipboardOutline,
    KeyOutline,
    TimeOutline,
    NotificationsOutline,
    MegaphoneOutline,
    AlertCircleOutline,
    CloudUploadOutline,
  } from '@vicons/ionicons5'
  import { useUserStore } from '@/stores/user'

  defineProps<{
    collapsed: boolean
  }>()

  const route = useRoute()
  const router = useRouter()
  const userStore = useUserStore()

  const selectedKey = computed(() => route.name as string)

  const menuOptions = computed<MenuOption[]>(() => {
    const options: MenuOption[] = [
      {
        label: '儀表板',
        key: 'Dashboard',
        icon: () => h(HomeOutline),
      },
    ]

    // Only show Personnel for ADMIN and MANAGER
    if (userStore.isAdmin || userStore.isManager) {
      options.push({
        label: '人員管理',
        key: 'Personnel',
        icon: () => h(PeopleOutline),
      })

      options.push({
        label: '機關管理',
        key: 'OrganizationManagement',
        icon: () => h(BusinessOutline),
      })

      options.push({
        label: '證照管理',
        key: 'CertificateManagement',
        icon: () => h(RibbonOutline),
      })
    }

    // 職能訓練：所有登入使用者皆可進入
    // - 管理者：看到全部訓練紀錄
    // - 一般使用者：只看到自己的紀錄，可自行上傳（上傳後自動送審）
    options.push({
      label: '職能訓練',
      key: 'TrainingManagement',
      icon: () => h(SchoolOutline),
    })

    // 待處理工作（所有登入使用者皆可見）
    options.push({
      label: '待處理工作',
      key: 'PendingTasks',
      icon: () => h(ClipboardOutline),
    })

    // 審核管理（僅機關管理者 + 資料庫管理者）
    if (userStore.isAdmin) {
      options.push({
        label: '審核管理',
        key: 'ApprovalTemplateManagement',
        icon: () => h(CheckmarkCircleOutline),
      })
    }

    // Only show Field Management for ADMIN
    if (userStore.isAdmin) {
      options.push({
        label: '欄位管理',
        key: 'FieldManagement-Parent',
        icon: () => h(OptionsOutline),
        children: [
          {
            label: '人員欄位',
            key: 'PersonnelFieldManagement',
          },
          {
            label: '機關欄位',
            key: 'OrganizationFieldManagement',
          },
        ],
      })
    }

    // 帳號管理（僅 DB_MANAGER / ADMIN）
    if (userStore.isAdmin) {
      options.push({
        label: '帳號管理',
        key: 'UserManagement',
        icon: () => h(KeyOutline),
      })
    }

    options.push({
      label: '我的資料',
      key: 'MyProfile',
      icon: () => h(PersonOutline),
    })

    // 我的活動紀錄（限資通人力作業管理者 HR_MANAGER）
    if (userStore.backendRoles.includes('HR_MANAGER')) {
      options.push({
        label: '我的活動紀錄',
        key: 'ActivityHistory',
        icon: () => h(TimeOutline),
      })
    }

    // P3-19 通知中心（任意 user）
    options.push({
      label: '通知中心',
      key: 'NotificationCenter',
      icon: () => h(NotificationsOutline),
    })

    // P3-18 通知設定管理（DB_MANAGER）
    if (userStore.backendRoles.includes('DB_MANAGER')) {
      options.push({
        label: '通知設定管理',
        key: 'NotificationCampaignManagement',
        icon: () => h(MegaphoneOutline),
      })

      // P3-19 未完成案件檢測（DB_MANAGER）
      options.push({
        label: '未完成案件檢測',
        key: 'PendingCases',
        icon: () => h(AlertCircleOutline),
      })
    }

    // P3-11 CSV 匯入批次（HR_MANAGER / DB_MANAGER）
    if (userStore.backendRoles.includes('HR_MANAGER')
        || userStore.backendRoles.includes('DB_MANAGER')) {
      options.push({
        label: 'CSV 匯入批次',
        key: 'ImportBatchList',
        icon: () => h(CloudUploadOutline),
      })
    }


    // Only show Settings for ADMIN
    // if (userStore.isAdmin) {
    //   options.push({
    //     label: '系統設定',
    //     key: 'Settings',
    //     icon: () => h(SettingsOutline),
    //   })
    // }

    return options
  })

  function handleSelect(key: string) {
    router.push({ name: key })
  }
</script>

<template>
  <div class="h-full flex flex-col">
    <!-- Logo -->
    <div class="h-16 flex items-center justify-center border-b border-gray-200">
      <div v-if="!collapsed" class="text-lg font-bold text-primary">資通人力管理系統</div>
      <div v-else class="text-xl font-bold text-primary">ICT</div>
    </div>

    <!-- Menu -->
    <NMenu
      :collapsed="collapsed"
      :collapsed-width="64"
      :collapsed-icon-size="22"
      :options="menuOptions"
      :value="selectedKey"
      @update:value="handleSelect"
      class="flex-1"
    />

    <!-- Version -->
    <div v-if="!collapsed" class="p-4 text-xs text-gray-400 text-center border-t border-gray-200">
      v1.0.0
    </div>
  </div>
</template>

<style scoped>
  .text-primary {
    color: #18a0a0;
  }
</style>
