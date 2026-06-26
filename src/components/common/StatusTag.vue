<script setup lang="ts">
  import { computed } from 'vue'
  import { NTag } from 'naive-ui'

  type StatusType =
    | 'success'
    | 'warning'
    | 'error'
    | 'info'
    | 'default'
    | 'VALID'
    | 'EXPIRED'
    | 'REVOKED'
    | 'PENDING'
    | 'VERIFIED'
    | 'REJECTED'
    | 'ACTIVE'
    | 'INACTIVE'
    | 'ON_LEAVE'
    | 'TERMINATED'
    | 'ENROLLED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'FAILED'
    | 'CANCELLED'
    | 'DRAFT'
    | 'SUBMITTED'
    | 'REVIEWING'
    | 'APPROVED'
    | 'CLOSED'

  interface Props {
    status: StatusType
    text?: string
    size?: 'small' | 'medium' | 'large'
    bordered?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    size: 'small',
    bordered: true,
  })

  const statusConfig: Record<string, { type: 'success' | 'warning' | 'error' | 'info' | 'default'; label: string }> = {
    // General
    success: { type: 'success', label: '成功' },
    warning: { type: 'warning', label: '警告' },
    error: { type: 'error', label: '錯誤' },
    info: { type: 'info', label: '資訊' },
    default: { type: 'default', label: '預設' },

    // Certificate Status
    VALID: { type: 'success', label: '有效' },
    EXPIRED: { type: 'error', label: '逾期' },
    REVOKED: { type: 'error', label: '已撤銷' },

    // Approval Status
    DRAFT: { type: 'default', label: '草稿' },
    SUBMITTED: { type: 'info', label: '已送出' },
    REVIEWING: { type: 'warning', label: '審核中' },
    APPROVED: { type: 'success', label: '已核准' },
    CLOSED: { type: 'error', label: '不通過' },

    // Verification Status
    PENDING: { type: 'warning', label: '待審核' },
    VERIFIED: { type: 'success', label: '已驗證' },
    REJECTED: { type: 'error', label: '已拒絕' },

    // Employment Status
    ACTIVE: { type: 'success', label: '在職' },
    INACTIVE: { type: 'default', label: '停職' },
    ON_LEAVE: { type: 'warning', label: '留職停薪' },
    TERMINATED: { type: 'error', label: '離職' },

    // Training Status
    ENROLLED: { type: 'info', label: '已報名' },
    IN_PROGRESS: { type: 'warning', label: '進行中' },
    COMPLETED: { type: 'success', label: '已完成' },
    FAILED: { type: 'error', label: '未通過' },
    CANCELLED: { type: 'default', label: '已取消' },
  }

  const config = computed(() => statusConfig[props.status] || statusConfig.default)
  const displayText = computed(() => props.text || config.value?.label || '預設')
</script>

<template>
  <NTag :type="config?.type || 'default'" :size="size" :bordered="bordered">
    {{ displayText }}
  </NTag>
</template>
