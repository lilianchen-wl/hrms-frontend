<script setup lang="ts">
  import { computed } from 'vue'
  import { NTimeline, NTimelineItem, NAlert, NText, NTag } from 'naive-ui'
  import type { ApprovalStep, ApprovalStatus } from '@/types/approval'
  import { useUserStore } from '@/stores/user'

  interface Props {
    steps: ApprovalStep[]
    currentStep: number
    status: ApprovalStatus
  }

  const props = defineProps<Props>()
  const userStore = useUserStore()

  function isCurrentActive(step: ApprovalStep): boolean {
    return (
      step.stepOrder === props.currentStep &&
      props.status !== 'APPROVED' &&
      props.status !== 'REJECTED' &&
      props.status !== 'CLOSED'
    )
  }

  function isCurrentUserApprover(step: ApprovalStep): boolean {
    return isCurrentActive(step) && step.approverId === userStore.user?.id
  }

  const completedCount = computed(() => {
    return props.steps.filter((s) => s.status === 'APPROVED').length
  })

  function getTimelineType(
    step: ApprovalStep,
  ): 'success' | 'error' | 'info' | 'default' {
    if (step.status === 'APPROVED') return 'success'
    if (step.status === 'REJECTED') return 'error'
    if (
      step.stepOrder === props.currentStep &&
      props.status !== 'APPROVED' &&
      props.status !== 'REJECTED'
    ) {
      return 'info'
    }
    return 'default'
  }

  function getStatusLabel(step: ApprovalStep): string {
    if (step.status === 'APPROVED') return '已核准'
    if (step.status === 'REJECTED') return '已退回'
    if (
      step.stepOrder === props.currentStep &&
      props.status !== 'APPROVED' &&
      props.status !== 'REJECTED'
    ) {
      return '待審核'
    }
    return '等待中'
  }

  function formatTime(dateStr: string | null): string {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleString('zh-TW', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
</script>

<template>
  <div>
    <div class="mb-3 text-sm text-gray-500">
      審核進度: {{ completedCount }}/{{ steps.length }} 步驟完成
    </div>
    <NTimeline>
      <NTimelineItem
        v-for="step in steps"
        :key="step.id"
        :type="getTimelineType(step)"
        :title="`步驟 ${step.stepOrder}: ${step.approverName || '（未指定）'}`"
        :time="step.actionAt ? formatTime(step.actionAt) : undefined"
      >
        <div
          :class="[
            'rounded px-2 py-1 -ml-2',
            isCurrentActive(step) ? 'border-2 border-dashed border-blue-400 bg-blue-50' : '',
          ]"
        >
          <div class="flex items-center gap-2 text-sm">
            <NText
              :type="getTimelineType(step) === 'default' ? undefined : getTimelineType(step)"
              :depth="getTimelineType(step) === 'default' ? 3 : undefined"
            >
              {{ getStatusLabel(step) }}
            </NText>
            <span v-if="step.approverRole" class="text-gray-400">
              ({{ step.approverRole }})
            </span>
            <NTag
              v-if="isCurrentUserApprover(step)"
              type="info"
              size="small"
              :bordered="false"
            >
              ← 您是此步驟的審核人
            </NTag>
          </div>
          <NAlert
            v-if="step.status === 'REJECTED' && step.comment"
            type="error"
            :closable="false"
            class="mt-2"
            size="small"
          >
            退回原因: {{ step.comment }}
          </NAlert>
        </div>
      </NTimelineItem>
    </NTimeline>
  </div>
</template>
