<script setup lang="ts">
  import { ref, computed, onMounted } from 'vue'
  import {
    NCard,
    NGrid,
    NGi,
    NDescriptions,
    NDescriptionsItem,
    NTabs,
    NTabPane,
    NEmpty,
    NSpin,
    NAvatar,
    NTag,
    useMessage,
  } from 'naive-ui'
  import { useUserStore } from '@/stores/user'
  import { usePersonnelStore } from '@/stores/personnel'
  import { authApi } from '@/api/auth'
  import { ROLE_LABEL_MAP } from '@/types/user'
  import type { UserProfile } from '@/types/user'

  const message = useMessage()
  const userStore = useUserStore()
  const personnelStore = usePersonnelStore()

  const isLoading = ref(false)
  const activeTab = ref('basic')
  const userProfile = ref<UserProfile | null>(null)

  const currentUser = computed(() => userStore.user)
  const myProfile = computed(() => personnelStore.currentPersonnel)

  onMounted(async () => {
    isLoading.value = true
    try {
      userProfile.value = await authApi.getCurrentUser()
      if (userProfile.value.personnelId) {
        await personnelStore.fetchPersonnelById(userProfile.value.personnelId)
      }
    } catch (error: any) {
      message.error(error.message || '載入資料失敗')
    } finally {
      isLoading.value = false
    }
  })
</script>

<template>
  <div class="my-profile-page">
    <NSpin :show="isLoading">
      <NGrid :x-gap="16" :y-gap="16" :cols="24">
        <!-- Profile Card -->
        <NGi :span="8">
          <NCard class="h-full">
            <div class="text-center">
              <NAvatar
                round
                :size="100"
                :style="{ backgroundColor: '#18A0A0', fontSize: '36px' }"
              >
                {{ currentUser?.name?.charAt(0) || currentUser?.username?.charAt(0) || 'U' }}
              </NAvatar>
              <h2 class="text-xl font-bold mt-4">{{ myProfile?.name || userProfile?.personnelName || currentUser?.username || '使用者' }}</h2>
              <p class="text-gray-500">{{ myProfile?.position || '' }}</p>
              <p class="text-gray-400 text-sm mt-2">{{ userProfile?.organizationName || currentUser?.organizationName }}</p>

              <!-- 角色標籤 -->
              <div v-if="userProfile?.roles?.length" class="mt-3 flex flex-wrap gap-1 justify-center">
                <NTag
                  v-for="role in userProfile.roles"
                  :key="role"
                  :type="ROLE_LABEL_MAP[role]?.type || 'default'"
                  size="small"
                >
                  {{ ROLE_LABEL_MAP[role]?.label || role }}
                </NTag>
              </div>
            </div>

            <NDescriptions
              class="mt-6"
              label-placement="left"
              :column="1"
              bordered
              size="small"
            >
              <NDescriptionsItem label="員工編號">
                {{ myProfile?.employeeId || '-' }}
              </NDescriptionsItem>

              <NDescriptionsItem label="職稱">
                {{ myProfile?.position || '-' }}
              </NDescriptionsItem>
              <NDescriptionsItem label="到職日期">
                {{ myProfile?.startDate || '-' }}
              </NDescriptionsItem>
            </NDescriptions>
          </NCard>
        </NGi>

        <!-- Detail Tabs -->
        <NGi :span="16">
          <NCard>
            <NTabs v-model:value="activeTab" type="line">
              <!-- Basic Info -->
              <NTabPane name="basic" tab="基本資料">
                <template v-if="myProfile">
                  <NDescriptions
                    label-placement="left"
                    :column="2"
                    bordered
                  >
                    <NDescriptionsItem label="姓名">
                      {{ myProfile.name || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="電子郵件">
                      {{ myProfile.email || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="電話">
                      {{ myProfile.phone || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="台北通帳號">
                      {{ myProfile.taipeiPassAccount || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="職等">
                      {{ myProfile.gradeDescription || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="職務歸系">
                      {{ myProfile.jobSeries || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="具資訊處理職系資格">
                      {{ myProfile.hasIctQualification ? '是' : '否' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="一條鞭聯繫窗口">
                      {{ myProfile.isIctContact ? '是' : '否' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="人員類別">
                      {{ myProfile.personnelTypeDescription || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="狀態">
                      {{ myProfile.status || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="畢業學校">
                      {{ myProfile.school || '-' }}
                    </NDescriptionsItem>
                    <NDescriptionsItem label="科系所及學位">
                      {{ myProfile.majorDegree || '-' }}
                    </NDescriptionsItem>
                  </NDescriptions>
                </template>
                <NEmpty v-else description="尚無個人資料，請聯繫管理員建立" />
              </NTabPane>

              <!-- Certificates -->
              <NTabPane name="certificates" tab="證照資訊">
                <NEmpty description="證照資料需透過人員詳情頁面查看" />
              </NTabPane>

              <!-- Training Records -->
              <NTabPane name="trainings" tab="訓練紀錄">
                <NEmpty description="訓練紀錄需透過人員詳情頁面查看" />
              </NTabPane>
            </NTabs>
          </NCard>
        </NGi>
      </NGrid>
    </NSpin>
  </div>
</template>
