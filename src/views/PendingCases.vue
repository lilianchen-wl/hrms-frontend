<script setup lang="ts">
  import { computed, h, onMounted } from 'vue'
  import { storeToRefs } from 'pinia'
  import {
    NCard,
    NTabs,
    NTabPane,
    NDataTable,
    NButton,
    NEmpty,
    NSpin,
    NPopconfirm,
    useMessage,
    type DataTableColumns,
  } from 'naive-ui'
  import { useNotificationStore } from '@/stores/notification'
  import type { PendingCaseItem } from '@/types/notification'

  const store = useNotificationStore()
  const message = useMessage()
  const { pendingCases, isPendingLoading } = storeToRefs(store)

  onMounted(() => {
    store.fetchPendingCases()
  })

  function formatDate(s: string | null) {
    return s ? new Date(s).toLocaleString('zh-TW', { hour12: false }) : '-'
  }

  async function handleRemind(flowId: string) {
    try {
      await store.remindPendingCase(flowId)
      message.success('催辦已發送')
    } catch (err: any) {
      const code = err?.response?.data?.code
      if (code === 'E1006') {
        message.warning(err.response.data.message || '24 小時內已催辦過')
      } else {
        message.error(err?.response?.data?.message || err?.message || '催辦失敗')
      }
    }
  }

  const columns = computed<DataTableColumns<PendingCaseItem>>(() => [
    { title: '案件編號', key: 'flow_id', width: 120, ellipsis: true },
    { title: '機關', key: 'organization_name', width: 200 },
    {
      title: '提交時間',
      key: 'submitted_at',
      width: 170,
      render: (r) => formatDate(r.submitted_at),
    },
    {
      title: '步驟',
      key: 'step',
      width: 80,
      render: (r) => `${r.current_step ?? '-'} / ${r.total_steps ?? '-'}`,
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      fixed: 'right',
      render: (r: PendingCaseItem) =>
        h(
          NPopconfirm,
          { onPositiveClick: () => handleRemind(r.flow_id) },
          {
            trigger: () =>
              h(NButton, { size: 'small', type: 'warning' }, { default: () => '一鍵催辦' }),
            default: () =>
              `確定催辦此案件？將通知 ${r.organization_name || '該機關'} 的機關管理者。`,
          },
        ),
    },
  ])
</script>

<template>
  <NCard title="未完成案件檢測 (P3-19)">
    <template #header-extra>
      <span v-if="pendingCases" class="text-sm text-gray-500">
        共 {{ pendingCases.total_count }} 筆
      </span>
    </template>

    <NSpin :show="isPendingLoading">
      <div v-if="pendingCases">
        <NTabs type="line" default-value="personnel">
          <NTabPane
            name="personnel"
            :tab="`人員資料異動 (${pendingCases.personnel.length})`"
          >
            <NDataTable
              :columns="columns"
              :data="pendingCases.personnel"
              :scroll-x="800"
              :row-key="(r: any) => r.flow_id"
            />
          </NTabPane>
          <NTabPane
            name="certificate"
            :tab="`證照異動 (${pendingCases.certificate.length})`"
          >
            <NDataTable
              :columns="columns"
              :data="pendingCases.certificate"
              :scroll-x="800"
              :row-key="(r: any) => r.flow_id"
            />
          </NTabPane>
          <NTabPane
            name="training"
            :tab="`訓練紀錄異動 (${pendingCases.training_record.length})`"
          >
            <NDataTable
              :columns="columns"
              :data="pendingCases.training_record"
              :scroll-x="800"
              :row-key="(r: any) => r.flow_id"
            />
          </NTabPane>
          <NTabPane
            name="permission"
            :tab="`權限異動 (${pendingCases.permission.length})`"
          >
            <NDataTable
              :columns="columns"
              :data="pendingCases.permission"
              :scroll-x="800"
              :row-key="(r: any) => r.flow_id"
            />
          </NTabPane>
        </NTabs>
      </div>
      <NEmpty v-else description="載入中..." />
    </NSpin>
  </NCard>
</template>
