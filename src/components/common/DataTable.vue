<script setup lang="ts">
  import { computed } from 'vue'
  import { NDataTable, NPagination, NButton, NIcon } from 'naive-ui'
  import { DownloadOutline, RefreshOutline, CloudUploadOutline, DocumentTextOutline } from '@vicons/ionicons5'
  import type { DataTableColumns, PaginationProps } from 'naive-ui'

  interface Props {
    columns: DataTableColumns<any>
    data: any[]
    loading?: boolean
    rowKey?: (row: any) => string | number
    pagination?: PaginationProps | false
    total?: number
    page?: number
    pageSize?: number
    bordered?: boolean
    striped?: boolean
    singleLine?: boolean
    showExport?: boolean
    showCsvExport?: boolean
    showImport?: boolean
    showRefresh?: boolean
    checkedRowKeys?: (string | number)[]
    scrollX?: number | string
  }

  const props = withDefaults(defineProps<Props>(), {
    loading: false,
    rowKey: (row: any) => row.id,
    pagination: undefined,
    bordered: true,
    striped: true,
    singleLine: true,
    showExport: true,
    showCsvExport: false,
    showImport: false,
    showRefresh: true,
    total: 0,
    page: 1,
    pageSize: 10,
  })

  const emit = defineEmits<{
    'update:page': [page: number]
    'update:pageSize': [pageSize: number]
    'update:checkedRowKeys': [keys: (string | number)[]]
    refresh: []
    export: []
    'csv-export': []
    import: []
  }>()

  const paginationConfig = computed(() => {
    if (props.pagination === false) return false
    return {
      page: props.page,
      pageSize: props.pageSize,
      itemCount: props.total,
      pageSizes: [10, 20, 50, 100],
      showSizePicker: true,
      showQuickJumper: true,
    }
  })

  function handlePageChange(page: number) {
    emit('update:page', page)
  }

  function handlePageSizeChange(pageSize: number) {
    emit('update:pageSize', pageSize)
  }

  function handleCheckedRowKeysChange(keys: (string | number)[]) {
    emit('update:checkedRowKeys', keys)
  }

  function handleRefresh() {
    emit('refresh')
  }

  function handleExport() {
    emit('export')
  }

  function handleCsvExport() {
    emit('csv-export')
  }

  function handleImport() {
    emit('import')
  }

  function renderPrefix() {
    return `共 ${props.total} 筆`
  }
</script>

<template>
  <div class="data-table-wrapper">
    <!-- Toolbar -->
    <div v-if="showExport || showCsvExport || showImport || showRefresh" class="flex justify-end gap-2 mb-4">
      <NButton v-if="showRefresh" secondary size="small" @click="handleRefresh">
        <template #icon>
          <NIcon :component="RefreshOutline" />
        </template>
        重新整理
      </NButton>
      <NButton v-if="showImport" secondary size="small" @click="handleImport">
        <template #icon>
          <NIcon :component="CloudUploadOutline" />
        </template>
        匯入 CSV
      </NButton>
      <NButton v-if="showCsvExport" secondary size="small" @click="handleCsvExport">
        <template #icon>
          <NIcon :component="DocumentTextOutline" />
        </template>
        匯出 CSV
      </NButton>
      <NButton v-if="showExport" secondary size="small" @click="handleExport">
        <template #icon>
          <NIcon :component="DownloadOutline" />
        </template>
        匯出 Excel
      </NButton>
    </div>

    <!-- Table -->
    <NDataTable
      :columns="columns"
      :data="data"
      :loading="loading"
      :row-key="rowKey"
      :bordered="bordered"
      :striped="striped"
      :single-line="singleLine"
      :checked-row-keys="checkedRowKeys"
      :scroll-x="scrollX"
      @update:checked-row-keys="handleCheckedRowKeysChange"
    />

    <!-- Pagination -->
    <div v-if="paginationConfig" class="flex justify-end mt-4">
      <NPagination
        :page="paginationConfig.page"
        :page-size="paginationConfig.pageSize"
        :item-count="paginationConfig.itemCount"
        :page-sizes="paginationConfig.pageSizes"
        :show-size-picker="paginationConfig.showSizePicker"
        :show-quick-jumper="paginationConfig.showQuickJumper"
        :prefix="renderPrefix"
        @update:page="handlePageChange"
        @update:page-size="handlePageSizeChange"
      />
    </div>
  </div>
</template>
