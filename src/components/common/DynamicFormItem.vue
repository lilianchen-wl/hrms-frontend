<template>
  <n-form-item :path="fieldPath" :required="field.isRequired">
    <template #label>
      <FieldLabel :field-key="field.fieldKey" :text="field.fieldName" />
    </template>
    <!-- TEXT -->
    <n-input
      v-if="field.fieldType === 'TEXT'"
      :value="modelValue"
      :placeholder="inputPlaceholder"
      :disabled="isFieldDisabled"
      @update:value="handleUpdate"
    />

    <!-- TEXTAREA -->
    <n-input
      v-else-if="field.fieldType === 'TEXTAREA'"
      type="textarea"
      :value="modelValue"
      :placeholder="inputPlaceholder"
      :disabled="isFieldDisabled"
      :rows="3"
      @update:value="handleUpdate"
    />

    <!-- NUMBER -->
    <n-input-number
      v-else-if="field.fieldType === 'NUMBER'"
      :value="modelValue"
      :placeholder="inputPlaceholder"
      :disabled="isFieldDisabled"
      style="width: 100%"
      @update:value="handleUpdate"
    />

    <!-- DATE -->
    <n-date-picker
      v-else-if="field.fieldType === 'DATE'"
      :value="dateValue"
      type="date"
      :placeholder="selectPlaceholder"
      :disabled="isFieldDisabled"
      style="width: 100%"
      @update:value="handleDateUpdate"
    />

    <!-- EMAIL -->
    <n-input
      v-else-if="field.fieldType === 'EMAIL'"
      :value="modelValue"
      :placeholder="inputPlaceholder"
      :disabled="isFieldDisabled"
      @update:value="handleUpdate"
    >
      <template #prefix>
        <n-icon><mail-outline /></n-icon>
      </template>
    </n-input>

    <!-- PHONE -->
    <n-input
      v-else-if="field.fieldType === 'PHONE'"
      :value="modelValue"
      :placeholder="inputPlaceholder"
      :disabled="isFieldDisabled"
      @update:value="handleUpdate"
    >
      <template #prefix>
        <n-icon><call-outline /></n-icon>
      </template>
    </n-input>

    <!-- SELECT -->
    <n-select
      v-else-if="field.fieldType === 'SELECT'"
      :value="modelValue"
      :options="selectOptions"
      :placeholder="selectPlaceholder"
      :disabled="isFieldDisabled"
      clearable
      @update:value="handleUpdate"
    />

    <!-- BOOLEAN -->
    <n-switch
      v-else-if="field.fieldType === 'BOOLEAN'"
      :value="modelValue"
      :disabled="isFieldDisabled"
      @update:value="handleUpdate"
    />

    <!-- Fallback: TEXT input -->
    <n-input
      v-else
      :value="modelValue"
      :placeholder="inputPlaceholder"
      :disabled="isFieldDisabled"
      @update:value="handleUpdate"
    />

    <!-- 描述 -->
    <template v-if="field.description" #feedback>
      <span class="field-description">{{ field.description }}</span>
    </template>
  </n-form-item>
</template>

<script setup lang="ts">
  import { computed, inject } from 'vue'
  import { NFormItem, NInput, NInputNumber, NDatePicker, NSelect, NSwitch, NIcon } from 'naive-ui'
  import { formInjectionKey } from 'naive-ui/es/form/src/context'
  import { MailOutline, CallOutline } from '@vicons/ionicons5'
  import type { FieldDefinition, FieldOption } from '@/types/field'
  import { parseFieldOptions } from '@/types/field'
  import { useFieldPermission } from '@/composables/useFieldPermission'
  import FieldLabel from '@/components/common/FieldLabel.vue'

  const props = withDefaults(
    defineProps<{
      field: FieldDefinition
      modelValue: any
      disabled?: boolean
    }>(),
    { disabled: undefined }
  )

  const emit = defineEmits<{
    (e: 'update:modelValue', value: any): void
  }>()

  const { canEdit } = useFieldPermission()

  // 從表單 context 取得 disabled（與其他表單欄位一致）
  const form = inject(formInjectionKey, null)
  const formDisabled = computed(() => form?.props?.disabled === true)

  // 是否禁用：表單 disabled、或外部傳入 disabled、或欄位不可編輯、或無 editRole 權限時
  const isFieldDisabled = computed(
    () => formDisabled.value || props.disabled === true || !props.field.isEditable || !canEdit(props.field)
  )

  // 禁用時（檢視模式）不顯示 placeholder，使用空字串確保不顯示任何文字
  const inputPlaceholder = computed(() =>
    isFieldDisabled.value ? '' : `請輸入${props.field.fieldName || ''}`
  )
  const selectPlaceholder = computed(() =>
    isFieldDisabled.value ? '' : `請選擇${props.field.fieldName || ''}`
  )

  // 欄位路徑（用於驗證）
  const fieldPath = computed(() => {
    return props.field.isDynamic ? `extraData.${props.field.fieldKey}` : props.field.fieldKey
  })

  // SELECT 選項
  const selectOptions = computed(() => {
    const options = parseFieldOptions(props.field.options)
    return options.map((opt: FieldOption) => ({
      label: opt.label,
      value: opt.value,
    }))
  })

  // DATE 值轉換
  const dateValue = computed(() => {
    if (!props.modelValue) return null
    return new Date(props.modelValue).getTime()
  })

  // 更新值
  function handleUpdate(value: any) {
    emit('update:modelValue', value)
  }

  // 日期更新
  function handleDateUpdate(value: number | null) {
    if (value === null) {
      emit('update:modelValue', null)
    } else {
      emit('update:modelValue', new Date(value).toISOString().split('T')[0])
    }
  }
</script>

<style scoped>
  .field-description {
    color: #999;
    font-size: 12px;
  }
</style>
