<script setup lang="ts">
  import { ref, h, onMounted, computed } from 'vue'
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
    NDatePicker,
    NInputNumber,
    NDivider,
    NUpload,
    NSpin,
    NText,
    NTag,
    NSwitch,
    NAlert,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import type { DataTableColumns, FormInst, FormRules, UploadFileInfo, SelectOption } from 'naive-ui'
  import {
    AddOutline,
    CreateOutline,
    TrashOutline,
    EyeOutline,
    CloudUploadOutline,
    CloudDownloadOutline,
    DocumentOutline,
    SendOutline,
  } from '@vicons/ionicons5'
  import DataTable from '@/components/common/DataTable.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import StatusTag from '@/components/common/StatusTag.vue'
  import { useTrainingStore } from '@/stores/training'
  import { usePersonnelStore } from '@/stores/personnel'
  import { useUserStore } from '@/stores/user'
  import { useApprovalStore } from '@/stores/approval'
  import type { TrainingRecord, TrainingFile, TrainingRecordCreateRequest } from '@/types/training'
  import { TRAINING_TYPE_OPTIONS } from '@/types/training'
  import trainingApi from '@/api/training'

  const message = useMessage()
  const dialog = useDialog()
  const trainingStore = useTrainingStore()
  const personnelStore = usePersonnelStore()
  const userStore = useUserStore()
  const approvalStore = useApprovalStore()

  const canDirectEdit = computed(() =>
    userStore.user?.roles.includes('DB_MANAGER') ?? false,
  )
  const canManage = computed(() => userStore.isAdmin || userStore.isManager)
  // 一般使用者：僅能查看與上傳自己的訓練紀錄，上傳後需走審核
  const isGeneralUser = computed(() => !canManage.value)

  const originalRecordData = ref<Record<string, any> | null>(null)

  // Modal state
  const showModal = ref(false)
  const modalTitle = ref('新增訓練紀錄')
  const formMode = ref<'add' | 'edit' | 'view'>('add')
  const formRef = ref<FormInst | null>(null)
  const editingId = ref<string | null>(null)

  // Search state
  const keyword = ref('')
  const filterYear = ref<number | null>(null)
  const filterType = ref<string | null>(null)

  // Import state
  const showImportModal = ref(false)
  const importFileList = ref<UploadFileInfo[]>([])
  const importLoading = ref(false)
  const importResult = ref<{ totalRows: number; successCount: number; errorCount: number; errors: string[] } | null>(null)

  // File upload state
  const uploadFileList = ref<UploadFileInfo[]>([])

  // Form
  const formData = ref({
    personnelId: null as string | null,
    trainingYear: new Date().getFullYear(),
    trainingName: '',
    trainingType: null as string | null,
    trainingHours: null as number | null,
    trainingDate: null as number | null,
    trainingLocation: '',
    trainingProvider: '',
    isCompleted: false,
  })

  const rules: FormRules = {
    personnelId: [{ required: true, message: '請選擇人員', trigger: 'change' }],
    trainingYear: [{ required: true, type: 'number', message: '請輸入訓練年度', trigger: 'blur' }],
    trainingName: [{ required: true, message: '請輸入訓練名稱', trigger: 'blur' }],
  }

  const viewModeThemeOverrides = {
    Input: { textColorDisabled: 'var(--n-text-color)' },
    Select: { textColorDisabled: 'var(--n-text-color)' },
    DatePicker: { textColorDisabled: 'var(--n-text-color)' },
    InputNumber: { textColorDisabled: 'var(--n-text-color)' },
  }

  const personnelOptions = computed(() =>
    personnelStore.personnelList.map((p) => ({
      label: `${p.name} (${p.employeeId})`,
      value: p.id,
    })),
  )

  const yearOptions = computed<SelectOption[]>(() =>
    trainingStore.availableYears.map((y) => ({ label: String(y), value: y })),
  )

  // Table columns
  const columns = computed<DataTableColumns<TrainingRecord>>(() => {
    const cols: DataTableColumns<TrainingRecord> = []

    // 一般使用者只看自己的紀錄，不需要顯示人員姓名欄位
    if (!isGeneralUser.value) {
      cols.push({ title: '人員姓名', key: 'personnelName', width: 100 })
    }

    cols.push(
      { title: '訓練年度', key: 'trainingYear', width: 90 },
      { title: '訓練名稱', key: 'trainingName', width: 200, ellipsis: { tooltip: true } },
      {
        title: '訓練類型',
        key: 'trainingType',
        width: 100,
        render: (row) => row.trainingTypeDescription || row.trainingType || '-',
      },
      { title: '時數', key: 'trainingHours', width: 70, render: (row) => row.trainingHours != null ? String(row.trainingHours) : '-' },
      { title: '訓練日期', key: 'trainingDate', width: 110, render: (row) => row.trainingDate || '-' },
      { title: '訓練機構', key: 'trainingProvider', width: 130, ellipsis: { tooltip: true }, render: (row) => row.trainingProvider || '-' },
      {
        title: '完成',
        key: 'isCompleted',
        width: 70,
        render: (row) => h(NTag, { type: row.isCompleted ? 'success' : 'default', size: 'small', bordered: false }, () => row.isCompleted ? '是' : '否'),
      },
      {
        title: '審核狀態',
        key: 'approvalStatus',
        width: 100,
        render: (row) => h(StatusTag, { status: row.approvalStatus as any }),
      },
    )

    cols.push({
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render(row) {
        const buttons = [
          h(NButton, { size: 'small', quaternary: true, onClick: () => handleView(row) },
            { icon: () => h(NIcon, null, () => h(EyeOutline)) }),
        ]

        // 管理者：一律可編輯；一般使用者：僅可編輯已核准的自己紀錄（編輯後走審核流程）
        const canEditRow = !isGeneralUser.value || row.approvalStatus === 'APPROVED'
        if (canEditRow) {
          buttons.push(
            h(NButton, { size: 'small', quaternary: true, onClick: () => handleEdit(row) },
              { icon: () => h(NIcon, null, () => h(CreateOutline)) }),
          )
        }

        // 手動送審與刪除：僅管理者可操作
        if (!isGeneralUser.value) {
          if (row.approvalStatus === 'DRAFT' || row.approvalStatus === 'REJECTED') {
            buttons.push(
              h(NButton, { size: 'small', quaternary: true, type: 'info', onClick: () => handleSubmitForReview(row) },
                { icon: () => h(NIcon, null, () => h(SendOutline)) }),
            )
          }

          if (canManage.value) {
            buttons.push(
              h(NButton, { size: 'small', quaternary: true, type: 'error', onClick: () => handleDelete(row) },
                { icon: () => h(NIcon, null, () => h(TrashOutline)) }),
            )
          }
        }

        return h(NSpace, { size: 'small' }, () => buttons)
      },
    })

    return cols
  })

  const scrollX = computed(() =>
    columns.value.reduce((acc, col) => acc + (Number(col.width) || 120), 0),
  )

  // Lifecycle
  onMounted(async () => {
    const tasks: Promise<any>[] = [
      trainingStore.fetchList(),
      trainingStore.fetchYears(),
    ]
    // 一般使用者不需要（也無權限）取得完整人員清單
    if (!isGeneralUser.value) {
      tasks.push(personnelStore.fetchPersonnelList({ size: 100 }))
    }
    await Promise.all(tasks)
  })

  // Handlers — CRUD

  function resetForm() {
    formData.value = {
      personnelId: null,
      trainingYear: new Date().getFullYear(),
      trainingName: '',
      trainingType: null,
      trainingHours: null,
      trainingDate: null,
      trainingLocation: '',
      trainingProvider: '',
      isCompleted: false,
    }
    uploadFileList.value = []
    trainingStore.currentFiles = []
  }

  function handleAdd() {
    editingId.value = null
    modalTitle.value = isGeneralUser.value ? '上傳訓練紀錄（送審）' : '新增訓練紀錄'
    formMode.value = 'add'
    resetForm()
    // 一般使用者：自動帶入自己的 personnelId（後端也會強制覆寫，此處僅為 UI 顯示）
    if (isGeneralUser.value && userStore.user?.personnelId) {
      formData.value.personnelId = userStore.user.personnelId
    }
    showModal.value = true
  }

  function handleEdit(row: TrainingRecord) {
    editingId.value = row.id
    modalTitle.value = '編輯訓練紀錄'
    formMode.value = 'edit'
    originalRecordData.value = { ...row }
    populateForm(row)
    showModal.value = true
    trainingStore.fetchFiles(row.id)
  }

  function handleView(row: TrainingRecord) {
    editingId.value = row.id
    modalTitle.value = '查看訓練紀錄'
    formMode.value = 'view'
    populateForm(row)
    showModal.value = true
    trainingStore.fetchFiles(row.id)
  }

  function populateForm(row: TrainingRecord) {
    formData.value = {
      personnelId: row.personnelId,
      trainingYear: row.trainingYear,
      trainingName: row.trainingName,
      trainingType: row.trainingType,
      trainingHours: row.trainingHours,
      trainingDate: row.trainingDate ? new Date(row.trainingDate).getTime() : null,
      trainingLocation: row.trainingLocation || '',
      trainingProvider: row.trainingProvider || '',
      isCompleted: row.isCompleted,
    }
    uploadFileList.value = []
  }

  function handleDelete(row: TrainingRecord) {
    dialog.warning({
      title: '確認刪除',
      content: `確定要刪除「${row.trainingName}」嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await trainingStore.remove(row.id)
          message.success('刪除成功')
        } catch (error: any) {
          message.error(error.response?.data?.message || error.message || '刪除失敗', { duration: 0, closable: true, keepAliveOnHover: true })
        }
      },
    })
  }

  function handleSubmitForReview(row: TrainingRecord) {
    dialog.info({
      title: '送出審核',
      content: `確定要將「${row.trainingName}」送出審核嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await approvalStore.submitForApproval({
            organizationId: userStore.user?.organizationId || '',
            requestType: 'TRAINING_CHANGE',
            entityType: 'TRAINING',
            entityId: row.id,
            afterData: { ...row },
          })
          message.success('已送出審核')
          await trainingStore.fetchList()
        } catch (error: any) {
          message.error(error.response?.data?.message || error.message || '送審失敗', { duration: 0, closable: true, keepAliveOnHover: true })
        }
      },
    })
  }

  const toDateStr = (ts: number | null): string | undefined => {
    if (!ts) return undefined
    const d = new Date(ts)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  function computeDiff(): Record<string, any> {
    const current: Record<string, any> = {
      trainingYear: formData.value.trainingYear,
      trainingName: formData.value.trainingName,
      trainingType: formData.value.trainingType,
      trainingHours: formData.value.trainingHours,
      trainingDate: toDateStr(formData.value.trainingDate),
      trainingLocation: formData.value.trainingLocation,
      trainingProvider: formData.value.trainingProvider,
      isCompleted: formData.value.isCompleted,
    }
    if (!originalRecordData.value) return current
    const diff: Record<string, any> = {}
    for (const [key, val] of Object.entries(current)) {
      const oldVal = (originalRecordData.value as any)[key]
      if (JSON.stringify(oldVal) !== JSON.stringify(val)) {
        diff[key] = val
      }
    }
    return diff
  }

  async function handleSubmit() {
    try {
      await formRef.value?.validate()
    } catch {
      return
    }

    try {
      if (editingId.value) {
        if (canDirectEdit.value) {
          await trainingStore.update(editingId.value, {
            trainingYear: formData.value.trainingYear,
            trainingName: formData.value.trainingName || undefined,
            trainingType: formData.value.trainingType as any,
            trainingHours: formData.value.trainingHours ?? undefined,
            trainingDate: toDateStr(formData.value.trainingDate),
            trainingLocation: formData.value.trainingLocation || undefined,
            trainingProvider: formData.value.trainingProvider || undefined,
            isCompleted: formData.value.isCompleted,
          })
          message.success('更新成功')
        } else {
          const afterData = computeDiff()
          if (Object.keys(afterData).length === 0) {
            message.warning('沒有任何修改')
            return
          }
          await approvalStore.submitForApproval({
            organizationId: userStore.user?.organizationId || '',
            requestType: 'TRAINING_CHANGE',
            entityType: 'TRAINING',
            entityId: editingId.value,
            afterData,
          })
          message.success('已送出審核申請')
        }
      } else {
        await trainingStore.create({
          // 一般使用者由後端強制覆寫為自己的 personnelId；此處帶什麼值都可以，
          // 但為了讓後端 @Valid 檢查通過，前端先帶自己的 personnelId
          personnelId: (isGeneralUser.value
            ? userStore.user?.personnelId
            : formData.value.personnelId) || '',
          trainingYear: formData.value.trainingYear,
          trainingName: formData.value.trainingName,
          trainingType: formData.value.trainingType as any,
          trainingHours: formData.value.trainingHours ?? undefined,
          trainingDate: toDateStr(formData.value.trainingDate),
          trainingLocation: formData.value.trainingLocation || undefined,
          trainingProvider: formData.value.trainingProvider || undefined,
          isCompleted: formData.value.isCompleted,
        } as TrainingRecordCreateRequest)
        message.success(isGeneralUser.value ? '已上傳並送出審核' : '新增成功')
      }
      showModal.value = false
      // 送出成功後重新拉取列表，讓剛異動的資料立即反映（不需手動 F5）
      await trainingStore.fetchList()
    } catch (error: any) {
      const errorCode = error.response?.data?.errorCode
      if (errorCode === 'E1610') {
        message.error('該角色須透過審核流程修改資料', { duration: 5000, closable: true })
      } else if (errorCode === 'E1607') {
        message.error('該筆資料已有進行中的審核流程，請等待審核完成', { duration: 5000, closable: true })
      } else {
        message.error(error.response?.data?.message || error.message || '操作失敗', { duration: 0, closable: true, keepAliveOnHover: true })
      }
    }
  }

  // Handlers — Pagination & Search

  async function handlePageChange(page: number) {
    trainingStore.setPage(page)
    await trainingStore.fetchList()
  }

  async function handlePageSizeChange(pageSize: number) {
    trainingStore.setPageSize(pageSize)
    await trainingStore.fetchList()
  }

  async function handleRefresh() {
    await trainingStore.fetchList()
  }

  async function handleSearch() {
    trainingStore.setSearchParams({
      keyword: keyword.value || undefined,
      year: filterYear.value ?? undefined,
      trainingType: filterType.value as any ?? undefined,
    })
    trainingStore.setPage(1)
    await trainingStore.fetchList()
  }

  async function handleReset() {
    keyword.value = ''
    filterYear.value = null
    filterType.value = null
    trainingStore.resetSearchParams()
    await trainingStore.fetchList()
  }

  // Handlers — Excel Import/Export

  async function handleExport() {
    try {
      await trainingApi.exportExcel({
        keyword: keyword.value || undefined,
        year: filterYear.value ?? undefined,
        trainingType: filterType.value as any ?? undefined,
      })
      message.success('匯出成功')
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || '匯出失敗')
    }
  }

  function openImportModal() {
    importFileList.value = []
    importResult.value = null
    showImportModal.value = true
  }

  async function handleImport() {
    const fileInfo = importFileList.value[0]
    if (!fileInfo?.file) {
      message.warning('請選擇 Excel 檔案')
      return
    }
    importLoading.value = true
    try {
      importResult.value = await trainingApi.importExcel(fileInfo.file)
      if (importResult.value.errorCount === 0) {
        message.success(`成功匯入 ${importResult.value.successCount} 筆`)
        showImportModal.value = false
      } else {
        message.warning(`匯入 ${importResult.value.successCount} 筆成功，${importResult.value.errorCount} 筆失敗`)
      }
      await trainingStore.fetchList()
      await trainingStore.fetchYears()
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || '匯入失敗')
    } finally {
      importLoading.value = false
    }
  }

  // Handlers — File management

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function handleBeforeUpload({ file }: { file: UploadFileInfo }): boolean {
    const rawFile = file.file
    if (!rawFile) return false
    if (rawFile.type !== 'application/pdf') {
      message.error('僅允許上傳 PDF 格式檔案')
      return false
    }
    if (rawFile.size > 10 * 1024 * 1024) {
      message.error('檔案大小不可超過 10MB')
      return false
    }
    return true
  }

  async function handleUpload({ file }: { file: UploadFileInfo }) {
    if (!editingId.value || !file.file) return
    try {
      await trainingStore.uploadFile(editingId.value, file.file)
      message.success('檔案上傳成功')
      uploadFileList.value = []
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || '上傳失敗', { duration: 0, closable: true, keepAliveOnHover: true })
    }
  }

  async function handlePreviewFile(file: TrainingFile) {
    if (!editingId.value) return
    try {
      const blob = await trainingApi.downloadFile(editingId.value, file.id)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || '取得預覽連結失敗')
    }
  }

  function handleDeleteFile(file: TrainingFile) {
    if (!editingId.value) return
    const recordId = editingId.value
    dialog.warning({
      title: '確認刪除',
      content: `確定要刪除檔案「${file.originalName}」嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await trainingStore.deleteFile(recordId, file.id)
          message.success('檔案刪除成功')
        } catch (error: any) {
          message.error(error.response?.data?.message || error.message || '刪除失敗')
        }
      },
    })
  }
</script>

<template>
  <div class="training-page">
    <!-- Search / Filter Bar -->
    <NCard class="mb-4" size="small">
      <NSpace align="center" :wrap="true">
        <NInput
          v-model:value="keyword"
          placeholder="搜尋訓練名稱、機構、人員..."
          style="width: 260px"
          clearable
          @keyup.enter="handleSearch"
        />
        <NSelect
          v-model:value="filterYear"
          :options="yearOptions"
          placeholder="年度"
          clearable
          style="width: 120px"
        />
        <NSelect
          v-model:value="filterType"
          :options="TRAINING_TYPE_OPTIONS"
          placeholder="訓練類型"
          clearable
          style="width: 140px"
        />
        <NButton type="primary" @click="handleSearch">搜尋</NButton>
        <NButton @click="handleReset">重設</NButton>
      </NSpace>
    </NCard>

    <!-- Data Table -->
    <NCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span>{{ isGeneralUser ? '我的訓練紀錄' : '訓練紀錄列表' }}</span>
          <NSpace>
            <NButton v-if="!isGeneralUser" @click="handleExport">
              <template #icon>
                <NIcon :component="CloudDownloadOutline" />
              </template>
              匯出 Excel
            </NButton>
            <NButton v-if="canManage" @click="openImportModal">
              <template #icon>
                <NIcon :component="CloudUploadOutline" />
              </template>
              匯入 Excel
            </NButton>
            <NButton type="primary" @click="handleAdd">
              <template #icon>
                <NIcon :component="AddOutline" />
              </template>
              {{ isGeneralUser ? '上傳訓練紀錄' : '新增' }}
            </NButton>
          </NSpace>
        </div>
      </template>

      <DataTable
        :columns="columns"
        :data="trainingStore.trainingList"
        :loading="trainingStore.isLoading"
        :total="trainingStore.total"
        :page="trainingStore.page"
        :page-size="trainingStore.pageSize"
        :show-export="false"
        :show-refresh="true"
        :scroll-x="scrollX"
        @update:page="handlePageChange"
        @update:page-size="handlePageSizeChange"
        @refresh="handleRefresh"
      />
    </NCard>

    <!-- Add/Edit/View Modal -->
    <NModal
      v-model:show="showModal"
      :title="modalTitle"
      preset="card"
      style="width: 800px"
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
          label-width="120"
        >
          <NAlert
            v-if="isGeneralUser && formMode === 'add'"
            type="info"
            class="mb-3"
            :show-icon="true"
          >
            您上傳的訓練紀錄將自動送出審核，審核通過後才會正式登錄。
          </NAlert>

          <NFormItem v-if="!isGeneralUser" label="人員" path="personnelId">
            <NSelect
              v-model:value="formData.personnelId"
              :options="personnelOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇人員'"
              :disabled="formMode !== 'add'"
              filterable
            />
          </NFormItem>

          <NFormItem label="訓練年度" path="trainingYear">
            <NInputNumber
              v-model:value="formData.trainingYear"
              :placeholder="formMode === 'view' ? '' : '請輸入年度'"
              :min="2000"
              :max="2100"
              style="width: 100%"
            />
          </NFormItem>

          <NFormItem label="訓練名稱" path="trainingName">
            <NInput
              v-model:value="formData.trainingName"
              :placeholder="formMode === 'view' ? '' : '請輸入訓練名稱'"
            />
          </NFormItem>

          <NFormItem label="訓練類型" path="trainingType">
            <NSelect
              v-model:value="formData.trainingType"
              :options="TRAINING_TYPE_OPTIONS"
              :placeholder="formMode === 'view' ? '' : '請選擇訓練類型'"
              clearable
            />
          </NFormItem>

          <NFormItem label="訓練時數" path="trainingHours">
            <NInputNumber
              v-model:value="formData.trainingHours"
              :placeholder="formMode === 'view' ? '' : '請輸入時數'"
              :min="0"
              :precision="2"
              style="width: 100%"
            />
          </NFormItem>

          <NFormItem label="訓練日期" path="trainingDate">
            <NDatePicker
              v-model:value="formData.trainingDate"
              type="date"
              :placeholder="formMode === 'view' ? '' : '請選擇日期'"
              style="width: 100%"
            />
          </NFormItem>

          <NFormItem label="訓練地點" path="trainingLocation">
            <NInput
              v-model:value="formData.trainingLocation"
              :placeholder="formMode === 'view' ? '' : '請輸入訓練地點'"
            />
          </NFormItem>

          <NFormItem label="訓練機構" path="trainingProvider">
            <NInput
              v-model:value="formData.trainingProvider"
              :placeholder="formMode === 'view' ? '' : '請輸入訓練機構'"
            />
          </NFormItem>

          <NFormItem label="是否完成" path="isCompleted">
            <NSwitch v-model:value="formData.isCompleted" />
          </NFormItem>
        </NForm>

        <!-- File Management (edit/view mode only) -->
        <template v-if="editingId">
          <NDivider>附件管理</NDivider>

          <div v-if="formMode !== 'view'" class="mb-4">
            <NUpload
              v-model:file-list="uploadFileList"
              accept=".pdf"
              :max="1"
              :default-upload="false"
              @before-upload="handleBeforeUpload"
              @change="({ file }: { file: UploadFileInfo }) => { if (file.status === 'pending') handleUpload({ file }) }"
            >
              <NButton>
                <template #icon>
                  <NIcon :component="CloudUploadOutline" />
                </template>
                選擇 PDF 檔案上傳
              </NButton>
            </NUpload>
            <NText depth="3" class="text-xs mt-1">僅支援 PDF 格式，單檔上限 10MB</NText>
          </div>

          <NSpin :show="trainingStore.isFileLoading">
            <div v-if="trainingStore.currentFiles.length === 0 && !trainingStore.isFileLoading" class="text-center py-4">
              <NText depth="3">尚無附件</NText>
            </div>
            <div v-for="file in trainingStore.currentFiles" :key="file.id" class="file-item">
              <div class="file-info">
                <NIcon :component="DocumentOutline" class="mr-2" />
                <span class="file-name">{{ file.originalName }}</span>
                <NTag size="small" :bordered="false" class="ml-2">{{ formatFileSize(file.fileSize) }}</NTag>
                <NText depth="3" class="ml-2 text-xs">{{ file.uploadedBy }} / {{ file.createdAt?.substring(0, 10) }}</NText>
              </div>
              <NSpace size="small">
                <NButton size="small" @click="handlePreviewFile(file)">預覽</NButton>
                <NButton
                  v-if="formMode !== 'view'"
                  size="small"
                  quaternary
                  type="error"
                  @click="handleDeleteFile(file)"
                >
                  刪除
                </NButton>
              </NSpace>
            </div>
          </NSpin>
        </template>
      </NConfigProvider>

      <template #footer>
        <NSpace justify="end">
          <NButton @click="showModal = false">{{ formMode === 'view' ? '關閉' : '取消' }}</NButton>
          <NButton
            v-if="formMode !== 'view'"
            type="primary"
            :loading="trainingStore.isLoading"
            @click="handleSubmit"
          >
            {{
              (formMode === 'edit' && !canDirectEdit) || (formMode === 'add' && isGeneralUser)
                ? '送出審核'
                : '確定'
            }}
          </NButton>
        </NSpace>
      </template>
    </NModal>

    <!-- Import Modal -->
    <NModal
      v-model:show="showImportModal"
      title="匯入訓練紀錄"
      preset="card"
      style="width: 600px"
      :mask-closable="false"
    >
      <NSpace vertical>
        <NText>請上傳 Excel (.xlsx) 檔案，欄位順序：人員編號、訓練年度、訓練名稱、訓練類型、訓練時數、訓練日期、訓練地點、訓練機構、是否完成</NText>

        <NUpload
          v-model:file-list="importFileList"
          accept=".xlsx,.xls"
          :max="1"
          :default-upload="false"
        >
          <NButton>選擇 Excel 檔案</NButton>
        </NUpload>

        <NAlert v-if="importResult && importResult.errorCount > 0" type="warning" title="部分匯入失敗">
          <div style="max-height: 200px; overflow-y: auto">
            <div v-for="(err, idx) in importResult.errors" :key="idx" class="text-xs">{{ err }}</div>
          </div>
        </NAlert>
      </NSpace>

      <template #footer>
        <NSpace justify="end">
          <NButton @click="showImportModal = false">取消</NButton>
          <NButton type="primary" :loading="importLoading" @click="handleImport">開始匯入</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped>
  .training-page {
    padding: 0;
  }

  .file-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border: 1px solid var(--n-border-color, #e0e0e6);
    border-radius: 6px;
    margin-bottom: 8px;
  }

  .file-info {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  .file-name {
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 250px;
  }

  .form-view-mode :deep(.n-input__border),
  .form-view-mode :deep(.n-input__state-border) {
    border-color: transparent !important;
  }
</style>
