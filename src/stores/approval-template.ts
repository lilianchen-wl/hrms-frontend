import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  ApprovalTemplate,
  TemplateCreateRequest,
  TemplateUpdateRequest,
  RequestType,
  ApproverType,
  ResolvedApproverPreview,
} from '@/types/approval'
import approvalTemplateApi from '@/api/approval-template'

export const useApprovalTemplateStore = defineStore('approval-template', () => {
  // State
  const templateList = ref<ApprovalTemplate[]>([])
  const resolvedTemplates = ref<Map<RequestType, ApprovalTemplate>>(new Map())
  const isLoading = ref(false)

  // Preview cache: key → { data, timestamp }（60s TTL）
  const PREVIEW_TTL = 60_000
  const previewCache = new Map<string, { data: ResolvedApproverPreview; timestamp: number }>()

  // Actions

  async function fetchTemplates(params?: {
    organizationId?: string
    requestType?: RequestType
  }) {
    isLoading.value = true
    try {
      templateList.value = await approvalTemplateApi.getList(params)
    } finally {
      isLoading.value = false
    }
  }

  async function fetchResolvedTemplate(
    organizationId: string,
    requestType: RequestType,
  ) {
    try {
      const template = await approvalTemplateApi.getResolved(
        organizationId,
        requestType,
      )
      resolvedTemplates.value.set(requestType, template)
      return template
    } catch (error) {
      resolvedTemplates.value.delete(requestType)
      throw error
    }
  }

  async function fetchAllResolvedTemplates(organizationId: string, types: RequestType[]) {
    isLoading.value = true
    try {
      resolvedTemplates.value.clear()
      await Promise.allSettled(
        types.map((type) => fetchResolvedTemplate(organizationId, type)),
      )
    } finally {
      isLoading.value = false
    }
  }

  async function createTemplate(data: TemplateCreateRequest) {
    const response = await approvalTemplateApi.create(data)
    await fetchResolvedTemplate(data.organizationId, data.requestType)
    return response
  }

  async function updateTemplate(
    id: string,
    data: TemplateUpdateRequest,
    organizationId: string,
    requestType: RequestType,
  ) {
    const response = await approvalTemplateApi.update(id, data)
    await fetchResolvedTemplate(organizationId, requestType)
    return response
  }

  async function deleteTemplate(
    id: string,
    organizationId: string,
    requestType: RequestType,
  ) {
    await approvalTemplateApi.remove(id)
    await fetchResolvedTemplate(organizationId, requestType)
  }

  function buildPreviewCacheKey(params: {
    approverType: ApproverType
    organizationId: string
    approverRole?: string
    approverId?: string
  }): string {
    return `${params.approverType}|${params.organizationId}|${params.approverRole ?? ''}|${params.approverId ?? ''}`
  }

  async function previewResolvedApprover(params: {
    approverType: ApproverType
    organizationId: string
    approverRole?: string
    approverId?: string
  }): Promise<ResolvedApproverPreview> {
    const key = buildPreviewCacheKey(params)
    const cached = previewCache.get(key)
    if (cached && Date.now() - cached.timestamp < PREVIEW_TTL) {
      return cached.data
    }
    const data = await approvalTemplateApi.previewResolvedApprover(params)
    previewCache.set(key, { data, timestamp: Date.now() })
    return data
  }

  /**
   * 同步讀取 preview 快取（TTL 內）。
   * 用於 Modal 開啟時立即顯示上次解析結果，避免 await 造成的 UI 閃動（從 fallback → 姓名）。
   * 若快取未命中或已過期，回傳 null（呼叫端仍可選擇呼叫 previewResolvedApprover 觸發 API）。
   */
  function getCachedPreview(params: {
    approverType: ApproverType
    organizationId: string
    approverRole?: string
    approverId?: string
  }): ResolvedApproverPreview | null {
    const key = buildPreviewCacheKey(params)
    const cached = previewCache.get(key)
    if (cached && Date.now() - cached.timestamp < PREVIEW_TTL) {
      return cached.data
    }
    return null
  }

  function clearPreviewCache() {
    previewCache.clear()
  }

  return {
    // State
    templateList,
    resolvedTemplates,
    isLoading,

    // Actions
    fetchTemplates,
    fetchResolvedTemplate,
    fetchAllResolvedTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    previewResolvedApprover,
    getCachedPreview,
    clearPreviewCache,
  }
})
