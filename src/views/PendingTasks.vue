<script setup lang="ts">
  import { ref, h, onMounted, computed } from 'vue'
  import {
    NCard,
    NButton,
    NIcon,
    NSpace,
    NModal,
    NInput,
    NDescriptions,
    NDescriptionsItem,
    NDivider,
    NSpin,
    NForm,
    NFormItem,
    NTabs,
    NTabPane,
    NSelect,
    NCheckboxGroup,
    NCheckbox,
    NTag,
    NBadge,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import type { DataTableColumns, FormInst } from 'naive-ui'
  import { EyeOutline } from '@vicons/ionicons5'
  import DataTable from '@/components/common/DataTable.vue'
  import SearchFilter from '@/components/common/SearchFilter.vue'
  import StatusTag from '@/components/common/StatusTag.vue'
  import ApprovalTimeline from '@/components/common/ApprovalTimeline.vue'
  import ApprovalFlowHint from '@/components/common/ApprovalFlowHint.vue'
  import DataDiffView from '@/components/common/DataDiffView.vue'
  import { useApprovalStore } from '@/stores/approval'
  import { useUserStore } from '@/stores/user'
  import { useMetadataStore } from '@/stores/metadata'
  import fieldApi from '@/api/field'
  import { parseFieldOptions, type FieldDefinition } from '@/types/field'
  import type { ApprovalFlow, RequestType } from '@/types/approval'
  import { ROLE_LABEL_MAP, type BackendRole } from '@/types/user'
  import { TRAINING_TYPE_OPTIONS } from '@/types/training'
  import { CERTIFICATE_TYPE_OPTIONS } from '@/types/certificate'
  import metadataApi from '@/api/metadata'

  const message = useMessage()
  const dialog = useDialog()
  const approvalStore = useApprovalStore()
  const userStore = useUserStore()
  const metadataStore = useMetadataStore()

  // snake_case → camelCase（與後端 field_ui_config.field_key 對齊時使用）
  function snakeToCamelKey(s: string): string {
    return s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())
  }

  // TRAINING / CERTIFICATE 因不走 field_definitions，於前端提供欄位中文對照
  // wording 對齊 TrainingManagement.vue / CertificateManagement.vue 的表單欄位
  const TRAINING_FIELD_LABELS: Record<string, string> = {
    trainingYear: '訓練年度',
    trainingName: '訓練名稱',
    trainingType: '訓練類型',
    trainingHours: '訓練時數',
    trainingDate: '訓練日期',
    trainingLocation: '訓練地點',
    trainingProvider: '訓練機構',
    isCompleted: '是否完成',
  }

  const CERTIFICATE_FIELD_LABELS: Record<string, string> = {
    certificateType: '證照類型',
    certificateName: '證照名稱',
    issuingAuthority: '發照機關',
    certificateNumber: '證照編號',
    issueDate: '發照日期',
    expiryDate: '到期日期',
  }

  // 系統欄位、描述欄位、計算欄位 — 審核詳情顯示時過濾掉，讓使用者只看到實際異動的業務欄位
  const HIDDEN_SYSTEM_FIELDS = [
    'id',
    'createdAt',
    'createdBy',
    'updatedAt',
    'updatedBy',
    'approvalStatus',
    'status',
    'personnelId',
    'personnelName',
    'employeeId',
    'organizationId',
    'organizationName',
    // 描述欄位（後端可能一併回傳 value 與 description，避免重複）
    'personnelTypeDescription',
    'ictPersonnelTypeDescription',
    'employmentStatusDescription',
    'genderDescription',
    'gradeDescription',
    'qualificationCriteriaDescription',
    'ictSupervisorTypeDescription',
    'trainingTypeDescription',
    'certificateTypeDescription',
    'statusDescription',
    // 證照計算欄位（後端回傳但非使用者修改的）
    'expired',
    'expiringSoon',
    'daysUntilExpiry',
    // 檔案/統計欄位
    'attachmentPath',
    'filePath',
    'certificateCount',
    'trainingRecordCount',
  ]

  // PERSONNEL 欄位 → 後端 /api/metadata/enums/{name} 的 enum 名稱
  // （MetadataController 會把分隔符號去掉後 lower-case，故使用連字號寫法可讀性較好）
  const PERSONNEL_ENUM_MAP: Record<string, string> = {
    gender: 'gender',
    grade: 'civil-service-grade',
    personnelType: 'personnel-type',
    ictPersonnelType: 'ict-personnel-type',
    qualificationCriteria: 'ict-qualification-criteria',
  }

  // 依 snapshot.entityType 對應的資料表名稱
  const currentTableName = computed(() => {
    const entityType = approvalStore.currentFlow?.snapshot?.entityType
    switch (entityType) {
      case 'PERSONNEL':
        return 'personnel'
      case 'ORGANIZATION':
        return 'organization'
      default:
        return null
    }
  })

  // 依目前案件的 entityType 載入對應欄位定義，供 DataDiffView 顯示欄位中文名
  const fieldDefinitions = ref<FieldDefinition[]>([])
  async function loadFieldLabels(tableName: string | null) {
    if (!tableName) {
      fieldDefinitions.value = []
      return
    }
    try {
      fieldDefinitions.value = await fieldApi.getByTableName(tableName)
    } catch {
      fieldDefinitions.value = []
    }
  }

  // PERSONNEL 的 enum 值（gender/grade/personnelType 等）需要透過 metadata API 取得中文 label；
  // 這裡觸發載入並透過 cache 避免重複請求。
  // metadataStore.getOptions 是響應式的（cache ref），computed 會在載入完成後自動重算。
  const personnelEnumsVersion = ref(0)
  async function loadPersonnelEnums(entityType: string | undefined) {
    if (entityType !== 'PERSONNEL') return
    const enumNames = Object.values(PERSONNEL_ENUM_MAP)
    await Promise.allSettled(enumNames.map((n) => metadataStore.fetchOptions(n)))
    personnelEnumsVersion.value++
  }

  // afterData key 包含：
  //   - 固定欄位：afterData 裡是 camelCase（e.g. personnelType）
  //   - 動態欄位：afterData.extraData 內為原始 fieldKey
  // field_ui_config.field_key 在 personnel 已被正規化為 snake_case，因此兩個方向都要建立對應。
  const diffFieldLabels = computed<Record<string, string>>(() => {
    const map: Record<string, string> = {}
    fieldDefinitions.value.forEach((f) => {
      map[f.fieldKey] = f.fieldName
      const camel = snakeToCamelKey(f.fieldKey)
      if (camel !== f.fieldKey) {
        map[camel] = f.fieldName
      }
    })
    // TRAINING / CERTIFICATE 無對應 field_definitions，補上靜態對照
    const entityType = approvalStore.currentFlow?.snapshot?.entityType
    if (entityType === 'TRAINING') Object.assign(map, TRAINING_FIELD_LABELS)
    if (entityType === 'CERTIFICATE') Object.assign(map, CERTIFICATE_FIELD_LABELS)
    return map
  })

  // 依 entityType 組出 enum 值 → label 的轉換函式
  // - PERSONNEL：先用 /api/metadata/enums/{name}（PERSONNEL_ENUM_MAP 指定）；若 field_definitions 也有 options 則補上
  // - TRAINING：trainingType 用 TRAINING_TYPE_OPTIONS
  // - CERTIFICATE：certificateType 用 CERTIFICATE_TYPE_OPTIONS
  const diffValueFormatters = computed<Record<string, (v: any) => string>>(() => {
    // 讀取 version 讓 computed 在 metadata 載入後重算
    void personnelEnumsVersion.value

    const map: Record<string, (v: any) => string> = {}
    const entityType = approvalStore.currentFlow?.snapshot?.entityType

    // PERSONNEL enum — 透過 metadata API 的 cache 取得
    if (entityType === 'PERSONNEL') {
      for (const [fieldKey, enumName] of Object.entries(PERSONNEL_ENUM_MAP)) {
        const opts = metadataStore.getOptions(enumName)
        if (!opts.length) continue
        const lookup = new Map(opts.map((o) => [String(o.value), o.label]))
        const fn = (v: any) => {
          if (v == null || v === '') return ''
          return lookup.get(String(v)) ?? String(v)
        }
        map[fieldKey] = fn
      }
    }

    // field_definitions.options（動態欄位；若後端日後補上 options 即生效）
    fieldDefinitions.value.forEach((f) => {
      if (!f.options) return
      const opts = parseFieldOptions(f.options)
      if (opts.length === 0) return
      const lookup = new Map(opts.map((o) => [String(o.value), o.label]))
      const fn = (v: any) => {
        if (v == null || v === '') return ''
        return lookup.get(String(v)) ?? String(v)
      }
      if (!map[f.fieldKey]) map[f.fieldKey] = fn
      const camel = snakeToCamelKey(f.fieldKey)
      if (camel !== f.fieldKey && !map[camel]) map[camel] = fn
    })

    if (entityType === 'TRAINING') {
      const tLookup = new Map(TRAINING_TYPE_OPTIONS.map((o) => [o.value, o.label]))
      map.trainingType = (v) => (v == null || v === '' ? '' : tLookup.get(v) ?? String(v))
    }
    if (entityType === 'CERTIFICATE') {
      const cLookup = new Map(CERTIFICATE_TYPE_OPTIONS.map((o) => [o.value, o.label]))
      map.certificateType = (v) => (v == null || v === '' ? '' : cLookup.get(v) ?? String(v))
    }

    return map
  })

  // Tab 控制
  const activeTab = ref<'pending' | 'my-submissions'>('pending')

  // 搜尋/篩選
  const keyword = ref('')
  const filterValues = ref<Record<string, any>>({})
  const myKeyword = ref('')
  const myFilterValues = ref<Record<string, any>>({})
  const requestTypeOptions = ref<{ label: string; value: string }[]>([])

  // 待審核案件 SearchFilter：申請類型已由上方四張分類卡片提供，不再重複在搜尋欄出現
  const filters = computed(() => [])

  const statusFilterOptions = [
    { label: '已送出', value: 'SUBMITTED' },
    { label: '審核中', value: 'REVIEWING' },
    { label: '已核准', value: 'APPROVED' },
    { label: '已退回', value: 'REJECTED' },
    { label: '不通過', value: 'CLOSED' },
  ]

  // 我的送審案件 SearchFilter：同樣移除申請類型，只保留狀態過濾
  const myFilters = computed(() => [
    {
      key: 'status',
      label: '狀態',
      type: 'select' as const,
      options: statusFilterOptions,
    },
  ])

  // ===== 分類卡片（四分類：人員/證照/訓練/權限） =====
  //
  // 設計：selectedCategory 是唯一真相源（從 filterValues 衍生的純 computed）。
  // - 下拉選擇 + 按搜尋 → SearchFilter emit update:filter-values → filterValues 變更 → selectedCategory 自動反映
  // - 點卡片 → toggleCategory 寫 filterValues.requestType + 立刻 emit 搜尋事件 → 同上
  // 這樣無論從哪一側觸發，都走「filterValues 是 source of truth」→ 卡片 class 從它衍生，避免 watcher 漏觸發。

  const selectedCategory = computed<RequestType | null>(() => {
    const source = activeTab.value === 'pending'
      ? filterValues.value.requestType
      : myFilterValues.value.requestType
    return (source || null) as RequestType | null
  })

  function toggleCategory(rt: string) {
    const currentRef = activeTab.value === 'pending' ? filterValues : myFilterValues
    const currentVal = currentRef.value.requestType
    const newVal = currentVal === rt ? undefined : rt
    // 以整份 replace 確保 reactivity 與子元件 SearchFilter 的 watcher 能正確同步
    currentRef.value = { ...currentRef.value, requestType: newVal }
    pendingPage.value = 1
    myPage.value = 1
  }

  function getCategoryCount(rt: string): number {
    if (activeTab.value === 'pending') {
      return approvalStore.pendingCounts[rt] ?? 0
    }
    return approvalStore.mySubmissionCounts[rt]?.total ?? 0
  }

  // ===== 待審清單 =====

  const filteredPendingList = computed(() => {
    let list = approvalStore.allPendingList
    if (keyword.value) {
      const kw = keyword.value.toLowerCase()
      list = list.filter(
        (f) =>
          f.applicantName?.toLowerCase().includes(kw) ||
          f.organizationName?.toLowerCase().includes(kw) ||
          f.requestTypeDescription?.toLowerCase().includes(kw),
      )
    }
    if (filterValues.value.requestType) {
      list = list.filter((f) => f.requestType === filterValues.value.requestType)
    }
    return [...list].sort((a, b) => {
      const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0
      const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0
      return tb - ta
    })
  })

  const pendingPageSize = ref(20)
  const pendingPage = ref(1)
  const pagedPendingList = computed(() => {
    const start = (pendingPage.value - 1) * pendingPageSize.value
    return filteredPendingList.value.slice(start, start + pendingPageSize.value)
  })
  const pendingTotal = computed(() => filteredPendingList.value.length)

  // ===== 我的送審 =====

  const filteredMyList = computed(() => {
    let list = approvalStore.allMySubmissions
    if (myKeyword.value) {
      const kw = myKeyword.value.toLowerCase()
      list = list.filter(
        (f) =>
          f.organizationName?.toLowerCase().includes(kw) ||
          f.requestTypeDescription?.toLowerCase().includes(kw),
      )
    }
    if (myFilterValues.value.requestType) {
      list = list.filter((f) => f.requestType === myFilterValues.value.requestType)
    }
    if (myFilterValues.value.status) {
      list = list.filter((f) => f.status === myFilterValues.value.status)
    }
    return [...list].sort((a, b) => {
      const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0
      const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0
      return tb - ta
    })
  })

  const myPageSize = ref(20)
  const myPage = ref(1)
  const pagedMyList = computed(() => {
    const start = (myPage.value - 1) * myPageSize.value
    return filteredMyList.value.slice(start, start + myPageSize.value)
  })
  const myTotal = computed(() => filteredMyList.value.length)

  // ===== DataTable columns =====

  function createColumns(showApplicant: boolean): DataTableColumns<ApprovalFlow> {
    const cols: DataTableColumns<ApprovalFlow> = [
      {
        title: '申請類型',
        key: 'requestTypeDescription',
        width: 140,
      },
    ]

    if (showApplicant) {
      cols.push({
        title: '申請人',
        key: 'applicantName',
        width: 100,
        render: (row) => row.applicantName || '—',
      })
    }

    cols.push(
      {
        title: '機關',
        key: 'organizationName',
        width: 180,
      },
      {
        title: '提交時間',
        key: 'submittedAt',
        width: 160,
        render: (row) => {
          if (!row.submittedAt) return '—'
          return new Date(row.submittedAt).toLocaleString('zh-TW', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        },
      },
      {
        title: '狀態',
        key: 'status',
        width: 100,
        render: (row) =>
          h(StatusTag, { status: row.status, text: row.statusDescription }),
      },
      {
        title: '進度',
        key: 'progress',
        width: 80,
        render: (row) => `${row.steps?.filter((s: any) => s.status === 'APPROVED').length ?? 0}/${row.totalSteps}`,
      },
      {
        title: '操作',
        key: 'actions',
        width: 80,
        render: (row) =>
          h(
            NButton,
            {
              size: 'small',
              quaternary: true,
              type: 'info',
              onClick: () => openDetail(row),
            },
            {
              icon: () => h(NIcon, null, { default: () => h(EyeOutline) }),
              default: () => '查看',
            },
          ),
      },
    )

    return cols
  }

  const pendingColumns = createColumns(true)
  const myColumns = createColumns(false)

  // 詳情 Modal
  const showDetailModal = ref(false)

  async function openDetail(flow: ApprovalFlow) {
    isEditingResubmit.value = false
    resubmitAfterData.value = {}
    fieldDefinitions.value = []
    showDetailModal.value = true
    try {
      await approvalStore.fetchFlowById(flow.id)
      await loadFieldLabels(currentTableName.value)
      await loadPersonnelEnums(approvalStore.currentFlow?.snapshot?.entityType)
    } catch (error: any) {
      message.error(error?.message || '載入詳情失敗')
      showDetailModal.value = false
    }
  }

  // 依 snapshot.entityType 決定目標資料的欄位標題
  const targetEntityLabel = computed(() => {
    const entityType = approvalStore.currentFlow?.snapshot?.entityType
    switch (entityType) {
      case 'PERSONNEL':
      case 'CERTIFICATE':
      case 'TRAINING':
        return '目標人員'
      case 'PERMISSION':
        return '目標使用者'
      case 'ORGANIZATION':
        return '目標機關'
      default:
        return '目標對象'
    }
  })

  // 證照/訓練異動的目標人員（後端未填 entityDisplayName，改從 snapshot data 取）
  const targetPersonnelName = computed<string | null>(() => {
    const snapshot = approvalStore.currentFlow?.snapshot
    if (!snapshot) return null
    if (snapshot.entityType !== 'CERTIFICATE' && snapshot.entityType !== 'TRAINING') return null
    const name =
      snapshot.afterData?.personnelName ??
      snapshot.beforeData?.personnelName ??
      null
    return typeof name === 'string' && name.length > 0 ? name : null
  })

  // 判斷當前使用者是否為 current step 的 approver
  const isCurrentApprover = computed(() => {
    const flow = approvalStore.currentFlow
    if (!flow) return false
    if (flow.status === 'APPROVED' || flow.status === 'REJECTED' || flow.status === 'CLOSED') return false
    const currentStepData = flow.steps.find(
      (s) => s.stepOrder === flow.currentStep,
    )
    if (!currentStepData) return false
    return currentStepData.approverId === userStore.user?.id
  })

  // 判斷當前使用者是否為申請人且案件已退回
  const canResubmit = computed(() => {
    const flow = approvalStore.currentFlow
    if (!flow) return false
    return flow.status === 'REJECTED' && flow.applicantId === userStore.user?.id
  })

  // 核准
  const isApproving = ref(false)

  function handleApprove() {
    const flow = approvalStore.currentFlow
    if (!flow) return
    dialog.info({
      title: '確認核准',
      content: () =>
        h('div', null, [
          h(ApprovalFlowHint, {
            steps: flow.steps,
            currentStep: flow.currentStep,
            action: 'approve',
          }),
          h('span', null, '確定要核准此審核案件嗎？'),
        ]),
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        isApproving.value = true
        try {
          await approvalStore.approveFlow(flow.id)
          message.success('已核准')
          showDetailModal.value = false
          approvalStore.fetchPendingList()
          approvalStore.fetchMySubmissions()
          approvalStore.fetchPendingCounts()
          approvalStore.fetchMySubmissionCounts()
        } catch (error: any) {
          message.error(error?.response?.data?.message || error?.message || '核准失敗')
        } finally {
          isApproving.value = false
        }
      },
    })
  }

  // 退回
  const showRejectModal = ref(false)
  const rejectComment = ref('')
  const isRejecting = ref(false)
  const rejectFormRef = ref<FormInst | null>(null)

  function openRejectModal() {
    rejectComment.value = ''
    showRejectModal.value = true
  }

  async function handleReject() {
    const flow = approvalStore.currentFlow
    if (!flow) return

    isRejecting.value = true
    try {
      await approvalStore.rejectFlow(flow.id, rejectComment.value.trim() || undefined)
      message.success('已退回')
      showRejectModal.value = false
      showDetailModal.value = false
      approvalStore.fetchPendingList()
      approvalStore.fetchMySubmissions()
      approvalStore.fetchPendingCounts()
      approvalStore.fetchMySubmissionCounts()
    } catch (error: any) {
      message.error(error?.response?.data?.message || error?.message || '退回失敗')
    } finally {
      isRejecting.value = false
    }
  }

  // 不通過
  const showCloseModal = ref(false)
  const closeComment = ref('')
  const isClosing = ref(false)

  function openCloseModal() {
    closeComment.value = ''
    showCloseModal.value = true
  }

  async function handleClose() {
    const flow = approvalStore.currentFlow
    if (!flow) return

    isClosing.value = true
    try {
      await approvalStore.closeFlow(flow.id, closeComment.value.trim() || undefined)
      message.success('已不通過，案件已結案')
      showCloseModal.value = false
      showDetailModal.value = false
      approvalStore.fetchPendingList()
      approvalStore.fetchMySubmissions()
      approvalStore.fetchPendingCounts()
      approvalStore.fetchMySubmissionCounts()
    } catch (error: any) {
      message.error(error?.response?.data?.message || error?.message || '操作失敗')
    } finally {
      isClosing.value = false
    }
  }

  // 重送
  const isResubmitting = ref(false)
  const isEditingResubmit = ref(false)
  const resubmitAfterData = ref<Record<string, any>>({})

  // PERMISSION 可管理的角色（與 UserManagement 一致，排除 DB_MANAGER）
  const MANAGEABLE_ROLES: BackendRole[] = ['ORG_MANAGER', 'HR_MANAGER', 'HR_VIEWER', 'GENERAL_USER']

  // 將 afterData 正規化為新格式 { rolesToGrant, rolesToRemove }。
  // 舊格式 { action, targetRole } 會自動轉換。
  function normalizePermissionAfterData(afterData: any): { rolesToGrant: BackendRole[]; rolesToRemove: BackendRole[] } {
    if (!afterData) return { rolesToGrant: [], rolesToRemove: [] }
    if (Array.isArray(afterData.rolesToGrant) || Array.isArray(afterData.rolesToRemove)) {
      return {
        rolesToGrant: [...(afterData.rolesToGrant || [])],
        rolesToRemove: [...(afterData.rolesToRemove || [])],
      }
    }
    // Legacy { action, targetRole }
    if (afterData.action && afterData.targetRole) {
      return afterData.action === 'GRANT'
        ? { rolesToGrant: [afterData.targetRole], rolesToRemove: [] }
        : { rolesToGrant: [], rolesToRemove: [afterData.targetRole] }
    }
    return { rolesToGrant: [], rolesToRemove: [] }
  }

  // 編輯模式下，PERMISSION 的可選角色（排除目前已有/已無的角色）
  const permissionCurrentRoles = computed<BackendRole[]>(() => {
    const flow = approvalStore.currentFlow
    const current = flow?.snapshot?.beforeData?.currentRoles as string[] | undefined
    return (current || []) as BackendRole[]
  })

  const resubmitGrantableOptions = computed(() => {
    const current = new Set(permissionCurrentRoles.value)
    return MANAGEABLE_ROLES.filter((r) => !current.has(r)).map((role) => ({
      label: ROLE_LABEL_MAP[role]?.label || role,
      value: role,
    }))
  })

  const resubmitRemovableOptions = computed(() => {
    const current = new Set(permissionCurrentRoles.value)
    return MANAGEABLE_ROLES.filter((r) => current.has(r)).map((role) => ({
      label: ROLE_LABEL_MAP[role]?.label || role,
      value: role,
    }))
  })

  function enterResubmitEdit() {
    const flow = approvalStore.currentFlow
    if (!flow) return
    // PERMISSION 類型：正規化為新格式後再編輯
    if (flow.snapshot.entityType === 'PERMISSION') {
      const normalized = normalizePermissionAfterData(flow.snapshot.afterData)
      resubmitAfterData.value = {
        rolesToGrant: normalized.rolesToGrant,
        rolesToRemove: normalized.rolesToRemove,
      }
    } else {
      resubmitAfterData.value = { ...flow.snapshot.afterData }
    }
    isEditingResubmit.value = true
  }

  function cancelResubmitEdit() {
    isEditingResubmit.value = false
    resubmitAfterData.value = {}
  }

  async function handleResubmit() {
    const flow = approvalStore.currentFlow
    if (!flow) return

    isResubmitting.value = true
    try {
      await approvalStore.resubmitFlow(flow.id, resubmitAfterData.value)
      message.success('案件已重送')
      isEditingResubmit.value = false
      showDetailModal.value = false
      approvalStore.fetchPendingList()
      approvalStore.fetchMySubmissions()
      approvalStore.fetchPendingCounts()
      approvalStore.fetchMySubmissionCounts()
    } catch (error: any) {
      message.error(error?.response?.data?.message || error?.message || '重送失敗')
    } finally {
      isResubmitting.value = false
    }
  }

  // 搜尋
  function handlePendingSearch() {
    pendingPage.value = 1
  }

  function handlePendingReset() {
    pendingPage.value = 1
  }

  function handleMySearch() {
    myPage.value = 1
  }

  function handleMyReset() {
    myPage.value = 1
  }

  // Tab 切換載入
  function handleTabChange(tab: string) {
    if (tab === 'my-submissions') {
      approvalStore.fetchMySubmissions()
    } else if (tab === 'pending') {
      approvalStore.fetchPendingList()
    }
  }

  // 載入
  onMounted(async () => {
    await Promise.all([
      approvalStore.fetchPendingList(),
      approvalStore.fetchMySubmissions(),
      approvalStore.fetchPendingCounts(),
      approvalStore.fetchMySubmissionCounts(),
      metadataApi.getEnumOptions('request-type').then((opts) => {
        requestTypeOptions.value = opts
      }).catch(() => {}),
    ])
  })
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-bold mb-6">待處理工作</h2>

    <NTabs v-model:value="activeTab" type="line" @update:value="handleTabChange">
      <!-- 待審核案件 Tab -->
      <NTabPane name="pending" tab="待審核案件">
        <!-- 四分類卡片：人員資料異動 / 證照異動 / 訓練紀錄異動 / 權限異動 -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div
            v-for="rt in requestTypeOptions"
            :key="rt.value"
            class="flex items-center justify-between px-4 py-3 rounded-lg border cursor-pointer transition-all"
            :class="selectedCategory === rt.value
              ? 'border-blue-400 bg-blue-50 shadow-sm'
              : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'"
            @click="toggleCategory(rt.value)"
          >
            <span class="text-sm font-medium" :class="selectedCategory === rt.value ? 'text-blue-700' : 'text-gray-700'">
              {{ rt.label }}
            </span>
            <!-- 徽章：件數為 0 時不顯示紅點（show-zero=false） -->
            <NBadge
              :value="getCategoryCount(rt.value)"
              :max="99"
              type="info"
              :show-zero="false"
            />
          </div>
        </div>

        <SearchFilter
          v-model:keyword="keyword"
          v-model:filter-values="filterValues"
          :filters="filters"
          :loading="approvalStore.isLoading"
          keyword-placeholder="搜尋申請人、機關..."
          class="mb-4"
          @search="handlePendingSearch"
          @reset="handlePendingReset"
        />

        <DataTable
          :columns="pendingColumns"
          :data="pagedPendingList"
          :loading="approvalStore.isLoading"
          :show-export="false"
          :total="pendingTotal"
          :page="pendingPage"
          :page-size="pendingPageSize"
          :row-key="(row: any) => row.id"
          @update:page="(p: number) => { pendingPage = p }"
          @update:page-size="(s: number) => { pendingPageSize = s; pendingPage = 1 }"
        />
      </NTabPane>

      <!-- 我的送審案件 Tab -->
      <NTabPane name="my-submissions" tab="我的送審案件">
        <!-- 四分類卡片（我的送審） -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div
            v-for="rt in requestTypeOptions"
            :key="rt.value"
            class="flex items-center justify-between px-4 py-3 rounded-lg border cursor-pointer transition-all"
            :class="selectedCategory === rt.value
              ? 'border-blue-400 bg-blue-50 shadow-sm'
              : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'"
            @click="toggleCategory(rt.value)"
          >
            <span class="text-sm font-medium" :class="selectedCategory === rt.value ? 'text-blue-700' : 'text-gray-700'">
              {{ rt.label }}
            </span>
            <!-- 徽章：件數為 0 時不顯示紅點（show-zero=false） -->
            <NBadge
              :value="(approvalStore.mySubmissionCounts[rt.value]?.total ?? 0)"
              :max="99"
              type="info"
              :show-zero="false"
            />
          </div>
        </div>

        <SearchFilter
          v-model:keyword="myKeyword"
          v-model:filter-values="myFilterValues"
          :filters="myFilters"
          :loading="approvalStore.isMySubmissionsLoading"
          keyword-placeholder="搜尋機關、申請類型..."
          class="mb-4"
          @search="handleMySearch"
          @reset="handleMyReset"
        />

        <DataTable
          :columns="myColumns"
          :data="pagedMyList"
          :loading="approvalStore.isMySubmissionsLoading"
          :show-export="false"
          :total="myTotal"
          :page="myPage"
          :page-size="myPageSize"
          :row-key="(row: any) => row.id"
          @update:page="(p: number) => { myPage = p }"
          @update:page-size="(s: number) => { myPageSize = s; myPage = 1 }"
        />
      </NTabPane>
    </NTabs>

    <!-- 詳情 Modal -->
    <NModal
      v-model:show="showDetailModal"
      title="審核詳情"
      preset="card"
      style="width: 900px"
      :mask-closable="false"
    >
      <NSpin :show="approvalStore.isDetailLoading">
        <template v-if="approvalStore.currentFlow">
          <!-- Metadata -->
          <NDescriptions label-placement="left" :column="2" bordered size="small">
            <NDescriptionsItem label="申請人">
              {{ approvalStore.currentFlow.applicantName || '—' }}
            </NDescriptionsItem>
            <NDescriptionsItem
              v-if="approvalStore.currentFlow.snapshot?.entityDisplayName"
              :label="targetEntityLabel"
            >
              {{ approvalStore.currentFlow.snapshot.entityDisplayName }}
            </NDescriptionsItem>
            <NDescriptionsItem
              v-else-if="targetPersonnelName"
              label="目標人員"
            >
              {{ targetPersonnelName }}
            </NDescriptionsItem>
            <NDescriptionsItem label="機關">
              {{ approvalStore.currentFlow.organizationName }}
            </NDescriptionsItem>
            <NDescriptionsItem label="申請類型">
              {{ approvalStore.currentFlow.requestTypeDescription }}
            </NDescriptionsItem>
            <NDescriptionsItem label="提交時間">
              {{ approvalStore.currentFlow.submittedAt
                ? new Date(approvalStore.currentFlow.submittedAt).toLocaleString('zh-TW')
                : '—'
              }}
            </NDescriptionsItem>
            <NDescriptionsItem label="狀態">
              <StatusTag
                :status="approvalStore.currentFlow.status"
                :text="approvalStore.currentFlow.statusDescription"
              />
            </NDescriptionsItem>
            <NDescriptionsItem label="審核進度">
              {{ approvalStore.currentFlow.steps?.filter((s: any) => s.status === 'APPROVED').length ?? 0 }}/{{ approvalStore.currentFlow.totalSteps }} 步驟完成
            </NDescriptionsItem>
          </NDescriptions>

          <!-- 修改內容 -->
          <NDivider>{{ isEditingResubmit ? '修改內容（編輯中）' : '修改內容' }}</NDivider>

          <!-- 編輯模式 — PERMISSION -->
          <template v-if="isEditingResubmit && approvalStore.currentFlow.snapshot.entityType === 'PERMISSION'">
            <NDescriptions label-placement="left" :column="1" bordered size="small">
              <NDescriptionsItem label="目標使用者">
                {{ approvalStore.currentFlow.snapshot.entityDisplayName || approvalStore.currentFlow.snapshot.entityId }}
              </NDescriptionsItem>
              <NDescriptionsItem label="現有角色">
                <NSpace size="small">
                  <NTag
                    v-for="role in permissionCurrentRoles"
                    :key="role"
                    size="small"
                    :bordered="false"
                  >
                    {{ ROLE_LABEL_MAP[role]?.label || role }}
                  </NTag>
                  <span v-if="!permissionCurrentRoles.length" class="text-gray-400">無</span>
                </NSpace>
              </NDescriptionsItem>
              <NDescriptionsItem label="要授予的角色">
                <span v-if="resubmitGrantableOptions.length === 0" class="text-gray-400">無可授予的角色</span>
                <NCheckboxGroup v-else v-model:value="resubmitAfterData.rolesToGrant">
                  <NSpace>
                    <NCheckbox
                      v-for="opt in resubmitGrantableOptions"
                      :key="opt.value"
                      :value="opt.value"
                      :label="opt.label"
                    />
                  </NSpace>
                </NCheckboxGroup>
              </NDescriptionsItem>
              <NDescriptionsItem label="要移除的角色">
                <span v-if="resubmitRemovableOptions.length === 0" class="text-gray-400">無可移除的角色</span>
                <NCheckboxGroup v-else v-model:value="resubmitAfterData.rolesToRemove">
                  <NSpace>
                    <NCheckbox
                      v-for="opt in resubmitRemovableOptions"
                      :key="opt.value"
                      :value="opt.value"
                      :label="opt.label"
                    />
                  </NSpace>
                </NCheckboxGroup>
              </NDescriptionsItem>
            </NDescriptions>
          </template>

          <!-- 編輯模式 — 其他類型 -->
          <template v-else-if="isEditingResubmit">
            <NForm label-placement="left" label-width="140px">
              <NFormItem
                v-for="(value, key) in resubmitAfterData"
                :key="key"
                :label="String(key)"
              >
                <NInput
                  :value="value != null ? String(value) : ''"
                  @update:value="(v: string) => { resubmitAfterData[key] = v }"
                />
              </NFormItem>
            </NForm>
          </template>

          <!-- 唯讀模式 — PERMISSION -->
          <template v-else-if="approvalStore.currentFlow.snapshot.entityType === 'PERMISSION'">
            <NDescriptions label-placement="left" :column="1" bordered size="small">
              <NDescriptionsItem label="目標使用者">
                {{ approvalStore.currentFlow.snapshot.entityDisplayName || approvalStore.currentFlow.snapshot.entityId }}
              </NDescriptionsItem>
              <NDescriptionsItem label="現有角色">
                <template v-if="approvalStore.currentFlow.snapshot.beforeData?.currentRoles?.length">
                  <NSpace size="small">
                    <NTag
                      v-for="role in (approvalStore.currentFlow.snapshot.beforeData.currentRoles as string[])"
                      :key="role"
                      size="small"
                      :bordered="false"
                    >
                      {{ ROLE_LABEL_MAP[role as BackendRole]?.label || role }}
                    </NTag>
                  </NSpace>
                </template>
                <span v-else class="text-gray-400">--</span>
              </NDescriptionsItem>
              <NDescriptionsItem label="要授予的角色">
                <template v-if="normalizePermissionAfterData(approvalStore.currentFlow.snapshot.afterData).rolesToGrant.length">
                  <NSpace size="small">
                    <NTag
                      v-for="role in normalizePermissionAfterData(approvalStore.currentFlow.snapshot.afterData).rolesToGrant"
                      :key="role"
                      size="small"
                      type="success"
                      :bordered="false"
                    >
                      + {{ ROLE_LABEL_MAP[role]?.label || role }}
                    </NTag>
                  </NSpace>
                </template>
                <span v-else class="text-gray-400">無</span>
              </NDescriptionsItem>
              <NDescriptionsItem label="要移除的角色">
                <template v-if="normalizePermissionAfterData(approvalStore.currentFlow.snapshot.afterData).rolesToRemove.length">
                  <NSpace size="small">
                    <NTag
                      v-for="role in normalizePermissionAfterData(approvalStore.currentFlow.snapshot.afterData).rolesToRemove"
                      :key="role"
                      size="small"
                      type="error"
                      :bordered="false"
                    >
                      − {{ ROLE_LABEL_MAP[role]?.label || role }}
                    </NTag>
                  </NSpace>
                </template>
                <span v-else class="text-gray-400">無</span>
              </NDescriptionsItem>
            </NDescriptions>
          </template>

          <!-- 唯讀模式 — 其他類型 -->
          <template v-else>
            <DataDiffView
              :before-data="approvalStore.currentFlow.snapshot.beforeData"
              :after-data="approvalStore.currentFlow.snapshot.afterData"
              :field-labels="diffFieldLabels"
              :value-formatters="diffValueFormatters"
              :hidden-keys="HIDDEN_SYSTEM_FIELDS"
            />
          </template>

          <!-- 審核歷程 -->
          <NDivider>審核歷程</NDivider>
          <ApprovalTimeline
            :steps="approvalStore.currentFlow.steps"
            :current-step="approvalStore.currentFlow.currentStep"
            :status="approvalStore.currentFlow.status"
          />
        </template>
      </NSpin>

      <!-- 操作列 -->
      <template #action>
        <div
          v-if="isCurrentApprover"
          class="flex justify-between w-full"
        >
          <NSpace>
            <NButton
              :loading="isRejecting"
              @click="openRejectModal"
            >
              退回
            </NButton>
            <NButton
              type="error"
              :loading="isClosing"
              @click="openCloseModal"
            >
              不通過
            </NButton>
          </NSpace>
          <NButton
            type="success"
            :loading="isApproving"
            @click="handleApprove"
          >
            核准
          </NButton>
        </div>
        <div
          v-else-if="canResubmit"
          class="flex justify-between w-full"
        >
          <NButton
            v-if="isEditingResubmit"
            @click="cancelResubmitEdit"
          >
            取消編輯
          </NButton>
          <div v-else />
          <NSpace>
            <NButton
              v-if="!isEditingResubmit"
              type="primary"
              @click="enterResubmitEdit"
            >
              修改重送
            </NButton>
            <NButton
              v-else
              type="primary"
              :loading="isResubmitting"
              @click="handleResubmit"
            >
              確認送出
            </NButton>
          </NSpace>
        </div>
      </template>
    </NModal>

    <!-- 退回原因 Modal -->
    <NModal
      v-model:show="showRejectModal"
      title="退回審核"
      preset="card"
      style="width: 500px"
      :mask-closable="false"
    >
      <ApprovalFlowHint
        v-if="approvalStore.currentFlow"
        :steps="approvalStore.currentFlow.steps"
        :current-step="approvalStore.currentFlow.currentStep"
        action="reject"
      />
      <NForm ref="rejectFormRef">
        <NFormItem label="退回意見（選填）">
          <NInput
            v-model:value="rejectComment"
            type="textarea"
            placeholder="請填寫退回意見..."
            :rows="4"
          />
        </NFormItem>
      </NForm>
      <template #action>
        <NSpace justify="end">
          <NButton @click="showRejectModal = false">取消</NButton>
          <NButton
            type="primary"
            :loading="isRejecting"
            @click="handleReject"
          >
            確定退回
          </NButton>
        </NSpace>
      </template>
    </NModal>

    <!-- 不通過原因 Modal -->
    <NModal
      v-model:show="showCloseModal"
      title="不通過審核"
      preset="card"
      style="width: 500px"
      :mask-closable="false"
    >
      <ApprovalFlowHint
        v-if="approvalStore.currentFlow"
        :steps="approvalStore.currentFlow.steps"
        :current-step="approvalStore.currentFlow.currentStep"
        action="close"
      />
      <p class="mb-4 text-gray-500">不通過後案件將直接結案，無法重送。</p>
      <NForm>
        <NFormItem label="不通過意見（選填）">
          <NInput
            v-model:value="closeComment"
            type="textarea"
            placeholder="請填寫不通過意見..."
            :rows="4"
          />
        </NFormItem>
      </NForm>
      <template #action>
        <NSpace justify="end">
          <NButton @click="showCloseModal = false">取消</NButton>
          <NButton
            type="error"
            :loading="isClosing"
            @click="handleClose"
          >
            確定不通過
          </NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>
