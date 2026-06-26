<script setup lang="ts">
  import { computed, h, onMounted, ref } from 'vue'
  import { storeToRefs } from 'pinia'
  import {
    NCard,
    NDataTable,
    NButton,
    NTag,
    NSpace,
    NModal,
    NForm,
    NFormItem,
    NInput,
    NSelect,
    NDatePicker,
    NDynamicInput,
    useMessage,
    NPopconfirm,
    type DataTableColumns,
  } from 'naive-ui'
  import { useNotificationStore } from '@/stores/notification'
  import type {
    NotificationCampaign,
    NotificationCampaignRecipient,
    NotificationCampaignStatus,
    NotificationRepeatFrequency,
    NotificationRecipientType,
  } from '@/types/notification'

  const store = useNotificationStore()
  const message = useMessage()
  const { campaigns, campaignTotal, isCampaignsLoading } = storeToRefs(store)

  const showCreateModal = ref(false)
  const submitting = ref(false)

  const formData = ref({
    title: '',
    content: '',
    send_at: Date.now() + 30 * 60 * 1000, // 預設 30 分鐘後
    repeat_frequency: 'ONCE' as NotificationRepeatFrequency,
    recipients: [] as NotificationCampaignRecipient[],
  })

  const recipientTypeOptions = [
    { label: '指定人員', value: 'PERSONNEL' },
    { label: '指定機關之資通人力作業管理者', value: 'ORG_HR_MANAGER' },
    { label: '指定機關之機關管理者', value: 'ORG_ORG_MANAGER' },
  ]

  const repeatOptions = [
    { label: '一次性', value: 'ONCE' },
    { label: '每日', value: 'DAILY' },
    { label: '每週', value: 'WEEKLY' },
    { label: '每月', value: 'MONTHLY' },
  ]

  const statusTagType: Record<NotificationCampaignStatus, 'default' | 'info' | 'success' | 'error' | 'warning'> = {
    DRAFT: 'default',
    SCHEDULED: 'info',
    SENT: 'success',
    CANCELLED: 'error',
  }

  function statusLabel(s: NotificationCampaignStatus) {
    return { DRAFT: '草稿', SCHEDULED: '已排程', SENT: '已發送', CANCELLED: '已取消' }[s]
  }

  function freqLabel(f: NotificationRepeatFrequency) {
    return { ONCE: '一次性', DAILY: '每日', WEEKLY: '每週', MONTHLY: '每月' }[f]
  }

  function formatDate(s: string | null) {
    return s ? new Date(s).toLocaleString('zh-TW', { hour12: false }) : '-'
  }

  /** send_at 必須對齊 30 分鐘 step */
  function alignTo30Min(ts: number): number {
    const d = new Date(ts)
    d.setSeconds(0, 0)
    const m = d.getMinutes()
    if (m !== 0 && m !== 30) {
      d.setMinutes(m < 30 ? 30 : 0)
      if (m >= 30) d.setHours(d.getHours() + 1)
    }
    return d.getTime()
  }

  const columns = computed<DataTableColumns<NotificationCampaign>>(() => [
    { title: '標題', key: 'title', width: 220 },
    {
      title: '對象',
      key: 'recipients',
      width: 200,
      render: (row) =>
        h(
          'div',
          { class: 'flex flex-wrap gap-1' },
          row.recipients.map((r) =>
            h(NTag, { size: 'small' }, { default: () => recipientTypeShort(r.recipient_type) }),
          ),
        ),
    },
    {
      title: '發送時間',
      key: 'send_at',
      width: 170,
      render: (row) => formatDate(row.send_at),
    },
    {
      title: '頻率',
      key: 'repeat_frequency',
      width: 80,
      render: (row) => freqLabel(row.repeat_frequency),
    },
    {
      title: '狀態',
      key: 'status',
      width: 100,
      render: (row) =>
        h(
          NTag,
          { type: statusTagType[row.status], size: 'small' },
          { default: () => statusLabel(row.status) },
        ),
    },
    {
      title: '下次觸發',
      key: 'next_trigger_at',
      width: 170,
      render: (row) => formatDate(row.next_trigger_at),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (row) =>
        h(NSpace, { size: 'small' }, () => {
          const buttons = []
          if (row.status === 'DRAFT' || row.status === 'SCHEDULED') {
            buttons.push(
              h(
                NPopconfirm,
                { onPositiveClick: () => handleCancel(row.id) },
                {
                  trigger: () =>
                    h(NButton, { size: 'small', type: 'error' }, { default: () => '取消' }),
                  default: () => '確定取消此通知？',
                },
              ),
            )
          }
          if (row.status !== 'CANCELLED') {
            buttons.push(
              h(
                NPopconfirm,
                { onPositiveClick: () => handleResend(row.id) },
                {
                  trigger: () =>
                    h(NButton, { size: 'small' }, { default: () => '重送' }),
                  default: () => '確定重送（產生新發送批次）？',
                },
              ),
            )
          }
          return buttons
        }),
    },
  ])

  function recipientTypeShort(t: NotificationRecipientType): string {
    return { PERSONNEL: '人員', ORG_HR_MANAGER: '機關-HR', ORG_ORG_MANAGER: '機關-OM' }[t]
  }

  onMounted(() => {
    store.fetchCampaigns(1, 20)
  })

  function openCreate() {
    formData.value = {
      title: '',
      content: '',
      send_at: alignTo30Min(Date.now() + 30 * 60 * 1000),
      repeat_frequency: 'ONCE',
      recipients: [{ recipient_type: 'PERSONNEL', target_id: '' }],
    }
    showCreateModal.value = true
  }

  async function handleSubmit() {
    if (!formData.value.title || !formData.value.content) {
      message.error('標題與內容必填')
      return
    }
    if (formData.value.recipients.length === 0) {
      message.error('至少需指定一筆對象')
      return
    }
    if (formData.value.recipients.some((r) => !r.target_id)) {
      message.error('所有對象的目標 ID 必填')
      return
    }
    submitting.value = true
    try {
      await store.createCampaign({
        title: formData.value.title,
        content: formData.value.content,
        send_at: new Date(alignTo30Min(formData.value.send_at)).toISOString(),
        repeat_frequency: formData.value.repeat_frequency,
        recipients: formData.value.recipients,
      })
      message.success('通知已建立')
      showCreateModal.value = false
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || '建立失敗')
    } finally {
      submitting.value = false
    }
  }

  async function handleCancel(id: string) {
    try {
      await store.cancelCampaign(id)
      message.success('已取消')
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || '取消失敗')
    }
  }

  async function handleResend(id: string) {
    try {
      await store.resendCampaign(id)
      message.success('已重送')
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || '重送失敗')
    }
  }
</script>

<template>
  <NCard title="通知設定管理 (P3-18)">
    <template #header-extra>
      <NButton type="primary" @click="openCreate">建立通知</NButton>
    </template>

    <NDataTable
      :columns="columns"
      :data="campaigns"
      :loading="isCampaignsLoading"
      :scroll-x="1200"
      :max-height="600"
      :row-key="(r: any) => r.id"
    />

    <NModal
      v-model:show="showCreateModal"
      preset="card"
      title="建立通知"
      style="width: 700px"
    >
      <NForm label-placement="left" label-width="120">
        <NFormItem label="標題" required>
          <NInput v-model:value="formData.title" placeholder="1-200 字" maxlength="200" />
        </NFormItem>
        <NFormItem label="內容" required>
          <NInput
            v-model:value="formData.content"
            type="textarea"
            placeholder="純文字 1-5000 字（無附件）"
            maxlength="5000"
            :autosize="{ minRows: 4, maxRows: 10 }"
          />
        </NFormItem>
        <NFormItem label="發送時間" required>
          <NDatePicker
            v-model:value="formData.send_at"
            type="datetime"
            format="yyyy-MM-dd HH:mm"
            :time-picker-props="{ format: 'HH:mm', use12Hours: false }"
            style="width: 240px"
          />
          <span class="ml-2 text-xs text-gray-400">送出時自動對齊 30 分鐘 step</span>
        </NFormItem>
        <NFormItem label="重複頻率">
          <NSelect v-model:value="formData.repeat_frequency" :options="repeatOptions" />
        </NFormItem>
        <NFormItem label="對象規則" required>
          <NDynamicInput
            v-model:value="formData.recipients"
            :on-create="() => ({ recipient_type: 'PERSONNEL', target_id: '' })"
          >
            <template #default="{ value }">
              <div class="flex gap-2 w-full">
                <NSelect
                  v-model:value="value.recipient_type"
                  :options="recipientTypeOptions"
                  style="width: 200px"
                />
                <NInput
                  v-model:value="value.target_id"
                  placeholder="UUID（personnel.id 或 organization.id）"
                  class="flex-1"
                />
              </div>
            </template>
          </NDynamicInput>
        </NFormItem>
      </NForm>
      <template #footer>
        <div class="flex justify-end gap-2">
          <NButton @click="showCreateModal = false">取消</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">送出</NButton>
        </div>
      </template>
    </NModal>
  </NCard>
</template>
