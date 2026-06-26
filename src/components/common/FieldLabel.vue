<script setup lang="ts">
  import { computed } from 'vue'
  import { NTooltip } from 'naive-ui'
  import { useFieldStore } from '@/stores/field'
  import approvalRequiredIcon from '@/assets/icons/approval-required.svg'

  interface Props {
    // 欄位 key（固定欄位請傳 snake_case，與 field_definitions.field_key 對齊）
    fieldKey?: string
    // 標籤文字
    text: string
    // 強制顯示圖示（忽略 requiresApprovalMap）。用於表單頂部的圖例說明。
    forceShowIcon?: boolean
    // 圖示提示文字
    tooltip?: string
  }

  const props = withDefaults(defineProps<Props>(), {
    fieldKey: '',
    forceShowIcon: false,
    tooltip: '此欄位可即時更新，不需送審',
  })

  const fieldStore = useFieldStore()

  const showIcon = computed(() => {
    if (props.forceShowIcon) return true
    if (!props.fieldKey) return false
    // 不需審核的欄位才顯示 icon
    return fieldStore.requiresApprovalMap[props.fieldKey] === false
  })
</script>

<template>
  <span class="field-label">
    <NTooltip v-if="showIcon" trigger="hover" placement="top">
      <template #trigger>
        <img
          :src="approvalRequiredIcon"
          alt="需審核"
          class="field-label__icon"
        />
      </template>
      {{ tooltip }}
    </NTooltip>
    <span class="field-label__text">{{ text }}</span>
  </span>
</template>

<style scoped>
  .field-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .field-label__icon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    display: inline-block;
  }
</style>
