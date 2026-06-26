<script setup lang="ts">
  import { ref, onMounted, computed, h, onUnmounted } from 'vue'
  import { debounce } from 'lodash-es'
  import {
    NCard,
    NButton,
    NIcon,
    NSpace,
    NModal,
    NForm,
    NFormItem,
    NSelect,
    NTag,
    NSkeleton,
    NDivider,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import { AddOutline, TrashOutline, CreateOutline, InformationCircleOutline, ReorderTwoOutline } from '@vicons/ionicons5'
  import draggable from 'vuedraggable'
  import { useApprovalTemplateStore } from '@/stores/approval-template'
  import { useUserStore } from '@/stores/user'
  import organizationApi from '@/api/organization'
  import userLookupApi from '@/api/user-lookup'
  import type { UserLookupItem } from '@/api/user-lookup'
  import metadataApi from '@/api/metadata'
  import type { EnumOption } from '@/api/metadata'
  import type {
    ApprovalTemplate,
    TemplateStepDto,
    RequestType,
    ApproverType,
    ResolvedApproverPreview,
  } from '@/types/approval'

  // 申請類型 & 審核人類型（從後端動態取得）
  const requestTypeOptions = ref<EnumOption[]>([])
  const requestTypeLoading = ref(false)
  const approverTypeOptions = ref<EnumOption[]>([])
  const approverTypeLoading = ref(false)

  const message = useMessage()
  const dialog = useDialog()
  const templateStore = useApprovalTemplateStore()
  const userStore = useUserStore()

  // 機關選擇（remote search）
  const selectedOrgId = ref<string>('')
  const orgOptions = ref<{ label: string; value: string }[]>([])
  const orgSearchLoading = ref(false)

  async function fetchOrgOptions(query: string) {
    orgSearchLoading.value = true
    try {
      const orgs = await organizationApi.search(query)
      orgOptions.value = orgs.map((org: any) => ({
        label: org.name,
        value: org.id,
      }))
      // 確保當前選中的機關始終在選項中
      if (selectedOrgId.value && !orgOptions.value.some((o) => o.value === selectedOrgId.value)) {
        const orgName = userStore.user?.organizationName || selectedOrgId.value
        orgOptions.value.unshift({ label: orgName, value: selectedOrgId.value })
      }
    } catch {
      // 保留現有選項
    } finally {
      orgSearchLoading.value = false
    }
  }

  const handleOrgSearch = debounce(fetchOrgOptions, 300)

  onUnmounted(() => {
    handleOrgSearch.cancel()
    stepSearchHandlers.forEach((handler) => handler.cancel())
    stepSearchHandlers.clear()
  })

  // Modal 狀態
  const showModal = ref(false)
  const modalMode = ref<'create' | 'edit'>('create')
  const editingTemplateId = ref<string | null>(null)
  const editingRequestType = ref<RequestType>('')
  type LookupScope = 'all' | 'local' | 'coordinator' | 'db_manager'

  interface StepItem {
    _key: number
    approverType: ApproverType
    approverId: string | null
    lookupScope: LookupScope
    _options: { label: string; value: string }[]
    _loading: boolean
    _preview: ResolvedApproverPreview | null
    _previewLoading: boolean
  }

  // reason → 中文 對照
  const PREVIEW_REASON_MAP: Record<string, string> = {
    NO_SUPERVISOR: '本機關未設單位主管',
    NO_COORDINATOR: '本機關無統籌上級機關',
    NO_ROLE_HOLDER: '機關內無此角色的使用者',
    NO_DESIGNATED_USER: '指定人員不存在',
    INVALID_ROLE: '無效的角色設定',
  }

  // 需要呼叫 preview API 的 approverType（排除 DESIGNATED_USER）
  function isRuntimeResolvable(type: ApproverType): boolean {
    return type !== 'DESIGNATED_USER'
  }

  async function loadStepPreview(step: StepItem) {
    if (!isRuntimeResolvable(step.approverType) || !selectedOrgId.value) {
      step._preview = null
      step._previewLoading = false
      return
    }
    step._previewLoading = true
    try {
      step._preview = await templateStore.previewResolvedApprover({
        approverType: step.approverType,
        organizationId: selectedOrgId.value,
      })
    } catch {
      // 優雅降級：後端 API 尚未可用時不顯示預覽
      step._preview = null
    } finally {
      step._previewLoading = false
    }
  }

  /**
   * 審核人類型變更處理（不使用 v-model 以便捕捉 previous value）。
   * - 清空 approverId / _options / _preview
   * - 重新觸發 preview
   * - 若切到 COORDINATOR_SUPERVISOR 但本機關無統籌上級 → 彈窗拒絕並回退為原類型
   */
  async function handleApproverTypeChange(step: StepItem, newType: ApproverType) {
    const previousType = step.approverType
    step.approverType = newType
    step.approverId = null
    step._options = []
    step._preview = null
    await loadStepPreview(step)

    // 用型別斷言讀取，避免 TS build-mode 對 async mutation 後的欄位錯誤 narrow 成 never
    const preview = step._preview as ResolvedApproverPreview | null
    if (newType === 'COORDINATOR_SUPERVISOR'
        && preview !== null && !preview.resolved
        && preview.reason === 'NO_COORDINATOR') {
      dialog.warning({
        title: '無法設定「統籌機關主管」',
        content: '本機關未設定統籌上級機關，無法使用「統籌機關主管」作為審核人。請先至機關管理設定統籌機關，或選擇其他類型。',
        positiveText: '我知道了',
      })
      // 回退到前一個類型（若前一個也是 COORDINATOR 或未定義則退回 UNIT_SUPERVISOR）
      step.approverType = previousType && previousType !== 'COORDINATOR_SUPERVISOR'
          ? previousType
          : 'UNIT_SUPERVISOR'
      step._preview = null
      await loadStepPreview(step)
    }
  }

  const stepList = ref<StepItem[]>([])
  let stepKeyCounter = 0

  const LOOKUP_SCOPE_OPTIONS = [
    { label: '全部', value: 'all' },
    { label: '本機關管理員', value: 'local' },
    { label: '統籌機關管理員', value: 'coordinator' },
    { label: '資料庫管理者', value: 'db_manager' },
  ]

  function formatUserLabel(u: UserLookupItem): string {
    return `${u.displayName} (${u.organizationName})`
  }

  function usersToOptions(users: UserLookupItem[]) {
    const seen = new Set<string>()
    return users
      .filter((u) => { if (seen.has(u.id)) return false; seen.add(u.id); return true })
      .map((u) => ({ label: formatUserLabel(u), value: u.id }))
  }

  async function fetchStepApproverOptions(step: StepItem, keyword?: string) {
    step._loading = true
    try {
      const orgId = selectedOrgId.value || undefined
      const kw = keyword || undefined
      let users: UserLookupItem[] = []

      if (step.lookupScope === 'local') {
        users = orgId
          ? await userLookupApi.lookup({ role: 'ORG_MANAGER,HR_MANAGER', organizationId: orgId, scope: 'local', keyword: kw })
          : []
      } else if (step.lookupScope === 'coordinator') {
        users = orgId
          ? await userLookupApi.lookup({ role: 'ORG_MANAGER', organizationId: orgId, scope: 'coordinator', keyword: kw })
          : []
      } else if (step.lookupScope === 'db_manager') {
        users = await userLookupApi.lookup({ role: 'DB_MANAGER', keyword: kw })
      } else {
        // all: 三組並行
        const [local, coord, db] = await Promise.all([
          orgId ? userLookupApi.lookup({ role: 'ORG_MANAGER,HR_MANAGER', organizationId: orgId, scope: 'local', keyword: kw }) : Promise.resolve([]),
          orgId ? userLookupApi.lookup({ role: 'ORG_MANAGER', organizationId: orgId, scope: 'coordinator', keyword: kw }) : Promise.resolve([]),
          userLookupApi.lookup({ role: 'DB_MANAGER', keyword: kw }),
        ])
        users = [...local, ...coord, ...db]
      }

      step._options = usersToOptions(users)
    } catch {
      // 保留現有選項
    } finally {
      step._loading = false
    }
  }

  // debounced 版本，用 Map 避免跨步驟干擾
  const stepSearchHandlers = new Map<number, ReturnType<typeof debounce>>()

  function getStepSearchHandler(step: StepItem) {
    if (!stepSearchHandlers.has(step._key)) {
      stepSearchHandlers.set(
        step._key,
        debounce((keyword: string) => fetchStepApproverOptions(step, keyword), 300),
      )
    }
    return stepSearchHandlers.get(step._key)!
  }

  function handleStepScopeChange(step: StepItem) {
    step.approverId = null
    step._options = []
    fetchStepApproverOptions(step)
  }

  function createStep(overrides?: Partial<Pick<StepItem, 'approverType' | 'approverId' | 'lookupScope'>>): StepItem {
    return {
      _key: ++stepKeyCounter,
      approverType: overrides?.approverType ?? 'UNIT_SUPERVISOR',
      approverId: overrides?.approverId ?? null,
      lookupScope: overrides?.lookupScope ?? 'all',
      _options: [],
      _loading: false,
      _preview: null,
      _previewLoading: false,
    }
  }

  const selectedOrgName = computed(() => {
    const match = orgOptions.value.find((o) => o.value === selectedOrgId.value)
    return match?.label || userStore.user?.organizationName || ''
  })

  function getResolvedTemplate(requestType: RequestType): ApprovalTemplate | undefined {
    return templateStore.resolvedTemplates.get(requestType)
  }

  // 載入
  async function loadRequestTypes() {
    requestTypeLoading.value = true
    try {
      requestTypeOptions.value = await metadataApi.getEnumOptions('request-type')
    } catch (error: any) {
      message.error('載入申請類型失敗')
    } finally {
      requestTypeLoading.value = false
    }
  }

  async function loadApproverTypes() {
    approverTypeLoading.value = true
    try {
      approverTypeOptions.value = await metadataApi.getEnumOptions('approver-type')
    } catch (error: any) {
      message.error('載入審核人類型失敗')
    } finally {
      approverTypeLoading.value = false
    }
  }

  // 卡片上顯示各步驟解析後的審核人姓名（runtime 解析類型）
  const cardPreviews = ref<Map<string, ResolvedApproverPreview>>(new Map())
  function cardPreviewKey(requestType: string, stepId: string): string {
    return `${requestType}:${stepId}`
  }
  function getCardPreviewName(requestType: string, stepId: string): string | null {
    const preview = cardPreviews.value.get(cardPreviewKey(requestType, stepId))
    if (!preview || !preview.resolved) return null
    return preview.displayName || null
  }

  /**
   * 卡片顯示無法解析時的警告訊息(對齊編輯 Modal 警告文字來源 PREVIEW_REASON_MAP)。
   * 回傳 null 表示不顯示警告(已解析 或 preview 尚未載入)。
   */
  function getCardPreviewUnresolvedMessage(requestType: string, stepId: string): string | null {
    const preview = cardPreviews.value.get(cardPreviewKey(requestType, stepId))
    if (!preview || preview.resolved) return null
    return PREVIEW_REASON_MAP[preview.reason ?? ''] || preview.message || '無法解析'
  }

  async function resolveCardPreviews() {
    if (!selectedOrgId.value) return
    const next = new Map<string, ResolvedApproverPreview>()
    const tasks: Promise<void>[] = []
    for (const rt of requestTypeOptions.value) {
      const template = templateStore.resolvedTemplates.get(rt.value as RequestType)
      if (!template) continue
      for (const step of template.steps) {
        if (step.approverType === 'DESIGNATED_USER') continue
        const key = cardPreviewKey(rt.value, step.id)
        tasks.push(
          templateStore.previewResolvedApprover({
            approverType: step.approverType,
            organizationId: selectedOrgId.value,
          }).then((preview) => {
            next.set(key, preview)
          }).catch(() => {
            // 優雅降級：後端 API 尚未可用時跳過此步驟
          }),
        )
      }
    }
    await Promise.allSettled(tasks)
    cardPreviews.value = next
  }

  async function loadTemplates() {
    if (!selectedOrgId.value || requestTypeOptions.value.length === 0) return
    try {
      const types = requestTypeOptions.value.map((o) => o.value as RequestType)
      await templateStore.fetchAllResolvedTemplates(selectedOrgId.value, types)
      // 非同步載入卡片上的解析姓名，不阻塞 UI
      resolveCardPreviews()
    } catch (error: any) {
      message.error(error?.message || '載入模板失敗')
    }
  }

  onMounted(async () => {
    // 並行載入機關清單 + 申請類型 + 審核人類型
    await Promise.all([fetchOrgOptions(''), loadRequestTypes(), loadApproverTypes()])
    // 設定預設機關，確保在選項中
    const userOrg = userStore.user?.organizationId
    if (userOrg) {
      selectedOrgId.value = userOrg
      if (!orgOptions.value.some((o) => o.value === userOrg)) {
        const orgName = userStore.user?.organizationName || userOrg
        orgOptions.value.unshift({ label: orgName, value: userOrg })
      }
    }
    await loadTemplates()
  })

  // 切換機關
  async function handleOrgChange() {
    templateStore.clearPreviewCache()
    await loadTemplates()
  }

  // 建立/編輯 Modal

  function openCreateModal(requestType: RequestType) {
    modalMode.value = 'create'
    editingTemplateId.value = null
    editingRequestType.value = requestType
    stepSearchHandlers.forEach((h) => h.cancel())
    stepSearchHandlers.clear()
    // PERSONNEL_CHANGE 第一級預設為 HR_MANAGER（人力作業管理者），其他類型沿用 UNIT_SUPERVISOR
    const defaultStep = createStep(
      requestType === 'PERSONNEL_CHANGE' ? { approverType: 'HR_MANAGER' } : undefined
    )
    // 立即從 store 快取讀出對應解析結果（若已被 resolveCardPreviews 載入過），
    // Modal 打開瞬間就顯示姓名；若無快取則後續 loadStepPreview 再補。
    if (isRuntimeResolvable(defaultStep.approverType) && selectedOrgId.value) {
      const cached = templateStore.getCachedPreview({
        approverType: defaultStep.approverType,
        organizationId: selectedOrgId.value,
      })
      if (cached) defaultStep._preview = cached
    }
    stepList.value = [defaultStep]
    showModal.value = true
    loadStepPreview(defaultStep)
  }

  function openEditModal(template: ApprovalTemplate) {
    modalMode.value = 'edit'
    editingTemplateId.value = template.id
    editingRequestType.value = template.requestType
    stepSearchHandlers.forEach((h) => h.cancel())
    stepSearchHandlers.clear()
    const steps = template.steps.map((s) => {
      const newStep = createStep({
        approverType: s.approverType,
        approverId: s.approverId,
      })
      // 預填指定人員名稱，避免 NSelect 在 API lookup 尚未回來前顯示空白 / UUID
      if (s.approverType === 'DESIGNATED_USER' && s.approverId && s.approverName) {
        newStep._options = [{ label: s.approverName, value: s.approverId }]
      }
      // runtime 解析類型：若外層卡片已經有解析結果（cardPreviews），直接套入 _preview 即時顯示
      // 避免 Modal 再打一次 API 期間顯示「解析中...」（後端若 cold start 會撐很久）
      if (s.approverType !== 'DESIGNATED_USER') {
        const cached = cardPreviews.value.get(cardPreviewKey(template.requestType, s.id))
        if (cached) {
          newStep._preview = cached
        }
      }
      return newStep
    })
    stepList.value = steps
    showModal.value = true
    // 背景刷新一次 preview（若快取已顯示姓名，使用者看到的是快取→新資料覆蓋；若沒快取，則從 0 跑一次）
    // 不清 templateStore.clearPreviewCache()：60s TTL 足夠，避免每次開 Modal 都多打一次 API
    steps.forEach((s) => {
      if (s.approverType !== 'DESIGNATED_USER') {
        loadStepPreview(s)
      }
    })
  }

  const MAX_STEPS = 5

  function addStep() {
    if (stepList.value.length >= MAX_STEPS) {
      message.warning(`審核流程最多 ${MAX_STEPS} 級`)
      return
    }
    stepList.value.push(createStep())
  }

  function removeStep(index: number) {
    if (stepList.value.length <= 1) return
    stepList.value.splice(index, 1)
  }

  async function handleSave() {
    // 驗證：步驟數量 1 ~ MAX_STEPS
    if (stepList.value.length < 1 || stepList.value.length > MAX_STEPS) {
      message.warning(`審核流程需 1 ~ ${MAX_STEPS} 級`)
      return
    }

    // 驗證：DESIGNATED_USER 必須有 approverId
    for (const step of stepList.value) {
      if (step.approverType === 'DESIGNATED_USER' && !step.approverId) {
        message.warning('指定人員類型的步驟必須選擇審核人')
        return
      }
    }

    // 檢查：若有任一步驟 preview 無法解析，提醒後再繼續
    const unresolvedSteps = stepList.value.filter((s) => s._preview && !s._preview.resolved)
    if (unresolvedSteps.length > 0) {
      const confirmed = await new Promise<boolean>((resolve) => {
        dialog.warning({
          title: '部分步驟無法預覽解析審核人',
          content: '有步驟的審核人目前無法解析，送審時可能發生錯誤。確定仍要儲存嗎？',
          positiveText: '仍然儲存',
          negativeText: '取消',
          onPositiveClick: () => resolve(true),
          onNegativeClick: () => resolve(false),
          onClose: () => resolve(false),
        })
      })
      if (!confirmed) return
    }

    const steps: TemplateStepDto[] = stepList.value.map((s, i) => ({
      stepOrder: i + 1,
      approverType: s.approverType,
      ...(s.approverType === 'DESIGNATED_USER' && s.approverId
        ? { approverId: s.approverId }
        : {}),
    }))

    try {
      if (modalMode.value === 'create') {
        await templateStore.createTemplate({
          organizationId: selectedOrgId.value,
          requestType: editingRequestType.value,
          steps,
        })
        message.success('審核流程模板建立成功')
      } else if (editingTemplateId.value) {
        await templateStore.updateTemplate(
          editingTemplateId.value,
          { steps },
          selectedOrgId.value,
          editingRequestType.value,
        )
        message.success('審核流程模板更新成功')
      }
      showModal.value = false
      // 重新整理整個卡片列表（含 resolveCardPreviews 重新解析審核人姓名），
      // 確保儲存後卡片顯示與最新資料庫狀態一致
      await loadTemplates()
    } catch (error: any) {
      message.error(error?.response?.data?.message || error?.message || '操作失敗')
    }
  }

  // 刪除（恢復預設）

  function handleDelete(template: ApprovalTemplate) {
    dialog.warning({
      title: '恢復系統預設',
      content: `確定要刪除自訂模板「${template.requestTypeDescription}」，恢復使用系統預設流程嗎？`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await templateStore.deleteTemplate(
            template.id,
            selectedOrgId.value,
            template.requestType,
          )
          message.success('已恢復系統預設流程')
          // 恢復預設後重整列表，確保卡片回到系統預設狀態
          await loadTemplates()
        } catch (error: any) {
          message.error(error?.response?.data?.message || error?.message || '操作失敗')
        }
      },
    })
  }
</script>

<template>
  <div class="p-6">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-xl font-bold shrink-0">審核流程設定</h2>
      <NSelect
        v-if="userStore.isAdmin"
        v-model:value="selectedOrgId"
        :options="orgOptions"
        placeholder="搜尋機關..."
        filterable
        remote
        :loading="orgSearchLoading"
        class="w-72 ml-4"
        @search="handleOrgSearch"
        @update:value="handleOrgChange"
      />
    </div>

    <!-- 目前選取機關 -->
    <div v-if="selectedOrgName" class="mb-6 px-4 py-3 bg-gray-50 rounded-lg border border-gray-100 flex items-center gap-2">
      <span class="text-sm text-gray-500">目前機關：</span>
      <span class="text-base font-semibold text-gray-800">{{ selectedOrgName }}</span>
    </div>

    <!-- 流程說明提示 -->
    <div class="mb-4 flex items-start gap-2 text-xs text-gray-400">
      <NIcon :size="14" class="shrink-0 mt-0.5"><InformationCircleOutline /></NIcon>
      <span>審核步驟依序號逐級進行：步驟 1 核准後才輪到步驟 2，依此類推。任一步驟退回即終止整個流程。</span>
    </div>

    <!-- Skeleton loading -->
    <div
      v-if="templateStore.isLoading || requestTypeLoading"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      <NCard v-for="i in (requestTypeOptions.length || 3)" :key="i">
        <NSkeleton text :repeat="3" />
      </NCard>
    </div>

    <!-- Template cards -->
    <div
      v-else
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      <NCard
        v-for="rt in requestTypeOptions"
        :key="rt.value"
        :title="rt.label"
        size="small"
      >
        <template #header-extra>
          <NTag
            v-if="getResolvedTemplate(rt.value)"
            :type="getResolvedTemplate(rt.value)?.isDefault ? 'info' : 'success'"
            size="small"
          >
            {{ getResolvedTemplate(rt.value)?.isDefault ? '系統預設' : '自訂' }}
          </NTag>
        </template>

        <!-- 步驟清單 -->
        <div v-if="getResolvedTemplate(rt.value)" class="space-y-2">
          <div
            v-for="step in getResolvedTemplate(rt.value)!.steps"
            :key="step.id"
            class="flex items-center gap-2 text-sm"
          >
            <span class="text-gray-400 font-mono w-6">{{ step.stepOrder }}.</span>
            <span>{{ step.approverTypeDescription }}</span>
            <!-- DESIGNATED_USER 用 backend enrich 的 approverName;其他類型用即時預覽解析 -->
            <span v-if="step.approverName" class="text-gray-500">
              ({{ step.approverName }})
            </span>
            <span v-else-if="getCardPreviewName(rt.value, step.id)" class="text-gray-500">
              ({{ getCardPreviewName(rt.value, step.id) }})
            </span>
            <!-- 無法解析:顯示與編輯 Modal 內相同的警告(例如:機關內無此角色的使用者) -->
            <span
              v-else-if="getCardPreviewUnresolvedMessage(rt.value, step.id)"
              class="text-xs text-amber-600"
            >
              ⚠ {{ getCardPreviewUnresolvedMessage(rt.value, step.id) }}
            </span>
          </div>
        </div>
        <div v-else-if="templateStore.isLoading" class="text-gray-400 text-sm">載入中...</div>
        <div v-else class="text-gray-400 text-sm">尚未設定審核流程</div>

        <!-- 操作按鈕 -->
        <template #action>
          <div class="flex justify-end gap-2">
            <template v-if="getResolvedTemplate(rt.value)?.isDefault">
              <NButton
                size="small"
                type="primary"
                @click="openCreateModal(rt.value)"
              >
                <template #icon>
                  <NIcon><CreateOutline /></NIcon>
                </template>
                編輯流程
              </NButton>
            </template>
            <template v-else-if="getResolvedTemplate(rt.value)">
              <NButton
                size="small"
                @click="handleDelete(getResolvedTemplate(rt.value)!)"
              >
                恢復預設
              </NButton>
              <NButton
                size="small"
                type="primary"
                @click="openEditModal(getResolvedTemplate(rt.value)!)"
              >
                <template #icon>
                  <NIcon><CreateOutline /></NIcon>
                </template>
                編輯
              </NButton>
            </template>
            <template v-else-if="!templateStore.isLoading">
              <NButton
                size="small"
                type="primary"
                @click="openCreateModal(rt.value)"
              >
                <template #icon>
                  <NIcon><AddOutline /></NIcon>
                </template>
                建立流程
              </NButton>
            </template>
          </div>
        </template>
      </NCard>
    </div>

    <!-- 建立/編輯 Modal -->
    <NModal
      v-model:show="showModal"
      :title="modalMode === 'create' ? '自訂審核流程' : '編輯審核流程'"
      preset="card"
      style="width: 640px"
      :mask-closable="false"
    >
      <div>
        <div class="text-sm text-gray-500 mb-1">
          設定「{{ requestTypeOptions.find((r) => r.value === editingRequestType)?.label || editingRequestType }}」的審核步驟
        </div>
        <div class="flex items-center gap-1.5 text-xs text-gray-400 mb-3">
          <NIcon :size="12"><InformationCircleOutline /></NIcon>
          <span>步驟依序號逐級審核，前一步核准後下一步才會收到通知。</span>
        </div>

        <!-- 步驟列表（可拖拉排序） -->
        <draggable
          v-model="stepList"
          item-key="_key"
          handle=".drag-handle"
          :animation="200"
          class="space-y-3 mb-3"
        >
          <template #item="{ element: step, index }">
            <div class="p-3 bg-gray-50 rounded border border-gray-100">
              <!-- 標題列：拖拉 + 序號 + 類型 + 刪除 -->
              <div class="flex items-center gap-2 mb-0" :class="{ 'mb-2.5': step.approverType === 'DESIGNATED_USER' }">
                <NIcon
                  :size="16"
                  class="drag-handle cursor-grab shrink-0 text-gray-300 hover:text-gray-500"
                >
                  <ReorderTwoOutline />
                </NIcon>
                <span class="bg-white border border-gray-200 rounded text-gray-500 font-mono text-xs shrink-0 w-6 h-6 flex items-center justify-center">
                  {{ index + 1 }}
                </span>
                <NSelect
                  :value="step.approverType"
                  :options="approverTypeOptions"
                  placeholder="審核人類型"
                  size="small"
                  style="width: 160px; flex-shrink: 0"
                  @update:value="(v: ApproverType) => handleApproverTypeChange(step, v)"
                />
                <!-- 預覽區塊：runtime 解析類型 -->
                <!-- 顯示優先：已解析姓名 → 無法解析警告 → 靜態說明（API 載入中或尚未解析時的 fallback） -->
                <!-- 不再顯示「解析中...」— 避免 Cloud Run cold start 期間讓使用者誤以為卡住 -->
                <template v-if="isRuntimeResolvable(step.approverType)">
                  <span
                    v-if="step._preview?.resolved"
                    class="text-xs text-green-600 flex-1"
                  >
                    → {{ step._preview.displayName }}<span v-if="step._preview.organizationName">（{{ step._preview.organizationName }}）</span>
                  </span>
                  <span
                    v-else-if="step._preview && !step._preview.resolved"
                    class="text-xs text-amber-600 flex-1"
                  >
                    ⚠ {{ PREVIEW_REASON_MAP[step._preview.reason ?? ''] || step._preview.message || '無法解析' }}
                  </span>
                  <span v-else class="text-xs text-gray-400 flex-1">
                    {{ step.approverType === 'UNIT_SUPERVISOR' ? '系統自動解析本機關單位主管'
                      : step.approverType === 'COORDINATOR_SUPERVISOR' ? '系統自動解析統籌機關主管'
                      : '系統自動解析' }}
                  </span>
                </template>
                <span v-else class="flex-1" />
                <NButton
                  text
                  type="error"
                  size="small"
                  :disabled="stepList.length <= 1"
                  @click="removeStep(index)"
                >
                  <template #icon>
                    <NIcon :size="16"><TrashOutline /></NIcon>
                  </template>
                </NButton>
              </div>

              <!-- 指定人員設定區 -->
              <div
                v-if="step.approverType === 'DESIGNATED_USER'"
                class="ml-[50px] grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 items-center"
              >
                <span class="text-xs text-gray-400 whitespace-nowrap">候選範圍</span>
                <NSelect
                  v-model:value="step.lookupScope"
                  :options="LOOKUP_SCOPE_OPTIONS"
                  size="tiny"
                  @update:value="() => handleStepScopeChange(step)"
                />
                <span class="text-xs text-gray-400 whitespace-nowrap">審核人員</span>
                <NSelect
                  v-model:value="step.approverId"
                  :options="step._options"
                  placeholder="輸入姓名搜尋..."
                  filterable
                  remote
                  :loading="step._loading"
                  size="small"
                  @search="(q: string) => getStepSearchHandler(step)(q)"
                />
              </div>
            </div>
          </template>
        </draggable>

        <NButton
          dashed
          block
          size="small"
          :disabled="stepList.length >= MAX_STEPS"
          @click="addStep"
        >
          <template #icon>
            <NIcon><AddOutline /></NIcon>
          </template>
          {{ stepList.length >= MAX_STEPS ? `已達最多 ${MAX_STEPS} 級上限` : '新增步驟' }}
        </NButton>
        <div class="mt-2 text-xs text-gray-400 text-right">
          步驟數量：{{ stepList.length }} / {{ MAX_STEPS }}
        </div>
      </div>

      <template #action>
        <NSpace justify="end">
          <NButton @click="showModal = false">取消</NButton>
          <NButton type="primary" @click="handleSave">儲存</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>
