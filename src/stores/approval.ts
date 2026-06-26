import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ApprovalFlow, ApprovalSubmitRequest, RequestType, ApprovalStatus } from '@/types/approval'
import approvalApi from '@/api/approval'

export const useApprovalStore = defineStore('approval', () => {
  // State
  const allPendingList = ref<ApprovalFlow[]>([]) // 待審清單（後端回傳）
  const allMySubmissions = ref<ApprovalFlow[]>([]) // 我送出的案件
  const currentFlow = ref<ApprovalFlow | null>(null)
  const page = ref(1) // 前端分頁，1-indexed
  const size = ref(20)
  const isLoading = ref(false)
  const isMySubmissionsLoading = ref(false)
  const isDetailLoading = ref(false)

  // 分類計數（待辦中心四分類）
  const pendingCounts = ref<Record<string, number>>({})
  const mySubmissionCounts = ref<Record<string, Record<string, number>>>({})
  const selectedCategory = ref<RequestType | null>(null)

  // Getters — 前端分頁
  const totalElements = computed(() => allPendingList.value.length)
  const totalPages = computed(() => Math.ceil(totalElements.value / size.value))
  const pendingList = computed(() => {
    const start = (page.value - 1) * size.value
    return allPendingList.value.slice(start, start + size.value)
  })

  // Actions

  async function fetchPendingList(requestType?: RequestType) {
    isLoading.value = true
    try {
      allPendingList.value = await approvalApi.getPendingList(requestType)
      page.value = 1
    } finally {
      isLoading.value = false
    }
  }

  async function fetchMySubmissions(requestType?: RequestType, status?: ApprovalStatus) {
    isMySubmissionsLoading.value = true
    try {
      allMySubmissions.value = await approvalApi.getMySubmissions(requestType, status)
    } finally {
      isMySubmissionsLoading.value = false
    }
  }

  async function fetchPendingCounts() {
    try {
      pendingCounts.value = await approvalApi.getPendingCounts()
    } catch {
      // 優雅降級：API 暫無時不阻斷其他功能
    }
  }

  async function fetchMySubmissionCounts() {
    try {
      mySubmissionCounts.value = await approvalApi.getMySubmissionCounts()
    } catch {
      // 優雅降級
    }
  }

  async function fetchFlowById(flowId: string) {
    isDetailLoading.value = true
    try {
      currentFlow.value = await approvalApi.getById(flowId)
      return currentFlow.value
    } finally {
      isDetailLoading.value = false
    }
  }

  async function approveFlow(flowId: string) {
    const response = await approvalApi.approve(flowId)
    await fetchPendingList()
    return response
  }

  async function rejectFlow(flowId: string, comment?: string) {
    const response = await approvalApi.reject(flowId, comment)
    await fetchPendingList()
    return response
  }

  async function closeFlow(flowId: string, comment?: string) {
    const response = await approvalApi.close(flowId, comment)
    await fetchPendingList()
    return response
  }

  async function resubmitFlow(flowId: string, afterData: Record<string, any>) {
    const response = await approvalApi.resubmit(flowId, afterData)
    await fetchMySubmissions()
    return response
  }

  async function submitForApproval(data: ApprovalSubmitRequest) {
    return await approvalApi.submit(data)
  }

  // Pagination

  function setPage(newPage: number) {
    page.value = newPage
  }

  function setPageSize(newSize: number) {
    size.value = newSize
    page.value = 1
  }

  return {
    // State
    allPendingList,
    allMySubmissions,
    pendingList,
    currentFlow,
    page,
    pageSize: size,
    isLoading,
    isMySubmissionsLoading,
    isDetailLoading,
    pendingCounts,
    mySubmissionCounts,
    selectedCategory,

    // Getters
    totalElements,
    totalPages,

    // Actions
    fetchPendingList,
    fetchMySubmissions,
    fetchPendingCounts,
    fetchMySubmissionCounts,
    fetchFlowById,
    approveFlow,
    rejectFlow,
    closeFlow,
    resubmitFlow,
    submitForApproval,

    // Pagination
    setPage,
    setPageSize,
  }
})
