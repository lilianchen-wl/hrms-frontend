<script setup lang="ts">
  import { computed, h, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { storeToRefs } from 'pinia'
  import {
    NCard,
    NDataTable,
    NButton,
    NTag,
    NSpace,
    NSwitch,
    NDescriptions,
    NDescriptionsItem,
    NAlert,
    NSpin,
    NPopconfirm,
    NInput,
    NModal,
    useMessage,
    type DataTableColumns,
  } from 'naive-ui'
  import { useImportBatchStore } from '@/stores/import-batch'
  import { useUserStore } from '@/stores/user'
  import type { ImportBatchChange } from '@/types/import-batch'

  const route = useRoute()
  const router = useRouter()
  const message = useMessage()
  const store = useImportBatchStore()
  const userStore = useUserStore()
  const { currentBatch, currentChanges, currentConflicts, isDetailLoading } = storeToRefs(store)

  const showOnlyChanged = ref(true)
  const showOnlyConflict = ref(false)
  const submitting = ref(false)
  const showRejectModal = ref(false)
  const rejectReason = ref('')

  const isDbManager = computed(() => userStore.backendRoles.includes('DB_MANAGER'))

  const id = computed(() => route.params.id as string)

  onMounted(async () => {
    await store.fetchDetail(id.value)
  })

  function formatDate(s: string | null) {
    return s ? new Date(s).toLocaleString('zh-TW', { hour12: false }) : '-'
  }

  const filteredChanges = computed(() => {
    let rows = currentChanges.value
    if (showOnlyConflict.value) {
      rows = rows.filter((r) => r.has_conflict)
    }
    return rows
  })

  const columns = computed<DataTableColumns<ImportBatchChange>>(() => [
    { title: '行', key: 'row_number', width: 60 },
    {
      title: '目標 ID',
      key: 'target_id',
      width: 110,
      render: (r) => h('span', { class: 'font-mono text-xs' }, r.target_id.substring(0, 8)),
    },
    {
      title: '欄位',
      key: 'field_key',
      width: 180,
      render: (r) => h('span', { class: 'font-mono' }, r.field_key),
    },
    {
      title: '舊值',
      key: 'old_value',
      width: 200,
      render: (r) => r.old_value ?? h('span', { class: 'text-gray-400' }, '(空)'),
    },
    {
      title: '新值',
      key: 'new_value',
      width: 200,
      render: (r) =>
        h('span', { class: 'font-bold text-green-600' }, r.new_value ?? '(空)'),
    },
    {
      title: '衝突',
      key: 'has_conflict',
      width: 200,
      render: (r) => {
        if (!r.has_conflict) {
          return h(NTag, { size: 'small', type: 'default' }, { default: () => '-' })
        }
        return h('div', {}, [
          h(NTag, { size: 'small', type: 'error' }, { default: () => '衝突' }),
          h(
            'span',
            { class: 'ml-2 text-xs text-red-500' },
            `當前: ${r.conflict_value ?? '(空)'}`,
          ),
        ])
      },
    },
  ])

  async function handleApprove(force = false) {
    if (!currentBatch.value) return
    submitting.value = true
    try {
      await store.approve(currentBatch.value.id, force)
      message.success('批次已通過並套用')
    } catch (err: any) {
      const code = err?.response?.data?.code
      const msg = err?.response?.data?.message || err?.message || '通過失敗'
      if (code === 'E1006' && currentConflicts.value.length > 0) {
        message.warning(msg + '；可勾選「強制通過」忽略衝突')
      } else {
        message.error(msg)
      }
    } finally {
      submitting.value = false
    }
  }

  async function handleReject() {
    if (!currentBatch.value) return
    submitting.value = true
    try {
      await store.reject(currentBatch.value.id, rejectReason.value || undefined)
      message.success('批次已退回')
      showRejectModal.value = false
      rejectReason.value = ''
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || '退回失敗')
    } finally {
      submitting.value = false
    }
  }
</script>

<template>
  <NSpin :show="isDetailLoading">
    <div class="space-y-4">
      <NCard>
        <template #header>
          <div class="flex items-center gap-2">
            <NButton text @click="router.push({ name: 'ImportBatchList' })">← 列表</NButton>
            <span>批次審核</span>
          </div>
        </template>
        <NDescriptions :column="3" v-if="currentBatch">
          <NDescriptionsItem label="批次 ID">
            <span class="font-mono text-xs">{{ currentBatch.id }}</span>
          </NDescriptionsItem>
          <NDescriptionsItem label="對象">
            {{ currentBatch.target_table === 'PERSONNEL' ? '人員' : '機關' }}
          </NDescriptionsItem>
          <NDescriptionsItem label="檔名">
            {{ currentBatch.file_name || '-' }}
          </NDescriptionsItem>
          <NDescriptionsItem label="行數">{{ currentBatch.row_count }}</NDescriptionsItem>
          <NDescriptionsItem label="變動數">{{ currentBatch.change_count }}</NDescriptionsItem>
          <NDescriptionsItem label="狀態">
            <NTag size="small">{{ currentBatch.status }}</NTag>
          </NDescriptionsItem>
          <NDescriptionsItem label="建立時間">{{ formatDate(currentBatch.created_at) }}</NDescriptionsItem>
          <NDescriptionsItem label="套用時間">{{ formatDate(currentBatch.applied_at) }}</NDescriptionsItem>
        </NDescriptions>

        <NAlert
          v-if="currentConflicts.length > 0"
          class="mt-3"
          type="warning"
          :show-icon="true"
        >
          偵測到 {{ currentConflicts.length }} 筆衝突 — 該欄位的 DB 現值與匯入時的舊值不同。
          可選擇強制通過（採用 CSV 新值覆蓋）或退回後重新匯出 CSV 並重做。
        </NAlert>

        <div
          class="mt-4 flex items-center gap-3"
          v-if="
            isDbManager &&
              currentBatch &&
              ['DRAFT', 'PENDING_APPROVAL', 'APPROVED'].includes(currentBatch.status)
          "
        >
          <NPopconfirm @positive-click="() => handleApprove(false)">
            <template #trigger>
              <NButton type="primary" :loading="submitting">通過 (套用)</NButton>
            </template>
            確定通過並套用此批次？
          </NPopconfirm>
          <NPopconfirm
            v-if="currentConflicts.length > 0"
            @positive-click="() => handleApprove(true)"
          >
            <template #trigger>
              <NButton type="warning" :loading="submitting">強制通過 (忽略衝突)</NButton>
            </template>
            忽略 {{ currentConflicts.length }} 筆衝突，仍要套用？
          </NPopconfirm>
          <NButton type="error" @click="showRejectModal = true">退回</NButton>
        </div>
      </NCard>

      <NCard title="變動列">
        <template #header-extra>
          <NSpace>
            <span class="text-sm">只顯示衝突</span>
            <NSwitch v-model:value="showOnlyConflict" />
          </NSpace>
        </template>
        <NDataTable
          :columns="columns"
          :data="filteredChanges"
          :scroll-x="1100"
          :max-height="600"
          :row-key="(r: any) => r.id"
        />
      </NCard>
    </div>

    <NModal v-model:show="showRejectModal" preset="card" title="退回批次" style="width: 480px">
      <NInput
        v-model:value="rejectReason"
        type="textarea"
        placeholder="退回原因（會寫入稽核）"
        :autosize="{ minRows: 3, maxRows: 6 }"
        maxlength="500"
      />
      <template #footer>
        <div class="flex justify-end gap-2">
          <NButton @click="showRejectModal = false">取消</NButton>
          <NButton type="error" :loading="submitting" @click="handleReject">確定退回</NButton>
        </div>
      </template>
    </NModal>
  </NSpin>
</template>
