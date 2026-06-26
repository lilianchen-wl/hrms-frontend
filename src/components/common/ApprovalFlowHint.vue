<script setup lang="ts">
  import { computed } from 'vue'
  import { NAlert } from 'naive-ui'
  import type { ApprovalStep } from '@/types/approval'

  type FlowAction = 'approve' | 'reject' | 'close'

  interface Props {
    steps: ApprovalStep[]
    currentStep: number
    action: FlowAction
  }

  const props = defineProps<Props>()

  const alertType = computed<'success' | 'warning' | 'error'>(() => {
    switch (props.action) {
      case 'approve':
        return 'success'
      case 'reject':
        return 'warning'
      case 'close':
        return 'error'
    }
  })

  const hintMessage = computed<string>(() => {
    if (props.action === 'reject') {
      return '退回後案件回到申請人，可修改後重送'
    }
    if (props.action === 'close') {
      return '不通過將直接結案，案件不再進入退回流程'
    }
    // approve
    const stepOrders = props.steps.map((s) => s.stepOrder)
    const maxStepOrder = stepOrders.length > 0 ? Math.max(...stepOrders) : props.currentStep
    if (props.currentStep >= maxStepOrder) {
      return '核准後案件將完成並生效'
    }
    const nextStep = props.steps.find((s) => s.stepOrder === props.currentStep + 1)
    const nextApproverName = nextStep?.approverName || '（未指定）'
    return `核准後將送至步驟 ${props.currentStep + 1}：${nextApproverName}`
  })
</script>

<template>
  <NAlert :type="alertType" :closable="false" class="mb-3" size="small">
    {{ hintMessage }}
  </NAlert>
</template>
