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
    NDivider,
    NUpload,
    NSpin,
    NText,
    NTag,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import type { DataTableColumns, FormInst, FormRules, UploadFileInfo } from 'naive-ui'
  import {
    AddOutline,
    CreateOutline,
    TrashOutline,
    EyeOutline,
    CloudUploadOutline,
    DocumentOutline,
    SendOutline,
  } from '@vicons/ionicons5'
  import DataTable from '@/components/common/DataTable.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import StatusTag from '@/components/common/StatusTag.vue'
  import { useCertificateStore } from '@/stores/certificate'
  import { usePersonnelStore } from '@/stores/personnel'
  import { useUserStore } from '@/stores/user'
  import { useApprovalStore } from '@/stores/approval'
  import type { Certificate, CertificateCreateRequest, CertificateFile } from '@/types/certificate'
  import { CERTIFICATE_TYPE_OPTIONS } from '@/types/certificate'
  import certificateApi from '@/api/certificate'

  const message = useMessage()
  const dialog = useDialog()
  const certificateStore = useCertificateStore()
  const personnelStore = usePersonnelStore()
  const userStore = useUserStore()
  const approvalStore = useApprovalStore()

  // DB_MANAGER 可直接儲存，其他角色需送審
  const canDirectEdit = computed(() =>
    userStore.user?.roles.includes('DB_MANAGER') ?? false,
  )

  // 編輯時記錄原始資料，用於計算 diff
  const originalCertData = ref<Record<string, any> | null>(null)

  // Modal state
  const showModal = ref(false)
  const modalTitle = ref('新增證照')
  const formMode = ref<'add' | 'edit' | 'view'>('add')
  const formRef = ref<FormInst | null>(null)
  const editingId = ref<string | null>(null)
  const keyword = ref('')
  const filterValues = ref<Record<string, any>>({})

  // File upload state
  const uploadFileList = ref<UploadFileInfo[]>([])

  const canManage = computed(() => userStore.isAdmin || userStore.isManager)

  // Form
  const formData = ref({
    personnelId: null as string | null,
    certificateType: null as string | null,
    certificateName: '',
    issuingAuthority: '',
    certificateNumber: '',
    issueDate: null as number | null,
    expiryDate: null as number | null,
  })

  const rules: FormRules = {
    personnelId: [{ required: true, message: '請選擇人員', trigger: 'change' }],
    certificateType: [{ required: true, message: '請選擇證照類型', trigger: 'change' }],
    certificateName: [{ required: true, message: '請輸入證照名稱', trigger: 'blur' }],
  }

  // View mode theme: make disabled inputs look like plain text
  const viewModeThemeOverrides = {
    Input: { textColorDisabled: 'var(--n-text-color)' },
    Select: { textColorDisabled: 'var(--n-text-color)' },
    DatePicker: { textColorDisabled: 'var(--n-text-color)' },
  }

  // Personnel options for the select
  const personnelOptions = computed(() =>
    personnelStore.personnelList.map((p) => ({
      label: `${p.name} (${p.employeeId})`,
      value: p.id,
    })),
  )

  // Table columns
  const columns = computed<DataTableColumns<Certificate>>(() => {
    const cols: DataTableColumns<Certificate> = [
      { title: '證照名稱', key: 'certificateName', width: 200, ellipsis: { tooltip: true } },
      {
        title: '證照類型',
        key: 'certificateType',
        width: 180,
        render: (row) => row.certificateTypeDescription || row.certificateType || '-',
      },
      { title: '持有人', key: 'personnelName', width: 100 },
      { title: '證照編號', key: 'certificateNumber', width: 130, render: (row) => row.certificateNumber || '-' },
      { title: '發照日期', key: 'issueDate', width: 110, render: (row) => row.issueDate || '-' },
      {
        title: '到期日期',
        key: 'expiryDate',
        width: 110,
        render: (row) => {
          if (!row.expiryDate) return '-'
          if (row.expired) return h(NText, { type: 'error' }, () => row.expiryDate)
          if (row.expiringSoon) return h(NText, { type: 'warning' }, () => row.expiryDate)
          return row.expiryDate
        },
      },
      {
        title: '狀態',
        key: 'status',
        width: 80,
        render: (row) => h(StatusTag, { status: row.status as any }),
      },
      {
        title: '審核狀態',
        key: 'approvalStatus',
        width: 100,
        render: (row) => h(StatusTag, { status: row.approvalStatus as any }),
      },
    ]

    // 操作欄
    cols.push({
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render(row) {
        const buttons = [
          h(
            NButton,
            { size: 'small', quaternary: true, onClick: () => handleView(row) },
            { icon: () => h(NIcon, null, () => h(EyeOutline)) },
          ),
          h(
            NButton,
            { size: 'small', quaternary: true, onClick: () => handleEdit(row) },
            { icon: () => h(NIcon, null, () => h(CreateOutline)) },
          ),
        ]

        // 送審按鈕
        if (row.approvalStatus === 'DRAFT' || row.approvalStatus === 'REJECTED') {
          buttons.push(
            h(
              NButton,
              {
                size: 'small',
                quaternary: true,
                type: 'info',
                onClick: () => handleSubmitForReview(row),
              },
              { icon: () => h(NIcon, null, () => h(SendOutline)) },
            ),
          )
        }

        // 刪除按鈕（僅管理者）
        if (canManage.value) {
          buttons.push(
            h(
              NButton,
              {
                size: 'small',
                quaternary: true,
                type: 'error',
                onClick: () => handleDelete(row),
              },
              { icon: () => h(NIcon, null, () => h(TrashOutline)) },
            ),
          )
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
    await Promise.all([
      certificateStore.fetchCertificateList(),
      personnelStore.fetchPersonnelList({ size: 100 }),
    ])
  })

  // Handlers — CRUD

  function resetForm() {
    formData.value = {
      personnelId: null,
      certificateType: null,
      certificateName: '',
      issuingAuthority: '',
      certificateNumber: '',
      issueDate: null,
      expiryDate: null,
    }
    uploadFileList.value = []
    certificateStore.currentFiles = []
  }

  function handleAdd() {
    editingId.value = null
    modalTitle.value = '新增證照'
    formMode.value = 'add'
    resetForm()
    showModal.value = true
  }

  function handleEdit(row: Certificate) {
    editingId.value = row.id
    modalTitle.value = '編輯證照'
    formMode.value = 'edit'
    originalCertData.value = { ...row }
    populateForm(row)
    showModal.value = true
    certificateStore.fetchFiles(row.id)
  }

  function handleView(row: Certificate) {
    editingId.value = row.id
    modalTitle.value = '查看證照'
    formMode.value = 'view'
    populateForm(row)
    showModal.value = true
    certificateStore.fetchFiles(row.id)
  }

  function populateForm(row: Certificate) {
    formData.value = {
      personnelId: row.personnelId,
      certificateType: row.certificateType,
      certificateName: row.certificateName,
      issuingAuthority: row.issuingAuthority || '',
      certificateNumber: row.certificateNumber || '',
      issueDate: row.issueDate ? new Date(row.issueDate).getTime() : null,
      expiryDate: row.expiryDate ? new Date(row.expiryDate).getTime() : null,
    }
    uploadFileList.value = []
  }

  function handleDelete(row: Certificate) {
    dialog.warning({
      title: '確認刪除',
      content: `確定要刪除「${row.certificateName}」嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await certificateStore.deleteCertificate(row.id)
          message.success('刪除成功')
        } catch (error: any) {
          message.error(error.response?.data?.message || error.message || '刪除失敗', {
            duration: 0,
            closable: true,
            keepAliveOnHover: true,
          })
        }
      },
    })
  }

  function handleSubmitForReview(row: Certificate) {
    dialog.info({
      title: '送出審核',
      content: `確定要將「${row.certificateName}」送出審核嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await approvalStore.submitForApproval({
            organizationId: userStore.user?.organizationId || '',
            requestType: 'CERTIFICATE_CHANGE',
            entityType: 'CERTIFICATE',
            entityId: row.id,
            afterData: { ...row },
          })
          message.success('已送出審核')
          await certificateStore.fetchCertificateList()
        } catch (error: any) {
          message.error(error.response?.data?.message || error.message || '送審失敗', {
            duration: 0,
            closable: true,
            keepAliveOnHover: true,
          })
        }
      },
    })
  }

  const toDateStr = (ts: number | null): string | undefined => {
    if (!ts) return undefined
    const d = new Date(ts)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  // 計算 cert 編輯 diff
  function computeCertDiff(): Record<string, any> {
    const current: Record<string, any> = {
      certificateType: formData.value.certificateType,
      certificateName: formData.value.certificateName,
      issuingAuthority: formData.value.issuingAuthority,
      certificateNumber: formData.value.certificateNumber,
      issueDate: toDateStr(formData.value.issueDate),
      expiryDate: toDateStr(formData.value.expiryDate),
    }
    if (!originalCertData.value) return current
    const diff: Record<string, any> = {}
    for (const [key, val] of Object.entries(current)) {
      const oldVal = (originalCertData.value as any)[key]
      // 日期欄位比較需要 normalize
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
          // DB_MANAGER：直接更新
          await certificateStore.updateCertificate(editingId.value, {
            certificateType: formData.value.certificateType || undefined,
            certificateName: formData.value.certificateName || undefined,
            issuingAuthority: formData.value.issuingAuthority || undefined,
            certificateNumber: formData.value.certificateNumber || undefined,
            issueDate: toDateStr(formData.value.issueDate),
            expiryDate: toDateStr(formData.value.expiryDate),
          })
          message.success('更新成功')
        } else {
          // 其他角色：送出審核
          const afterData = computeCertDiff()
          if (Object.keys(afterData).length === 0) {
            message.warning('沒有任何修改')
            return
          }
          await approvalStore.submitForApproval({
            organizationId: userStore.user?.organizationId || '',
            requestType: 'CERTIFICATE_CHANGE',
            entityType: 'CERTIFICATE',
            entityId: editingId.value,
            afterData,
          })
          message.success('已送出審核申請')
        }
      } else {
        await certificateStore.createCertificate({
          personnelId: formData.value.personnelId!,
          certificateType: formData.value.certificateType!,
          certificateName: formData.value.certificateName,
          issuingAuthority: formData.value.issuingAuthority || undefined,
          certificateNumber: formData.value.certificateNumber || undefined,
          issueDate: toDateStr(formData.value.issueDate),
          expiryDate: toDateStr(formData.value.expiryDate),
        } as CertificateCreateRequest)
        message.success('新增成功')
      }
      showModal.value = false
    } catch (error: any) {
      const errorCode = error.response?.data?.errorCode
      if (errorCode === 'E1610') {
        message.error('該角色須透過審核流程修改資料', { duration: 5000, closable: true })
      } else if (errorCode === 'E1607') {
        message.error('該筆資料已有進行中的審核流程，請等待審核完成', { duration: 5000, closable: true })
      } else {
        const errorMsg = error.response?.data?.message || error.message || '操作失敗'
        message.error(errorMsg, { duration: 0, closable: true, keepAliveOnHover: true })
      }
    }
  }

  // Handlers — Pagination & Search

  async function handlePageChange(page: number) {
    certificateStore.setPage(page)
    await certificateStore.fetchCertificateList()
  }

  async function handlePageSizeChange(pageSize: number) {
    certificateStore.setPageSize(pageSize)
    await certificateStore.fetchCertificateList()
  }

  async function handleRefresh() {
    await certificateStore.fetchCertificateList()
  }

  async function handleSearch() {
    certificateStore.setSearchParams({
      keyword: keyword.value || undefined,
    })
    certificateStore.setPage(1)
    await certificateStore.fetchCertificateList()
  }

  async function handleReset() {
    keyword.value = ''
    filterValues.value = {}
    certificateStore.resetSearchParams()
    await certificateStore.fetchCertificateList()
  }

  // Handlers — 檔案管理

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
      await certificateStore.uploadFile(editingId.value, file.file)
      message.success('檔案上傳成功')
      uploadFileList.value = []
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || '上傳失敗', {
        duration: 0,
        closable: true,
        keepAliveOnHover: true,
      })
    }
  }

  async function handlePreviewFile(file: CertificateFile) {
    if (!editingId.value) return
    try {
      const blob = await certificateApi.downloadFile(editingId.value, file.id)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || '取得預覽連結失敗')
    }
  }

  function handleDeleteFile(file: CertificateFile) {
    if (!editingId.value) return
    const certId = editingId.value
    dialog.warning({
      title: '確認刪除',
      content: `確定要刪除檔案「${file.originalName}」嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await certificateStore.deleteFile(certId, file.id)
          message.success('檔案刪除成功')
        } catch (error: any) {
          message.error(error.response?.data?.message || error.message || '刪除失敗')
        }
      },
    })
  }
</script>

<template>
  <div class="certificate-page">
    <!-- Search Filter -->
    <SearchFilter
      v-model:keyword="keyword"
      v-model:filter-values="filterValues"
      :filters="[]"
      :loading="certificateStore.isLoading"
      keyword-placeholder="搜尋持有人姓名、員工編號、證照名稱..."
      class="mb-4"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- Data Table -->
    <NCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span>證照列表</span>
          <NButton type="primary" @click="handleAdd">
            <template #icon>
              <NIcon :component="AddOutline" />
            </template>
            新增證照
          </NButton>
        </div>
      </template>

      <DataTable
        :columns="columns"
        :data="certificateStore.certificateList"
        :loading="certificateStore.isLoading"
        :total="certificateStore.total"
        :page="certificateStore.page"
        :page-size="certificateStore.pageSize"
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
          <NFormItem label="持有人" path="personnelId">
            <NSelect
              v-model:value="formData.personnelId"
              :options="personnelOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇人員'"
              :disabled="formMode !== 'add'"
              filterable
            />
          </NFormItem>

          <NFormItem label="證照類型" path="certificateType">
            <NSelect
              v-model:value="formData.certificateType"
              :options="CERTIFICATE_TYPE_OPTIONS"
              :placeholder="formMode === 'view' ? '' : '請選擇證照類型'"
            />
          </NFormItem>

          <NFormItem label="證照名稱" path="certificateName">
            <NInput
              v-model:value="formData.certificateName"
              :placeholder="formMode === 'view' ? '' : '請輸入證照名稱'"
            />
          </NFormItem>

          <NFormItem label="發照機關" path="issuingAuthority">
            <NInput
              v-model:value="formData.issuingAuthority"
              :placeholder="formMode === 'view' ? '' : '請輸入發照機關'"
            />
          </NFormItem>

          <NFormItem label="證照編號" path="certificateNumber">
            <NInput
              v-model:value="formData.certificateNumber"
              :placeholder="formMode === 'view' ? '' : '請輸入證照編號'"
            />
          </NFormItem>

          <NFormItem label="發照日期" path="issueDate">
            <NDatePicker
              v-model:value="formData.issueDate"
              type="date"
              :placeholder="formMode === 'view' ? '' : '請選擇發照日期'"
              style="width: 100%"
            />
          </NFormItem>

          <NFormItem label="到期日期" path="expiryDate">
            <NDatePicker
              v-model:value="formData.expiryDate"
              type="date"
              :placeholder="formMode === 'view' ? '' : '請選擇到期日期'"
              style="width: 100%"
            />
          </NFormItem>
        </NForm>

        <!-- 附件管理區塊（僅 edit/view 模式） -->
        <template v-if="editingId">
          <NDivider>附件管理</NDivider>

          <!-- 上傳區 -->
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

          <!-- 已上傳檔案列表 -->
          <NSpin :show="certificateStore.isFileLoading">
            <div v-if="certificateStore.currentFiles.length === 0 && !certificateStore.isFileLoading" class="text-center py-4">
              <NText depth="3">尚無附件</NText>
            </div>
            <div v-for="file in certificateStore.currentFiles" :key="file.id" class="file-item">
              <div class="file-info">
                <NIcon :component="DocumentOutline" class="mr-2" />
                <span class="file-name">{{ file.originalName }}</span>
                <NTag size="small" :bordered="false" class="ml-2">{{ formatFileSize(file.fileSize) }}</NTag>
                <NText depth="3" class="ml-2 text-xs">{{ file.uploadedBy }} / {{ file.createdAt?.substring(0, 10) }}</NText>
              </div>
              <NSpace size="small">
                <NButton size="small" @click="handlePreviewFile(file)">
                  預覽
                </NButton>
                <NButton
                  v-if="formMode !== 'view' && canManage"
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
            :loading="certificateStore.isLoading"
            @click="handleSubmit"
          >
            {{ formMode === 'edit' && !canDirectEdit ? '送出審核' : '確定' }}
          </NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped>
  .certificate-page {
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
