<script setup lang="ts">
  import { onMounted, ref, watch } from 'vue'
  import { storeToRefs } from 'pinia'
  import {
    NCard,
    NList,
    NListItem,
    NThing,
    NTag,
    NButton,
    NPagination,
    NEmpty,
    NSpin,
    useMessage,
  } from 'naive-ui'
  import { useNotificationStore } from '@/stores/notification'

  const store = useNotificationStore()
  const message = useMessage()
  const { myNotifications, myNotifPage, myNotifTotal, myNotifSize, isMyLoading } = storeToRefs(store)

  const page = ref(1)
  const pageSize = ref(20)

  onMounted(async () => {
    await reload()
    await store.fetchUnreadCount()
  })

  async function reload() {
    await store.fetchMyNotifications(page.value, pageSize.value)
  }

  watch(page, reload)

  async function handleMarkViewed(id: string) {
    try {
      await store.markViewed(id)
      message.success('已標記為已檢視')
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || '操作失敗')
    }
  }

  function formatDate(s: string | null) {
    if (!s) return '-'
    return new Date(s).toLocaleString('zh-TW', { hour12: false })
  }
</script>

<template>
  <div class="notification-center">
    <NCard title="通知中心">
      <NSpin :show="isMyLoading">
        <NList v-if="myNotifications.length > 0" hoverable bordered>
          <NListItem
            v-for="n in myNotifications"
            :key="n.id"
            :class="{ 'unread': !n.is_read }"
          >
            <NThing :title="n.title" :description="n.content">
              <template #header-extra>
                <div class="flex items-center gap-2">
                  <NTag v-if="n.is_reminder" type="warning" size="small">催辦</NTag>
                  <NTag v-if="!n.is_read" type="info" size="small">未讀</NTag>
                  <NTag v-else type="default" size="small">已檢視 {{ formatDate(n.read_at) }}</NTag>
                </div>
              </template>
              <template #footer>
                <div class="flex items-center justify-between">
                  <span class="text-xs text-gray-400">{{ formatDate(n.created_at) }}</span>
                  <NButton
                    v-if="!n.is_read"
                    size="small"
                    type="primary"
                    @click="handleMarkViewed(n.id)"
                  >
                    已檢視
                  </NButton>
                </div>
              </template>
            </NThing>
          </NListItem>
        </NList>
        <NEmpty v-else description="目前沒有通知" />
      </NSpin>

      <div class="mt-4 flex justify-end">
        <NPagination
          v-model:page="page"
          :page-size="pageSize"
          :item-count="myNotifTotal"
          :page-sizes="[20, 50, 100]"
          show-size-picker
          @update:page-size="(s) => { pageSize = s; reload() }"
        />
      </div>
    </NCard>
  </div>
</template>

<style scoped>
  .unread {
    background-color: #f0f9ff;
  }
</style>
