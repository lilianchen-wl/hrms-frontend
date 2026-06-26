<template>
  <n-form
    ref="formRef"
    :model="formData"
    :rules="validationRules"
    label-placement="left"
    label-width="auto"
    require-mark-placement="right-hanging"
  >
    <!-- 依類別分組顯示 -->
    <template v-for="(categoryFields, category) in fieldsByCategory" :key="category">
      <n-divider v-if="showCategoryDivider">{{ category }}</n-divider>

      <n-grid :cols="cols" :x-gap="24" :y-gap="8">
        <n-grid-item
          v-for="field in categoryFields"
          :key="field.id"
          :span="getFieldSpan(field)"
        >
          <DynamicFormItem
            :field="field"
            :model-value="getFieldValue(field)"
            @update:model-value="setFieldValue(field, $event)"
          />
        </n-grid-item>
      </n-grid>
    </template>
  </n-form>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { NForm, NGrid, NGridItem, NDivider } from 'naive-ui'
import type { FormInst } from 'naive-ui'
import DynamicFormItem from './DynamicFormItem.vue'
import { useFieldStore } from '@/stores/field'
import type { FieldDefinition } from '@/types/field'

const props = withDefaults(
  defineProps<{
    tableName?: string
    modelValue: Record<string, any>
    cols?: number
    showCategoryDivider?: boolean
  }>(),
  {
    tableName: 'personnel',
    cols: 2,
    showCategoryDivider: true,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: Record<string, any>): void
}>()

const fieldStore = useFieldStore()
const formRef = ref<FormInst | null>(null)

// 內部表單資料
const formData = ref<Record<string, any>>({ ...props.modelValue })

// 監聽外部值變化
watch(
  () => props.modelValue,
  (newVal) => {
    formData.value = { ...newVal }
  },
  { deep: true }
)

// 依類別分組的欄位
const fieldsByCategory = computed(() => fieldStore.fieldsByCategory)

// 驗證規則
const validationRules = computed(() => fieldStore.buildValidationRules())

// 取得欄位值
function getFieldValue(field: FieldDefinition): any {
  if (field.isDynamic) {
    return formData.value.extraData?.[field.fieldKey] ?? ''
  }
  return formData.value[field.fieldKey] ?? ''
}

// 設定欄位值
function setFieldValue(field: FieldDefinition, value: any) {
  if (field.isDynamic) {
    if (!formData.value.extraData) {
      formData.value.extraData = {}
    }
    formData.value.extraData[field.fieldKey] = value
  } else {
    formData.value[field.fieldKey] = value
  }
  emit('update:modelValue', formData.value)
}

// 取得欄位佔用格數
function getFieldSpan(field: FieldDefinition): number {
  if (field.fieldType === 'TEXTAREA') return props.cols
  return 1
}

// 載入欄位定義
onMounted(async () => {
  if (fieldStore.fields.length === 0) {
    await fieldStore.fetchFields(props.tableName)
  }
})

// 暴露表單方法
defineExpose({
  validate: () => formRef.value?.validate(),
  restoreValidation: () => formRef.value?.restoreValidation(),
})
</script>
