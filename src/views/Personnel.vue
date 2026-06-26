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
    NSwitch,
    NDivider,
    NUpload,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import type { UploadFileInfo } from 'naive-ui'
  import type { DataTableColumns, FormInst, FormRules, SelectOption } from 'naive-ui'
  import { camelCase } from 'lodash-es'
  import { AddOutline, CreateOutline, TrashOutline, EyeOutline } from '@vicons/ionicons5'
  import DataTable from '@/components/common/DataTable.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import DynamicFormItem from '@/components/common/DynamicFormItem.vue'
  import ExportFieldSelector from '@/components/common/ExportFieldSelector.vue'
  import FieldLabel from '@/components/common/FieldLabel.vue'
  import { usePersonnelStore } from '@/stores/personnel'
  import { useOrganizationStore } from '@/stores/organization'
  import { useFieldStore } from '@/stores/field'
  import { useMetadataStore } from '@/stores/metadata'
  import { useUserStore } from '@/stores/user'
  import { useApprovalStore } from '@/stores/approval'
  import type { Personnel, PersonnelCreateRequest } from '@/types/personnel'
  import { parseFieldOptions } from '@/types/field'

  const message = useMessage()
  const dialog = useDialog()
  const personnelStore = usePersonnelStore()
  const organizationStore = useOrganizationStore()
  const fieldStore = useFieldStore()
  const metadataStore = useMetadataStore()
  const userStore = useUserStore()
  const approvalStore = useApprovalStore()

  // DB_MANAGER 可直接儲存，其他角色需送審
  const canDirectEdit = computed(() =>
    userStore.user?.roles.includes('DB_MANAGER') ?? false,
  )

  // 編輯時記錄原始資料，用於計算 diff
  const originalData = ref<Record<string, any> | null>(null)

  const showModal = ref(false)
  const modalTitle = ref('新增人員')
  const formMode = ref<'add' | 'edit' | 'view'>('add')
  const formRef = ref<FormInst | null>(null)
  const editingId = ref<string | null>(null)
  const keyword = ref('')
  const filterValues = ref<Record<string, any>>({})
  const showImportModal = ref(false)
  const importFileList = ref<UploadFileInfo[]>([])
  const isImporting = ref(false)
  const showExportSelector = ref(false)
  const exportType = ref<'csv' | 'excel'>('excel')
  const isExporting = ref(false)

  const formData = ref({
    employeeId: '',
    name: '',
    organizationId: '',

    position: '',
    personnelType: '',
    ictPersonnelType: '',
    grade: null as string | null,
    jobSeries: '',
    hasIctQualification: false,
    gender: null as string | null,
    isDefinedIctPersonnel: false,
    ictSupervisorType: null as string | null,
    hasItJobSeriesQualification: null as boolean | null,
    qualificationCriteria: null as string | null,
    transferCondition: '',
    ictBackground: '',
    trainingStandard: '',
    trainingNote: '',
    phone: '',
    email: '',
    taipeiPassAccount: '',
    isIctContact: false,
    startDate: null as string | null,
    endDate: null as string | null,
    employmentStatus: 'ACTIVE',
    annualTrainingAchieved: false,
    annualSecurityTrainingAchieved: false,
    school: '',
    majorDegree: '',
    note: '',
    attachmentPath: '',
    extraData: {} as Record<string, any>,
  })

  const rules: FormRules = {
    employeeId: [{ required: true, message: '請輸入員工編號', trigger: 'blur' }],
    name: [{ required: true, message: '請輸入姓名', trigger: 'blur' }],
  }

  const employmentStatusOptions = computed(() => metadataStore.getOptions('EmploymentStatus'))
  const gradeOptions = computed(() => metadataStore.getOptions('CivilServiceGrade'))
  const qualificationCriteriaOptions = computed(() => metadataStore.getOptions('IctQualificationCriteria'))
  const genderOptions = computed(() => metadataStore.getOptions('Gender'))
  const ictSupervisorTypeOptions = computed(() => metadataStore.getOptions('IctSupervisorType'))
  const personnelTypeOptions = computed(() => metadataStore.getOptions('PersonnelType'))

  const allIctPersonnelTypeOptions = computed(() => metadataStore.getOptions('IctPersonnelType'))

  const filteredIctPersonnelTypeOptions = computed(() => {
    return allIctPersonnelTypeOptions.value.filter(
      (opt) => (opt.isIctPersonnel as boolean) === formData.value.isDefinedIctPersonnel
    )
  })

  // Watch for changes in isDefinedIctPersonnel to clear incompatible values
  import { watch } from 'vue'
  watch(
    () => formData.value.isDefinedIctPersonnel,
    (newVal) => {
      // Clear ictPersonnelType if it's no longer valid
      const currentType = formData.value.ictPersonnelType
      if (currentType) {
        const isValid = allIctPersonnelTypeOptions.value.find(
          (opt) => opt.value === currentType && (opt.isIctPersonnel as boolean) === newVal
        )
        if (!isValid) {
          formData.value.ictPersonnelType = ''
          formData.value.ictSupervisorType = null // Also clear supervisor type
        }
      } else {
        // If no type selected, ensure supervisor type is cleared if switching to false (though it should be hidden)
        if (!newVal) {
          formData.value.ictSupervisorType = null
        }
      }
    }
  )

  // Watch for ictPersonnelType changes to clear ictSupervisorType
  watch(
    () => formData.value.ictPersonnelType,
    (newVal) => {
      if (newVal !== 'ICT_SUPERVISOR') {
        formData.value.ictSupervisorType = null
      }
    }
  )

  const isItJobSeriesApplicable = computed(() =>
    formData.value.personnelType === 'CIVIL_SERVANT' ||
    formData.value.jobSeries === '資訊處理'
  )

  const hasItJobSeriesQualificationSwitchValue = computed<boolean>({
    get: () => formData.value.hasItJobSeriesQualification ?? false,
    set: (value) => {
      formData.value.hasItJobSeriesQualification = value
    },
  })

  // Sync hasItJobSeriesQualification when applicable condition changes
  watch(isItJobSeriesApplicable, (applicable) => {
    if (applicable) {
      formData.value.hasItJobSeriesQualification = false
    } else {
      formData.value.hasItJobSeriesQualification = null
    }
  })

  const positionOptions = computed<SelectOption[]>(() =>
    personnelStore.positions.map((p) => ({ label: p, value: p }))
  )

  const organizationOptions = computed<SelectOption[]>(() =>
    organizationStore.allOrganizations.map((org) => ({ label: org.name, value: org.id }))
  )

  const filterConfig = computed(() => [])

  // 檢視模式：disabled 文字不反灰
  const viewModeThemeOverrides = {
    Input: { textColorDisabled: 'var(--n-text-color)' },
    InputNumber: { textColorDisabled: 'var(--n-text-color)' },
    Select: { textColorDisabled: 'var(--n-text-color)' },
    DatePicker: { textColorDisabled: 'var(--n-text-color)' },
  }

  // Dynamic Columns
  const columns = computed<DataTableColumns<Personnel>>(() => {
    const cols: DataTableColumns<Personnel> = []

    // Use visible fields from store (already sorted by sortOrder)
    fieldStore.visibleFields.forEach((field) => {
      cols.push({
        title: field.fieldName,
        key: field.fieldKey,
        width: field.fieldKey === 'email' ? 200 : 120, // Example of custom width based on key
        ellipsis: field.fieldKey === 'email' ? { tooltip: true } : undefined,
        render(row: any) {
          const val = field.isDynamic
            ? row.extraData?.[field.fieldKey]
            : (row[camelCase(field.fieldKey)] ?? row[field.fieldKey])

          // Normalize fieldKey to camelCase for consistent comparison
          const normalizedKey = camelCase(field.fieldKey)

          // Custom renderers - use description fields from backend
          if (normalizedKey === 'personnelType') {
            return row.personnelTypeDescription || val || '-'
          }
          if (normalizedKey === 'ictPersonnelType') {
            return row.ictPersonnelTypeDescription || val || '-'
          }
          if (normalizedKey === 'grade') {
            return row.gradeDescription || val || '-'
          }
          if (normalizedKey === 'gender') {
            return row.genderDescription || val || '-'
          }
          if (normalizedKey === 'employmentStatus') {
            return row.employmentStatusDescription || val || '-'
          }
          if (normalizedKey === 'qualificationCriteria') {
            return row.qualificationCriteriaDescription || val || '-'
          }
          if (normalizedKey === 'ictSupervisorType') {
            return row.ictSupervisorTypeDescription || val || '-'
          }
          if (normalizedKey === 'organizationId') {
            return row.organizationName || val || '-'
          }
          if (normalizedKey === 'status') {
            const statusMap: Record<string, string> = {
              ACTIVE: '在職',
              INACTIVE: '離職',
              DRAFT: '草稿',
            }
            return statusMap[val] || val
          }
          // Boolean fields - check fieldType instead of hard-coding names
          if (field.fieldType === 'BOOLEAN') {
            // Explicitly check for boolean value
            if (val === true || val === 'true') return '是'
            if (val === false || val === 'false' || val === null || val === undefined) return '否'
          }

          return val !== null && val !== undefined ? val : '-'
        },
      })
    })

    // Fallback if no fields found
    if (cols.length === 0 && !fieldStore.isLoading) {
      // Add default static columns if store is empty
      cols.push(
        { title: '員工編號', key: 'employeeId', width: 100 },
        { title: '姓名', key: 'name', width: 80 },

        { title: '職稱', key: 'position', width: 100 },
        {
          title: '狀態',
          key: 'status',
          width: 80,
          render: (row) => (row.status === 'ACTIVE' ? '在職' : row.status),
        }
      )
    }

    // Actions column (always at the end)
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
      personnelStore.fetchPersonnelList(),
      personnelStore.fetchPositions(),
      organizationStore.fetchAllOrganizations(),
      fieldStore.fetchFields('personnel'),
      metadataStore.fetchOptions('EmploymentStatus'),
      metadataStore.fetchOptions('CivilServiceGrade'),
      metadataStore.fetchOptions('IctQualificationCriteria'),
      metadataStore.fetchOptions('Gender'),
      metadataStore.fetchOptions('IctSupervisorType'),
      metadataStore.fetchOptions('PersonnelType'),
      metadataStore.fetchOptions('IctPersonnelType'),
    ])
  })

  function handleAdd() {
    editingId.value = null
    modalTitle.value = '新增人員'
    formMode.value = 'add'
    // 初始化動態欄位預設值
    const extraData: Record<string, any> = {}
    fieldStore.dynamicFields.forEach((f) => {
      extraData[f.fieldKey] = f.defaultValue ?? ''
    })
    formData.value = {
      employeeId: '',
      name: '',
      organizationId: '',

      position: '',
      personnelType: '',
      ictPersonnelType: '',
      grade: null,
      jobSeries: '',
      hasIctQualification: false,
      gender: null,
      isDefinedIctPersonnel: false,
      ictSupervisorType: null,
      hasItJobSeriesQualification: null,
      qualificationCriteria: null,
      transferCondition: '',
      ictBackground: '',
      trainingStandard: '',
      trainingNote: '',
      phone: '',
      email: '',
      taipeiPassAccount: '',
      isIctContact: false,
      startDate: null,
      endDate: null,
      employmentStatus: 'ACTIVE',
      annualTrainingAchieved: false,
      annualSecurityTrainingAchieved: false,
      school: '',
      majorDegree: '',
      note: '',
      attachmentPath: '',
      extraData,
    }
    showModal.value = true
  }

  function handleEdit(row: Personnel) {
    editingId.value = row.id
    modalTitle.value = '編輯人員'
    formMode.value = 'edit'
    // 記錄原始資料用於 diff
    // 注意：extraData 必須淺拷貝，否則 formData.extraData 與 originalData.extraData
    // 共用同一參考，編輯時兩邊同步變動，computeDiff 會比不出差異
    originalData.value = { ...row, extraData: { ...(row.extraData || {}) } }
    formData.value = {
      employeeId: row.employeeId,
      name: row.name,
      organizationId: row.organizationId,

      position: row.position,
      personnelType: row.personnelType || '',
      ictPersonnelType: row.ictPersonnelType || '',
      grade: row.grade,
      jobSeries: row.jobSeries || '',
      hasIctQualification: row.hasIctQualification || false,
      gender: row.gender,
      isDefinedIctPersonnel: row.isDefinedIctPersonnel || false,
      ictSupervisorType: row.ictSupervisorType,
      hasItJobSeriesQualification: (row.personnelType === 'CIVIL_SERVANT' || row.jobSeries === '資訊處理') ? (row.hasItJobSeriesQualification ?? null) : null,
      qualificationCriteria: row.qualificationCriteria,
      transferCondition: row.transferCondition || '',
      ictBackground: row.ictBackground || '',
      trainingStandard: row.trainingStandard || '',
      trainingNote: row.trainingNote || '',
      phone: row.phone || '',
      email: row.email || '',
      taipeiPassAccount: row.taipeiPassAccount || '',
      isIctContact: row.isIctContact || false,
      startDate: row.startDate || null,
      endDate: row.endDate || null,
      employmentStatus: row.employmentStatus || 'ACTIVE',
      annualTrainingAchieved: row.annualTrainingAchieved || false,
      annualSecurityTrainingAchieved: row.annualSecurityTrainingAchieved || false,
      school: row.school || '',
      majorDegree: row.majorDegree || '',
      note: row.note || '',
      attachmentPath: row.attachmentPath || '',
      extraData: { ...(row.extraData || {}) },
    }
    showModal.value = true
  }

  function handleView(row: Personnel) {
    editingId.value = row.id
    modalTitle.value = '查看人員'
    formMode.value = 'view'
    formData.value = {
      employeeId: row.employeeId,
      name: row.name,
      organizationId: row.organizationId,

      position: row.position,
      personnelType: row.personnelType || '',
      ictPersonnelType: row.ictPersonnelType || '',
      grade: row.grade,
      jobSeries: row.jobSeries || '',
      hasIctQualification: row.hasIctQualification || false,
      gender: row.gender,
      isDefinedIctPersonnel: row.isDefinedIctPersonnel || false,
      ictSupervisorType: row.ictSupervisorType,
      hasItJobSeriesQualification: (row.personnelType === 'CIVIL_SERVANT' || row.jobSeries === '資訊處理') ? (row.hasItJobSeriesQualification ?? null) : null,
      qualificationCriteria: row.qualificationCriteria,
      transferCondition: row.transferCondition || '',
      ictBackground: row.ictBackground || '',
      trainingStandard: row.trainingStandard || '',
      trainingNote: row.trainingNote || '',
      phone: row.phone || '',
      email: row.email || '',
      taipeiPassAccount: row.taipeiPassAccount || '',
      isIctContact: row.isIctContact || false,
      startDate: row.startDate || null,
      endDate: row.endDate || null,
      employmentStatus: row.employmentStatus || 'ACTIVE',
      annualTrainingAchieved: row.annualTrainingAchieved || false,
      annualSecurityTrainingAchieved: row.annualSecurityTrainingAchieved || false,
      school: row.school || '',
      majorDegree: row.majorDegree || '',
      note: row.note || '',
      attachmentPath: row.attachmentPath || '',
      extraData: row.extraData || {},
    }
    showModal.value = true
  }

  function handleDelete(row: Personnel) {
    dialog.warning({
      title: '確認刪除',
      content: `確定要刪除 ${row.name} 嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await personnelStore.deletePersonnel(row.id)
          message.success('刪除成功')
        } catch (error: any) {
          message.error(error.message || '刪除失敗', {
            duration: 0,
            closable: true,
            keepAliveOnHover: true,
          })
        }
      },
    })
  }

  // 計算 after_data diff（僅包含變更欄位）
  // 正規化：null / undefined / '' / false 視為相同。
  // 原因：handleEdit 將原始 null/undefined 以 `|| ''` 或 `|| false` 做 fallback，
  // 若不正規化，會把「未設定」跟「空字串/false」視為差異。
  // 副作用：使用者未主動切到 true 的布林欄位不會進入 diff，符合「沒有變更」的直覺。
  function normalizeDiffValue(v: any): any {
    if (v === null || v === undefined || v === '' || v === false) return null
    return v
  }
  function computeDiff(): Record<string, any> {
    if (!originalData.value) return { ...formData.value }
    const diff: Record<string, any> = {}
    for (const key of Object.keys(formData.value) as (keyof typeof formData.value)[]) {
      const oldVal = (originalData.value as any)[key]
      const newVal = formData.value[key]
      // 簡單比較（排除 extraData 物件）
      if (key === 'extraData') {
        const extraDiff: Record<string, any> = {}
        const oldExtra = (oldVal || {}) as Record<string, any>
        const newExtra = (newVal || {}) as Record<string, any>
        for (const ek of Object.keys(newExtra)) {
          if (normalizeDiffValue(newExtra[ek]) !== normalizeDiffValue(oldExtra[ek])) {
            extraDiff[ek] = newExtra[ek]
          }
        }
        if (Object.keys(extraDiff).length > 0) {
          diff.extraData = extraDiff
        }
      } else if (
        JSON.stringify(normalizeDiffValue(oldVal)) !==
        JSON.stringify(normalizeDiffValue(newVal))
      ) {
        diff[key] = newVal
      }
    }
    return diff
  }

  // ===== 確認變更 Modal =====
  interface ConfirmPreviewRow {
    key: string
    label: string
    before: string
    after: string
  }
  const showConfirmModal = ref(false)
  const pendingAfterData = ref<Record<string, any>>({})
  const confirmPreview = ref<{ immediate: ConfirmPreviewRow[]; requiresApproval: ConfirmPreviewRow[] }>({
    immediate: [],
    requiresApproval: [],
  })

  const toSnake = (s: string) => s.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())

  function formatPreviewValue(v: any): string {
    if (v === null || v === undefined || v === '') return '—'
    if (typeof v === 'boolean') return v ? '是' : '否'
    if (Array.isArray(v) || typeof v === 'object') {
      try {
        return JSON.stringify(v)
      } catch {
        return '—'
      }
    }
    return String(v)
  }

  // 將 value 轉為 label（下拉／單選／多選等）。未對上時退回 formatPreviewValue。
  function resolveDisplayValue(snakeKey: string, val: any, isDynamic: boolean): string {
    if (val === null || val === undefined || val === '') return '—'

    if (isDynamic) {
      // 動態欄位：以 field_definitions.field_key 找到定義
      const field = fieldStore.fields.find((f) => f.fieldKey === snakeKey && f.isDynamic)
      if (field) {
        if (field.fieldType === 'BOOLEAN') {
          return val === true || val === 'true' ? '是' : '否'
        }
        if (['SELECT', 'MULTI_SELECT', 'RADIO'].includes(field.fieldType)) {
          const options = parseFieldOptions(field.options)
          if (Array.isArray(val)) {
            return val
              .map((v) => options.find((o) => o.value === v)?.label ?? String(v))
              .join(', ')
          }
          const match = options.find((o) => o.value === val)
          if (match?.label) return match.label
        }
      }
      return formatPreviewValue(val)
    }

    // 固定欄位：以 snake_case 對應到 metadata / 下拉選項
    const optionsMap: Record<string, { label: string; value: any }[]> = {
      gender: genderOptions.value as any,
      employment_status: employmentStatusOptions.value as any,
      personnel_type: personnelTypeOptions.value as any,
      ict_personnel_type: allIctPersonnelTypeOptions.value as any,
      grade: gradeOptions.value as any,
      qualification_criteria: qualificationCriteriaOptions.value as any,
      ict_supervisor_type: ictSupervisorTypeOptions.value as any,
      organization_id: organizationOptions.value as any,
    }
    const opts = optionsMap[snakeKey]
    if (opts) {
      const match = opts.find((o) => o.value === val)
      if (match?.label) return String(match.label)
    }
    return formatPreviewValue(val)
  }

  function buildConfirmPreview(afterData: Record<string, any>) {
    const approvalMap = fieldStore.requiresApprovalMap
    const labelByKey: Record<string, string> = {}
    for (const f of fieldStore.fields) {
      labelByKey[f.fieldKey] = f.fieldName
    }

    const immediate: ConfirmPreviewRow[] = []
    const requiresApproval: ConfirmPreviewRow[] = []
    const before = originalData.value

    for (const [key, newVal] of Object.entries(afterData)) {
      if (key === 'extraData') {
        const extra = (newVal || {}) as Record<string, any>
        for (const [ek, eVal] of Object.entries(extra)) {
          const row: ConfirmPreviewRow = {
            key: ek,
            label: labelByKey[ek] || ek,
            before: resolveDisplayValue(ek, before?.extraData?.[ek], true),
            after: resolveDisplayValue(ek, eVal, true),
          }
          if (approvalMap[ek] === false) immediate.push(row)
          else requiresApproval.push(row)
        }
        continue
      }
      const snakeKey = toSnake(key)
      const row: ConfirmPreviewRow = {
        key,
        label: labelByKey[snakeKey] || labelByKey[key] || key,
        before: resolveDisplayValue(snakeKey, before?.[key], false),
        after: resolveDisplayValue(snakeKey, newVal, false),
      }
      if (approvalMap[snakeKey] === false) immediate.push(row)
      else requiresApproval.push(row)
    }
    return { immediate, requiresApproval }
  }

  async function handleSubmit() {
    try {
      await formRef.value?.validate()
    } catch (validationError) {
      return
    }

    if (!isItJobSeriesApplicable.value) {
      formData.value.hasItJobSeriesQualification = null
    }

    // 編輯模式且非 DB_MANAGER：顯示變更確認 Modal
    if (editingId.value && !canDirectEdit.value) {
      const afterData = computeDiff()
      const changedCount =
        Object.keys(afterData).filter((k) => k !== 'extraData').length +
        Object.keys(afterData.extraData || {}).length
      if (changedCount === 0) {
        message.warning('沒有任何修改')
        return
      }
      pendingAfterData.value = afterData
      confirmPreview.value = buildConfirmPreview(afterData)
      showConfirmModal.value = true
      return
    }

    await doSubmit()
  }

  async function doSubmit() {
    try {
      if (editingId.value) {
        if (canDirectEdit.value) {
          // DB_MANAGER：直接更新
          await personnelStore.updatePersonnel({
            id: editingId.value,
            ...formData.value,
          } as any)
          message.success('更新成功')
        }
      } else {
        await personnelStore.createPersonnel(formData.value as PersonnelCreateRequest)
        message.success('新增成功')
      }
      showModal.value = false
    } catch (error: any) {
      handleSubmitError(error)
    }
  }

  // 將 diff 依 requiresApprovalMap 拆成 immediate / approval 兩份
  function splitAfterData(afterData: Record<string, any>) {
    const approvalMap = fieldStore.requiresApprovalMap
    const immediate: Record<string, any> = {}
    const approval: Record<string, any> = {}
    const immediateExtra: Record<string, any> = {}
    const approvalExtra: Record<string, any> = {}

    for (const [key, val] of Object.entries(afterData)) {
      if (key === 'extraData') {
        for (const [ek, ev] of Object.entries((val || {}) as Record<string, any>)) {
          if (approvalMap[ek] === false) immediateExtra[ek] = ev
          else approvalExtra[ek] = ev
        }
        continue
      }
      const snakeKey = toSnake(key)
      if (approvalMap[snakeKey] === false) immediate[key] = val
      else approval[key] = val
    }

    if (Object.keys(immediateExtra).length > 0) immediate.extraData = immediateExtra
    if (Object.keys(approvalExtra).length > 0) approval.extraData = approvalExtra

    const hasImmediate =
      Object.keys(immediate).filter((k) => k !== 'extraData').length > 0 ||
      Object.keys(immediateExtra).length > 0
    const hasApproval =
      Object.keys(approval).filter((k) => k !== 'extraData').length > 0 ||
      Object.keys(approvalExtra).length > 0

    return { immediate, approval, hasImmediate, hasApproval }
  }

  async function handleConfirmSubmit() {
    if (!editingId.value) return
    const { immediate, approval, hasImmediate, hasApproval } = splitAfterData(
      pendingAfterData.value
    )

    try {
      // 即時更新欄位：直接儲存
      // 僅送 diff，避免後端 computeChangedFieldKeys 把 null↔false/''↔null
      // 這類正規化差異誤判為「需審核的變更」而觸發 E1610
      // skipEmptyStrip：diff 中的空字串代表「使用者主動清空」，必須保留到 request 讓後端 Mapper 寫回空值
      if (hasImmediate) {
        await personnelStore.updatePersonnel(
          {
            id: editingId.value,
            ...immediate,
          } as any,
          { skipEmptyStrip: true }
        )
      }

      // 需審核欄位：送上級審核
      if (hasApproval) {
        await approvalStore.submitForApproval({
          organizationId: userStore.user?.organizationId || formData.value.organizationId,
          requestType: 'PERSONNEL_CHANGE',
          entityType: 'PERSONNEL',
          entityId: editingId.value,
          afterData: approval,
        })
      }

      // 成功訊息依實際送出內容調整
      if (hasImmediate && hasApproval) {
        message.success('即時欄位已更新，其他欄位已送出審核申請')
      } else if (hasApproval) {
        message.success('已送出審核申請')
      } else {
        message.success('更新成功')
      }

      showConfirmModal.value = false
      showModal.value = false
    } catch (error: any) {
      handleSubmitError(error)
    }
  }

  function handleSubmitError(error: any) {
    console.error('Submit error:', error)
    const errorCode = error.response?.data?.errorCode
    if (errorCode === 'E1610') {
      // 後端會回傳具體哪些欄位被擋；優先顯示以利排查（未知時退回一般訊息）
      const detail = error.response?.data?.message
      message.error(detail || '該角色須透過審核流程修改資料', { duration: 5000, closable: true })
    } else if (errorCode === 'E1607') {
      message.error('該筆資料已有進行中的審核流程，請等待審核完成', { duration: 5000, closable: true })
    } else {
      const errorMsg = error.response?.data?.message || error.message || '操作失敗'
      message.error(errorMsg, {
        duration: 0,
        closable: true,
        keepAliveOnHover: true,
      })
    }
  }

  async function handleSearch() {
    personnelStore.setSearchParams({
      keyword: keyword.value,
    })
    await personnelStore.fetchPersonnelList()
  }

  async function handleReset() {
    keyword.value = ''
    filterValues.value = {}
    personnelStore.resetSearchParams()
    await personnelStore.fetchPersonnelList()
  }

  async function handlePageChange(page: number) {
    personnelStore.setPage(page)
    await personnelStore.fetchPersonnelList()
  }

  async function handlePageSizeChange(pageSize: number) {
    personnelStore.setPageSize(pageSize)
    await personnelStore.fetchPersonnelList()
  }

  async function handleRefresh() {
    await personnelStore.fetchPersonnelList()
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
        await personnelStore.exportPersonnelExcel({ keyword: keyword.value, fieldKeys: fieldKeysStr })
      } else {
        await personnelStore.exportPersonnelCsv({ keyword: keyword.value, fieldKeys: fieldKeysStr })
      }
      loadingMsg.destroy()
      message.success('匯出成功')
      showExportSelector.value = false
    } catch (error: any) {
      loadingMsg.destroy()
      message.error(error.message || '匯出失敗', {
        duration: 0,
        closable: true,
        keepAliveOnHover: true,
      })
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
      const result = await personnelStore.importPersonnelCsv(file)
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
  <div class="personnel-page">
    <!-- Search Filter -->
    <SearchFilter
      v-model:keyword="keyword"
      v-model:filter-values="filterValues"
      :filters="filterConfig"
      :loading="personnelStore.isLoading"
      keyword-placeholder="搜尋姓名、員工編號..."
      class="mb-4"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- Data Table -->
    <NCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span>人員列表</span>
          <NButton type="primary" @click="handleAdd">
            <template #icon>
              <NIcon :component="AddOutline" />
            </template>
            新增人員
          </NButton>
        </div>
      </template>

      <DataTable
        :columns="columns"
        :data="personnelStore.personnelList"
        :loading="personnelStore.isLoading"
        :total="personnelStore.total"
        :page="personnelStore.page"
        :page-size="personnelStore.pageSize"
        :show-export="true"
        :show-csv-export="true"
        :show-import="true"
        :show-refresh="true"
        :scroll-x="scrollX"
        @update:page="handlePageChange"
        @update:page-size="handlePageSizeChange"
        @refresh="handleRefresh"
        @export="handleExport"
        @csv-export="handleCsvExport"
        @import="handleImportClick"
      />
    </NCard>

    <!-- Add/Edit Modal -->
    <NModal
      v-model:show="showModal"
      :title="modalTitle"
      preset="card"
      style="width: 700px"
      :mask-closable="false"
    >
      <NConfigProvider :theme-overrides="formMode === 'view' ? viewModeThemeOverrides : {}">
        <!-- 圖示說明 -->
        <div v-if="formMode !== 'view'" class="approval-legend">
          <FieldLabel :force-show-icon="true" text="此欄位可即時更新，不需送審" />
        </div>

        <NForm
          ref="formRef"
          :model="formData"
          :rules="rules"
          :disabled="formMode === 'view'"
          :class="{ 'form-view-mode': formMode === 'view' }"
          label-placement="left"
          label-width="140"
        >
          <NFormItem path="employeeId">
            <template #label>
              <FieldLabel field-key="employee_id" text="員工編號" />
            </template>
            <NInput
              v-model:value="formData.employeeId"
              :placeholder="formMode === 'view' ? '' : '請輸入員工編號'"
            />
          </NFormItem>

          <NFormItem path="name">
            <template #label>
              <FieldLabel field-key="name" text="姓名" />
            </template>
            <NInput
              v-model:value="formData.name"
              :placeholder="formMode === 'view' ? '' : '請輸入姓名'"
            />
          </NFormItem>

          <NFormItem path="organizationId">
            <template #label>
              <FieldLabel field-key="organization_id" text="所屬機關" />
            </template>
            <NSelect
              v-model:value="formData.organizationId"
              :options="organizationOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇所屬機關'"
              filterable
            />
          </NFormItem>

          <NFormItem path="gender">
            <template #label>
              <FieldLabel field-key="gender" text="性別" />
            </template>
            <NSelect
              v-model:value="formData.gender"
              :options="genderOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇性別'"
            />
          </NFormItem>

          <NFormItem path="position">
            <template #label>
              <FieldLabel field-key="position" text="職稱" />
            </template>
            <NSelect
              v-model:value="formData.position"
              :options="positionOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇職稱'"
              filterable
              tag
            />
          </NFormItem>

          <NFormItem path="employmentStatus">
            <template #label>
              <FieldLabel field-key="employment_status" text="在職情形" />
            </template>
            <NSelect
              v-model:value="formData.employmentStatus"
              :options="employmentStatusOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇在職情形'"
            />
          </NFormItem>

          <NFormItem path="personnelType">
            <template #label>
              <FieldLabel field-key="personnel_type" text="人員身分" />
            </template>
            <NSelect
              v-model:value="formData.personnelType"
              :options="personnelTypeOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇人員身分'"
            />
          </NFormItem>

          <NFormItem path="email">
            <template #label>
              <FieldLabel field-key="email" text="電子郵件" />
            </template>
            <NInput
              v-model:value="formData.email"
              :placeholder="formMode === 'view' ? '' : '請輸入電子郵件'"
            />
          </NFormItem>

          <NFormItem path="phone">
            <template #label>
              <FieldLabel field-key="phone" text="電話" />
            </template>
            <NInput
              v-model:value="formData.phone"
              :placeholder="formMode === 'view' ? '' : '請輸入電話'"
            />
          </NFormItem>

          <NFormItem path="grade">
            <template #label>
              <FieldLabel field-key="grade" text="職等" />
            </template>
            <NSelect
              v-model:value="formData.grade"
              :options="gradeOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇職等'"
              filterable
            />
          </NFormItem>

          <NFormItem path="jobSeries">
            <template #label>
              <FieldLabel field-key="job_series" text="職務歸系" />
            </template>
            <NInput
              v-model:value="formData.jobSeries"
              :placeholder="formMode === 'view' ? '' : '請輸入職務歸系'"
            />
          </NFormItem>

          <NFormItem path="hasItJobSeriesQualification">
            <template #label>
              <FieldLabel field-key="has_it_job_series_qualification" text="具資訊處理職系資格" />
            </template>
            <template v-if="isItJobSeriesApplicable">
              <NSwitch v-model:value="hasItJobSeriesQualificationSwitchValue" />
            </template>
            <template v-else>
              <span style="color: var(--n-text-color-disabled)">不適用</span>
            </template>
          </NFormItem>

          <NFormItem v-if="formData.hasItJobSeriesQualification" path="transferCondition">
            <template #label>
              <FieldLabel field-key="transfer_condition" text="轉任條件" />
            </template>
            <NInput
              v-model:value="formData.transferCondition"
              type="textarea"
              :placeholder="formMode === 'view' ? '' : '請輸入轉任條件'"
            />
          </NFormItem>

          <NFormItem path="hasIctQualification">
            <template #label>
              <FieldLabel field-key="has_ict_qualification" text="具備資通技術背景" />
            </template>
            <NSwitch v-model:value="formData.hasIctQualification" />
          </NFormItem>

          <NFormItem v-if="formData.hasIctQualification" path="ictBackground">
            <template #label>
              <FieldLabel field-key="ict_background" text="資通技術背景" />
            </template>
            <NInput
              v-model:value="formData.ictBackground"
              type="textarea"
              :placeholder="formMode === 'view' ? '' : '請輸入資通技術背景'"
            />
          </NFormItem>

          <NFormItem v-if="formData.hasIctQualification" path="qualificationCriteria">
            <template #label>
              <FieldLabel field-key="qualification_criteria" text="符合基準條款" />
            </template>
            <NSelect
              v-model:value="formData.qualificationCriteria"
              :options="qualificationCriteriaOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇符合條款'"
            />
          </NFormItem>

          <NFormItem path="isDefinedIctPersonnel">
            <template #label>
              <FieldLabel field-key="is_defined_ict_personnel" text="是否為資通人員" />
            </template>
            <NSwitch v-model:value="formData.isDefinedIctPersonnel" />
          </NFormItem>

          <NFormItem v-if="formData.isDefinedIctPersonnel" path="ictSupervisorType">
            <template #label>
              <FieldLabel field-key="ict_supervisor_type" text="資訊主管類別" />
            </template>
            <NSelect
              v-model:value="formData.ictSupervisorType"
              :options="ictSupervisorTypeOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇資訊主管類別'"
            />
          </NFormItem>

          <NFormItem path="ictPersonnelType">
            <template #label>
              <FieldLabel field-key="ict_personnel_type" text="資通人員角色" />
            </template>
            <NSelect
              v-model:value="formData.ictPersonnelType"
              :options="filteredIctPersonnelTypeOptions"
              :placeholder="formMode === 'view' ? '' : '請選擇資通人員角色'"
            />
          </NFormItem>

          <NFormItem path="taipeiPassAccount">
            <template #label>
              <FieldLabel field-key="taipei_pass_account" text="台北通帳號" />
            </template>
            <NInput
              v-model:value="formData.taipeiPassAccount"
              :placeholder="formMode === 'view' ? '' : '請輸入台北通帳號'"
            />
          </NFormItem>

          <NFormItem path="isIctContact">
            <template #label>
              <FieldLabel field-key="is_ict_contact" text="一條鞭聯繫窗口" />
            </template>
            <NSwitch v-model:value="formData.isIctContact" />
          </NFormItem>

          <NFormItem path="startDate">
            <template #label>
              <FieldLabel field-key="start_date" text="到職日期" />
            </template>
            <NDatePicker
              v-model:formatted-value="formData.startDate"
              value-format="yyyy-MM-dd"
              type="date"
              style="width: 100%"
              :placeholder="formMode === 'view' ? '' : undefined"
            />
          </NFormItem>

          <NFormItem path="endDate">
            <template #label>
              <FieldLabel field-key="end_date" text="離職日期" />
            </template>
            <NDatePicker
              v-model:formatted-value="formData.endDate"
              value-format="yyyy-MM-dd"
              type="date"
              style="width: 100%"
              clearable
              :placeholder="formMode === 'view' ? '' : undefined"
            />
          </NFormItem>

          <NDivider>訓練與學歷</NDivider>

          <NFormItem path="annualTrainingAchieved">
            <template #label>
              <FieldLabel field-key="annual_training_achieved" text="年度訓練基準達成" />
            </template>
            <NSwitch v-model:value="formData.annualTrainingAchieved" />
          </NFormItem>

          <NFormItem path="annualSecurityTrainingAchieved">
            <template #label>
              <FieldLabel field-key="annual_security_training_achieved" text="年度資安訓練達成" />
            </template>
            <NSwitch v-model:value="formData.annualSecurityTrainingAchieved" />
          </NFormItem>

          <NFormItem path="trainingStandard">
            <template #label>
              <FieldLabel field-key="training_standard" text="訓練基準" />
            </template>
            <NInput
              v-model:value="formData.trainingStandard"
              :placeholder="formMode === 'view' ? '' : '請輸入訓練基準'"
            />
          </NFormItem>

          <NFormItem path="trainingNote">
            <template #label>
              <FieldLabel field-key="training_note" text="訓練備註" />
            </template>
            <NInput
              v-model:value="formData.trainingNote"
              type="textarea"
              :placeholder="formMode === 'view' ? '' : '請輸入訓練備註'"
            />
          </NFormItem>

          <NFormItem path="school">
            <template #label>
              <FieldLabel field-key="school" text="畢業學校" />
            </template>
            <NInput
              v-model:value="formData.school"
              :placeholder="formMode === 'view' ? '' : '請輸入畢業學校'"
            />
          </NFormItem>

          <NFormItem path="majorDegree">
            <template #label>
              <FieldLabel field-key="major_degree" text="科系所及學位" />
            </template>
            <NInput
              v-model:value="formData.majorDegree"
              :placeholder="formMode === 'view' ? '' : '請輸入科系所及學位'"
            />
          </NFormItem>

          <NFormItem path="note">
            <template #label>
              <FieldLabel field-key="note" text="備註" />
            </template>
            <NInput
              v-model:value="formData.note"
              type="textarea"
              :placeholder="formMode === 'view' ? '' : '請輸入備註'"
            />
          </NFormItem>

          <!-- 動態欄位區塊 -->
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
            :loading="personnelStore.isLoading"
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
      title="匯入人員 CSV"
      preset="card"
      style="width: 500px"
      :mask-closable="false"
    >
      <NUpload
        v-model:file-list="importFileList"
        accept=".csv"
        :max="1"
        :default-upload="false"
      >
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

    <!-- 確認變更 Modal -->
    <NModal
      v-model:show="showConfirmModal"
      title="確認變更"
      preset="card"
      style="width: 640px"
      :mask-closable="false"
    >
      <!-- 即時更新欄位 -->
      <div v-if="confirmPreview.immediate.length > 0" class="confirm-section confirm-section--immediate">
        <div class="confirm-section__title">即時更新欄位</div>
        <table class="confirm-table">
          <thead>
            <tr>
              <th>欄位</th>
              <th>原始值</th>
              <th>修改後值</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in confirmPreview.immediate" :key="'i-' + row.key">
              <td class="confirm-table__label">{{ row.label }}</td>
              <td class="confirm-table__before">{{ row.before }}</td>
              <td class="confirm-table__after confirm-table__after--immediate">{{ row.after }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 需審核欄位 -->
      <div v-if="confirmPreview.requiresApproval.length > 0" class="confirm-section confirm-section--approval">
        <div class="confirm-section__title">需審核欄位</div>
        <table class="confirm-table">
          <thead>
            <tr>
              <th>欄位</th>
              <th>原始值</th>
              <th>修改後值</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in confirmPreview.requiresApproval" :key="'a-' + row.key">
              <td class="confirm-table__label">{{ row.label }}</td>
              <td class="confirm-table__before">{{ row.before }}</td>
              <td class="confirm-table__after confirm-table__after--approval">{{ row.after }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="confirmPreview.requiresApproval.length > 0" class="confirm-note">
        以上<span class="confirm-note__highlight">黃色欄位</span>修改將送上級審核。審核期間資料不變動。通過後生效。
      </p>

      <template #footer>
        <NSpace justify="end">
          <NButton @click="showConfirmModal = false">返回修改</NButton>
          <NButton
            type="primary"
            :loading="personnelStore.isLoading"
            @click="handleConfirmSubmit"
          >
            {{ confirmPreview.requiresApproval.length > 0 ? '送出送審' : '確認' }}
          </NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped>
  .approval-legend {
    display: flex;
    justify-content: flex-end;
    color: #18a0a0;
    font-size: 13px;
    margin-bottom: 12px;
  }

  .confirm-section {
    border-radius: 6px;
    padding: 12px 14px;
    margin-bottom: 12px;
    border: 1px solid transparent;
  }
  .confirm-section--immediate {
    background-color: #eafaf1;
    border-color: #c6ebd3;
  }
  .confirm-section--approval {
    background-color: #fdf3e2;
    border-color: #f5d8a5;
  }
  .confirm-section__title {
    font-weight: 600;
    margin-bottom: 8px;
  }
  .confirm-section--immediate .confirm-section__title {
    color: #2d8659;
  }
  .confirm-section--approval .confirm-section__title {
    color: #b47200;
  }

  .confirm-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    background: #fff;
    border-radius: 4px;
    overflow: hidden;
  }
  .confirm-table th,
  .confirm-table td {
    border: 1px solid #e5e7eb;
    padding: 6px 10px;
    text-align: left;
    vertical-align: top;
  }
  .confirm-table th {
    background-color: #f8fafc;
    font-weight: 500;
    color: #475569;
  }
  .confirm-table__label {
    width: 28%;
    font-weight: 500;
    color: #334155;
  }
  .confirm-table__before {
    width: 36%;
    color: #64748b;
  }
  .confirm-table__after {
    width: 36%;
    font-weight: 500;
  }
  .confirm-table__after--immediate {
    color: #16825d;
  }
  .confirm-table__after--approval {
    color: #b94a00;
  }

  .confirm-note {
    font-size: 12px;
    color: #6b7280;
    margin: 12px 0 0;
  }
  .confirm-note__highlight {
    color: #dc2626;
    font-weight: 500;
  }
</style>
