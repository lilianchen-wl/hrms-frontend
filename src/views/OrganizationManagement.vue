<script setup lang="ts">
  import { ref, h, onMounted, computed, watch } from 'vue'
  import {
    NCard,
    NButton,
    NIcon,
    NSpace,
    NModal,
    NConfigProvider,
    NForm,
    NFormItem,
    NInput,
    NSelect,
    NInputNumber,
    NSwitch,
    NDivider,
    NUpload,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import type { UploadFileInfo } from 'naive-ui'
  import type { DataTableColumns, FormInst, FormRules, SelectOption } from 'naive-ui'
  import { AddOutline, CreateOutline, TrashOutline, EyeOutline } from '@vicons/ionicons5'
  import DataTable from '@/components/common/DataTable.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DynamicFormItem from '@/components/common/DynamicFormItem.vue'
  import ExportFieldSelector from '@/components/common/ExportFieldSelector.vue'
  import { useOrganizationStore } from '@/stores/organization'
  import { camelCase } from 'lodash-es'
  import { useFieldStore } from '@/stores/field'
  import { useMetadataStore } from '@/stores/metadata'
  import type { Organization, OrganizationCreateRequest } from '@/types/organization'

  const message = useMessage()
  const dialog = useDialog()
  const organizationStore = useOrganizationStore()
  const fieldStore = useFieldStore()
  const metadataStore = useMetadataStore()

  const showModal = ref(false)
  const modalTitle = ref('新增機關')
  const formMode = ref<'add' | 'edit' | 'view'>('add')
  const formRef = ref<FormInst | null>(null)
  const editingId = ref<string | null>(null)
  const keyword = ref('')
  const showImportModal = ref(false)
  const importFileList = ref<UploadFileInfo[]>([])
  const isImporting = ref(false)
  const showExportSelector = ref(false)
  const exportType = ref<'csv' | 'excel'>('excel')
  const isExporting = ref(false)

  // Filters
  const filterValues = ref<Record<string, any>>({})
  const filterConfig = computed(() => [
    {
      key: 'org_type',
      label: '機關類型',
      type: 'select' as const,
      options: orgTypeOptions.value,
      placeholder: '請選擇機關類型',
    },
  ])

  const formData = ref({
    code: '',
    name: '',
    shortName: '',
    parentId: null as string | null,
    orgLevel: null as string | null,
    securityLevel: null as string | null,
    isCoordinator: false,
    coordinatedOrganizationIds: [] as string[],
    isCoordinatedByOther: false,
    coordinatorName: null as string | null,
    staffSize: null as number | null,
    totalStaffSize: null as number | null,
    requiredIctStaff: null as number | null,
    requiredSecurityStaff: null as number | null,
    requiredOrgType: null as string | null,
    currentInfoUnitType: null as string | null,
    primaryDeptName: '',
    address: '',
    phone: '',
    fax: '',
    email: '',
    extraData: {} as Record<string, any>,
  })

  const rules: FormRules = {
    code: [{ required: true, message: '請輸入機關代碼', trigger: 'blur' }],
    name: [{ required: true, message: '請輸入機關名稱', trigger: 'blur' }],
  }

  const orgTypeOptions = computed(() => metadataStore.getOptions('OrganizationType'))
  const orgLevelOptions = computed(() => metadataStore.getOptions('OrganizationLevel'))
  const securityLevelOptions = computed(() => metadataStore.getOptions('SecurityLevel'))
  const infoUnitTypeOptions = computed(() => metadataStore.getOptions('InformationUnitType'))

  const coordinationOptions = computed<{ label: string; value: string }[]>(() =>
    organizationStore.availableForCoordination
      .filter((org) => org.id !== editingId.value)
      .map((org) => ({ label: org.name, value: org.id }))
  )

  watch(
    () => formData.value.isCoordinator,
    async (newVal) => {
      if (newVal) {
        await organizationStore.fetchAvailableForCoordination(editingId.value || undefined)
      } else {
        formData.value.coordinatedOrganizationIds = []
      }
    }
  )

  // 檢視模式：disabled 文字不反灰
  const viewModeThemeOverrides = {
    Input: { textColorDisabled: 'var(--n-text-color)' },
    InputNumber: { textColorDisabled: 'var(--n-text-color)' },
    Select: { textColorDisabled: 'var(--n-text-color)' },
  }

  // Dynamic Columns
  const columns = computed<DataTableColumns<Organization>>(() => {
    const cols: DataTableColumns<Organization> = []

    // Use visible fields from store
    fieldStore.visibleFields.forEach((field) => {
      cols.push({
        title: field.fieldName,
        key: field.fieldKey,
        width: 120,
        render(row: any) {
          const val = field.isDynamic
            ? row.extraData?.[field.fieldKey]
            : (row[camelCase(field.fieldKey)] ?? row[field.fieldKey])

          // Normalize fieldKey to camelCase for consistent comparison
          const normalizedKey = camelCase(field.fieldKey)

          // Custom renderers - use description fields from backend
          if (normalizedKey === 'orgType') {
            return row.orgTypeDescription || val || '-'
          }
          if (normalizedKey === 'orgLevel') {
            return row.orgLevelDescription || val || '-'
          }
          if (normalizedKey === 'securityLevel') {
            return row.securityLevelDescription || val || '-'
          }
          if (normalizedKey === 'currentInfoUnitType') {
            return row.currentInfoUnitTypeDescription || val || '-'
          }
          if (normalizedKey === 'requiredOrgType') {
            return row.requiredOrgTypeDescription || val || '-'
          }
          if (normalizedKey === 'coordinatorId') {
            return row.coordinatorName || val || '-'
          }
          if (normalizedKey === 'status') {
            return val === 'ACTIVE' ? '啟用' : '停用'
          }

          // Boolean fields - check fieldType instead of hard-coding names
          if (field.fieldType === 'BOOLEAN') {
            if (val === true || val === 'true') return '是'
            if (val === false || val === 'false' || val === null || val === undefined) return '否'
          }

          return val !== null && val !== undefined ? val : '-'
        },
      })
    })

    // If no fields defined (e.g. first load or error), fallback to basic columns
    if (cols.length === 0 && !fieldStore.isLoading) {
      cols.push(
        { title: '機關代碼', key: 'code', width: 100 },
        { title: '機關名稱', key: 'name', width: 200 },
        { title: '機關類型', key: 'orgTypeDescription', width: 100 },
        { title: '狀態', key: 'status', width: 80 }
      )
    }

    // Actions
    cols.push({
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render(row) {
        return h(NSpace, { size: 'small' }, () => [
          h(
            NButton,
            {
              size: 'small',
              quaternary: true,
              onClick: () => handleView(row),
            },
            { icon: () => h(NIcon, null, () => h(EyeOutline)) }
          ),
          h(
            NButton,
            {
              size: 'small',
              quaternary: true,
              onClick: () => handleEdit(row),
            },
            { icon: () => h(NIcon, null, () => h(CreateOutline)) }
          ),
          h(
            NButton,
            {
              size: 'small',
              quaternary: true,
              type: 'error',
              onClick: () => handleDelete(row),
            },
            { icon: () => h(NIcon, null, () => h(TrashOutline)) }
          ),
        ])
      },
    })

    return cols
  })

  const scrollX = computed(() => {
    return columns.value.reduce((acc, col) => acc + (Number(col.width) || 120), 0)
  })

  onMounted(async () => {
    await Promise.all([
      organizationStore.fetchOrganizationList(),
      fieldStore.fetchFields('organizations'),
      metadataStore.fetchOptions('OrganizationType'),
      metadataStore.fetchOptions('OrganizationLevel'),
      metadataStore.fetchOptions('SecurityLevel'),
      metadataStore.fetchOptions('InformationUnitType'),
    ])
  })

  function handleAdd() {
    editingId.value = null
    modalTitle.value = '新增機關'
    formMode.value = 'add'

    // Initialize extraData with defaults
    const extraData: Record<string, any> = {}
    fieldStore.dynamicFields.forEach((f) => {
      extraData[f.fieldKey] = f.defaultValue ?? ''
    })

    formData.value = {
      code: '',
      name: '',
      shortName: '',
      parentId: null,
      orgLevel: null,
      securityLevel: null,
      isCoordinator: false,
      coordinatedOrganizationIds: [],
      isCoordinatedByOther: false,
      coordinatorName: null,
      staffSize: null,
      totalStaffSize: null,
      requiredIctStaff: null,
      requiredSecurityStaff: null,
      requiredOrgType: null,
      currentInfoUnitType: null,
      primaryDeptName: '',
      address: '',
      phone: '',
      fax: '',
      email: '',
      extraData,
    }
    showModal.value = true
  }

  async function handleEdit(row: Organization) {
    editingId.value = row.id
    modalTitle.value = '編輯機關'
    formMode.value = 'edit'
    formData.value = {
      code: row.code,
      name: row.name,
      shortName: row.shortName || '',
      parentId: row.parentId,
      orgLevel: row.orgLevel,
      securityLevel: row.securityLevel,
      isCoordinator: row.isCoordinator,
      coordinatedOrganizationIds: row.coordinatedOrganizationIds ?? [],
      isCoordinatedByOther: row.isCoordinatedByOther ?? false,
      coordinatorName: row.coordinatorName ?? null,
      staffSize: row.staffSize,
      totalStaffSize: row.totalStaffSize ?? null,
      requiredIctStaff: row.requiredIctStaff ?? null,
      requiredSecurityStaff: row.requiredSecurityStaff ?? null,
      requiredOrgType: row.requiredOrgType,
      currentInfoUnitType: row.currentInfoUnitType,
      primaryDeptName: row.primaryDeptName || '',
      address: row.address || '',
      phone: row.phone || '',
      fax: row.fax || '',
      email: row.email || '',
      extraData: row.extraData ?? {},
    }
    if (row.isCoordinator) {
      await organizationStore.fetchAvailableForCoordination(row.id)
    }
    showModal.value = true
  }

  async function handleView(row: Organization) {
    editingId.value = row.id
    modalTitle.value = '查看機關'
    formMode.value = 'view'
    formData.value = {
      code: row.code,
      name: row.name,
      shortName: row.shortName || '',
      parentId: row.parentId,
      orgLevel: row.orgLevel,
      securityLevel: row.securityLevel,
      isCoordinator: row.isCoordinator,
      coordinatedOrganizationIds: row.coordinatedOrganizationIds ?? [],
      isCoordinatedByOther: row.isCoordinatedByOther ?? false,
      coordinatorName: row.coordinatorName ?? null,
      staffSize: row.staffSize,
      totalStaffSize: row.totalStaffSize ?? null,
      requiredIctStaff: row.requiredIctStaff ?? null,
      requiredSecurityStaff: row.requiredSecurityStaff ?? null,
      requiredOrgType: row.requiredOrgType,
      currentInfoUnitType: row.currentInfoUnitType,
      primaryDeptName: row.primaryDeptName || '',
      address: row.address || '',
      phone: row.phone || '',
      fax: row.fax || '',
      email: row.email || '',
      extraData: row.extraData ?? {},
    }
    if (row.isCoordinator) {
      await organizationStore.fetchAvailableForCoordination(row.id)
    }
    showModal.value = true
  }

  function handleDelete(row: Organization) {
    dialog.warning({
      title: '確認刪除',
      content: `確定要刪除 ${row.name} 嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await organizationStore.deleteOrganization(row.id)
          message.success('刪除成功')
        } catch (error: any) {
          message.error(error.message || '刪除失敗')
        }
      },
    })
  }

  async function handleSubmit() {
    try {
      await formRef.value?.validate()
    } catch (e) {
      return
    }

    try {
      if (editingId.value) {
        await organizationStore.updateOrganization({
          id: editingId.value,
          ...formData.value,
        })
        message.success('更新成功')
      } else {
        await organizationStore.createOrganization(formData.value as OrganizationCreateRequest)
        message.success('新增成功')
      }
      showModal.value = false
    } catch (error: any) {
      message.error(error.message || '操作失敗')
    }
  }

  async function handleSearch() {
    const params: { keyword?: string; org_type?: string } = { keyword: keyword.value }
    if (filterValues.value.org_type) {
      params.org_type = filterValues.value.org_type
    }
    organizationStore.setSearchParams(params)
    organizationStore.setPage(1)
    await organizationStore.fetchOrganizationList()
  }

  async function handleReset() {
    keyword.value = ''
    organizationStore.resetSearchParams()
    await organizationStore.fetchOrganizationList()
  }

  async function handleRefresh() {
    await organizationStore.fetchOrganizationList()
  }

  async function handlePageChange(newPage: number) {
    organizationStore.setPage(newPage)
    await organizationStore.fetchOrganizationList()
  }

  async function handlePageSizeChange(newSize: number) {
    organizationStore.setPageSize(newSize)
    await organizationStore.fetchOrganizationList()
  }

  function handleExport() {
    exportType.value = 'excel'
    showExportSelector.value = true
  }

  function handleCsvExport() {
    exportType.value = 'csv'
    showExportSelector.value = true
  }

  async function handleExportConfirm(fieldKeys: string[]) {
    const fieldKeysStr = fieldKeys.join(',')
    const loadingMsg = message.loading('匯出中...', { duration: 0 })
    isExporting.value = true
    try {
      if (exportType.value === 'excel') {
        await organizationStore.exportOrganizationExcel({ keyword: keyword.value, fieldKeys: fieldKeysStr })
      } else {
        await organizationStore.exportOrganizationCsv({ keyword: keyword.value, fieldKeys: fieldKeysStr })
      }
      loadingMsg.destroy()
      message.success('匯出成功')
      showExportSelector.value = false
    } catch (error: any) {
      loadingMsg.destroy()
      message.error(error.message || '匯出失敗')
    } finally {
      isExporting.value = false
    }
  }

  function handleImportClick() {
    importFileList.value = []
    showImportModal.value = true
  }

  async function handleImportSubmit() {
    const file = importFileList.value[0]?.file
    if (!file) {
      message.warning('請選擇 CSV 檔案')
      return
    }
    isImporting.value = true
    try {
      const result = await organizationStore.importOrganizationCsv(file)
      message.success(result?.message || '匯入成功')
      showImportModal.value = false
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || '匯入失敗'
      message.error(errorMsg, { duration: 0, closable: true, keepAliveOnHover: true })
    } finally {
      isImporting.value = false
    }
  }
</script>

<template>
  <div class="organization-management-page">
    <SearchFilter
      v-model:keyword="keyword"
      v-model:filter-values="filterValues"
      :filters="filterConfig"
      :loading="organizationStore.isLoading"
      keyword-placeholder="搜尋機關名稱、代碼..."
      class="mb-4"
      @search="handleSearch"
      @reset="handleReset"
    />

    <NCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span>機關列表</span>
          <NButton type="primary" @click="handleAdd">
            <template #icon>
              <NIcon :component="AddOutline" />
            </template>
            新增機關
          </NButton>
        </div>
      </template>

      <DataTable
        :columns="columns"
        :data="organizationStore.organizationList"
        :loading="organizationStore.isLoading"
        :total="organizationStore.total"
        :page="organizationStore.page"
        :page-size="organizationStore.pageSize"
        :show-export="true"
        :show-csv-export="true"
        :show-import="true"
        :show-refresh="true"
        :scroll-x="scrollX"
        @refresh="handleRefresh"
        @export="handleExport"
        @csv-export="handleCsvExport"
        @import="handleImportClick"
        @update:page="handlePageChange"
        @update:page-size="handlePageSizeChange"
      />
    </NCard>

    <NModal
      v-model:show="showModal"
      :title="modalTitle"
      preset="card"
      style="width: 700px"
      :mask-closable="false"
    >
      <NConfigProvider :theme-overrides="formMode === 'view' ? viewModeThemeOverrides : {}">
        <NForm
          ref="formRef"
          :model="formData"
          :rules="rules"
          :disabled="formMode === 'view'"
          :class="{ 'form-view-mode': formMode === 'view' }"
          label-placement="left"
          label-width="140"
        >
          <NFormItem label="機關代碼" path="code">
            <NInput
              v-model:value="formData.code"
              :placeholder="formMode === 'view' ? '' : '請輸入機關代碼'"
            />
          </NFormItem>
          <NFormItem label="機關名稱" path="name">
            <NInput
              v-model:value="formData.name"
              :placeholder="formMode === 'view' ? '' : '請輸入機關名稱'"
            />
          </NFormItem>
          <NFormItem label="機關簡稱" path="shortName">
            <NInput
              v-model:value="formData.shortName"
              :placeholder="formMode === 'view' ? '' : '請輸入機關簡稱'"
            />
          </NFormItem>
          <NDivider>機關屬性</NDivider>

          <NFormItem label="機關層級" path="orgLevel">
            <NSelect
              v-model:value="formData.orgLevel"
              :options="orgLevelOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇機關層級'"
            />
          </NFormItem>
          <NFormItem label="資安等級" path="securityLevel">
            <NSelect
              v-model:value="formData.securityLevel"
              :options="securityLevelOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇資安等級'"
            />
          </NFormItem>
          <NFormItem label="應設置資安人員數(系統計算)" path="requiredSecurityStaff">
            <NInputNumber
              v-model:value="formData.requiredSecurityStaff"
              disabled
              :placeholder="formMode === 'view' ? '' : '系統自動計算'"
              style="width: 100%"
            />
          </NFormItem>
          <NFormItem label="是否統籌其他機關" path="isCoordinator">
            <NSwitch v-model:value="formData.isCoordinator" />
          </NFormItem>
          <NFormItem
            v-if="formData.isCoordinator"
            label="統籌哪些機關"
            path="coordinatedOrganizationIds"
          >
            <NSelect
              v-model:value="formData.coordinatedOrganizationIds"
              :options="coordinationOptions"
              multiple
              filterable
              :placeholder="formMode === 'view' ? '' : '請選擇被統籌的機關'"
            />
          </NFormItem>
          <NFormItem label="資訊業務由他機關統籌" path="isCoordinatedByOther">
            <NSwitch v-model:value="formData.isCoordinatedByOther" disabled />
          </NFormItem>
          <NFormItem v-if="formData.isCoordinatedByOther" label="統籌辦理機關" path="coordinatorName">
            <NInput :value="formData.coordinatorName ?? ''" disabled />
          </NFormItem>

          <NDivider>員額與單位</NDivider>

          <NFormItem label="編制員額數" path="staffSize">
            <NInputNumber
              v-model:value="formData.staffSize"
              :placeholder="formMode === 'view' ? '' : '請輸入員額數'"
              style="width: 100%"
            />
          </NFormItem>
          <NFormItem label="合計編制員額數(系統計算)" path="totalStaffSize">
            <NInputNumber
              v-model:value="formData.totalStaffSize"
              disabled
              :placeholder="formMode === 'view' ? '' : '系統自動計算'"
              style="width: 100%"
            />
          </NFormItem>
          <NFormItem label="應配置資訊人員數(系統計算)" path="requiredIctStaff">
            <NInputNumber
              v-model:value="formData.requiredIctStaff"
              disabled
              :placeholder="formMode === 'view' ? '' : '系統自動計算'"
              style="width: 100%"
            />
          </NFormItem>
          <NFormItem label="應設立單位類別" path="requiredOrgType">
            <NSelect
              v-model:value="formData.requiredOrgType"
              :options="infoUnitTypeOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇應設立類別'"
            />
          </NFormItem>
          <NFormItem label="目前資訊單位類別" path="currentInfoUnitType">
            <NSelect
              v-model:value="formData.currentInfoUnitType"
              :options="infoUnitTypeOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇目前類別'"
            />
          </NFormItem>
          <NFormItem label="一級單位名稱" path="primaryDeptName">
            <NInput
              v-model:value="formData.primaryDeptName"
              :placeholder="formMode === 'view' ? '' : '請輸入一級單位名稱'"
            />
          </NFormItem>

          <NDivider>聯絡資訊</NDivider>

          <NFormItem label="地址" path="address">
            <NInput
              v-model:value="formData.address"
              :placeholder="formMode === 'view' ? '' : '請輸入地址'"
            />
          </NFormItem>
          <NFormItem label="電話" path="phone">
            <NInput
              v-model:value="formData.phone"
              :placeholder="formMode === 'view' ? '' : '請輸入電話'"
            />
          </NFormItem>
          <NFormItem label="傳真" path="fax">
            <NInput
              v-model:value="formData.fax"
              :placeholder="formMode === 'view' ? '' : '請輸入傳真'"
            />
          </NFormItem>
          <NFormItem label="電子郵件" path="email">
            <NInput
              v-model:value="formData.email"
              :placeholder="formMode === 'view' ? '' : '請輸入電子郵件'"
            />
          </NFormItem>

          <!-- Dynamic Fields -->
          <template v-if="fieldStore.dynamicFields.length > 0">
            <NDivider>擴充欄位</NDivider>
            <DynamicFormItem
              v-for="field in fieldStore.dynamicFields"
              :key="field.id"
              :field="field"
              :model-value="formData.extraData?.[field.fieldKey] ?? ''"
              :disabled="formMode === 'view'"
              @update:model-value="
                (val: any) => {
                  if (!formData.extraData) formData.extraData = {}
                  formData.extraData[field.fieldKey] = val
                }
              "
            />
          </template>
        </NForm>
      </NConfigProvider>

      <template #footer>
        <NSpace justify="end">
          <NButton @click="showModal = false">
            {{ formMode === 'view' ? '關閉' : '取消' }}
          </NButton>
          <NButton
            v-if="formMode !== 'view'"
            type="primary"
            :loading="organizationStore.isLoading"
            @click="handleSubmit"
          >
            確定
          </NButton>
        </NSpace>
      </template>
    </NModal>

    <!-- 匯出欄位選擇 Modal -->
    <ExportFieldSelector
      v-model:show="showExportSelector"
      :fields="fieldStore.visibleFields"
      :export-type="exportType"
      :loading="isExporting"
      @confirm="handleExportConfirm"
    />

    <!-- 匯入 CSV Modal -->
    <NModal
      v-model:show="showImportModal"
      title="匯入機關 CSV"
      preset="card"
      style="width: 500px"
      :mask-closable="false"
    >
      <NUpload v-model:file-list="importFileList" accept=".csv" :max="1" :default-upload="false">
        <NButton>選擇 CSV 檔案</NButton>
      </NUpload>

      <template #footer>
        <NSpace justify="end">
          <NButton @click="showImportModal = false">取消</NButton>
          <NButton
            type="primary"
            :loading="isImporting"
            :disabled="importFileList.length === 0"
            @click="handleImportSubmit"
          >
            開始匯入
          </NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>
