<script setup lang="ts">
  import { computed } from 'vue'
  import { NDataTable, NEmpty } from 'naive-ui'
  import type { DataTableColumns } from 'naive-ui'
  import type { IctStaffCountByOrganization } from '@/mock/dashboard'

  const props = defineProps<{
    rows: IctStaffCountByOrganization[]
  }>()

  const columns: DataTableColumns<IctStaffCountByOrganization> = [
    { title: '機關', key: 'organizationName', ellipsis: { tooltip: true } },
    { title: '資訊主管', key: 'ictSupervisorCount', width: 100, align: 'right' },
    { title: '資訊業務', key: 'ictBusinessStaffCount', width: 100, align: 'right' },
    { title: '資通安全專職', key: 'securitySpecialistCount', width: 130, align: 'right' },
    { title: '合計', key: 'totalCount', width: 90, align: 'right' },
  ]

  const hasData = computed(() => props.rows.length > 0)
</script>

<template>
  <div>
    <NDataTable
      v-if="hasData"
      :columns="columns"
      :data="props.rows"
      :bordered="false"
      :single-line="false"
      size="small"
      :row-key="(row: IctStaffCountByOrganization) => row.organizationId"
    />
    <NEmpty v-else description="暫無資料" />
  </div>
</template>
