# 動態欄位功能 - 前端開發指南

## 概述

本文件說明如何實作前端動態表單功能，讓系統根據 `field_definitions` API 動態渲染人員表單。

### 設計原則

```
┌─────────────────────────────────────────────────────────────────────┐
│  field_definitions API                                              │
│  ↓                                                                  │
│  前端讀取欄位定義                                                    │
│  ↓                                                                  │
│  動態渲染表單                                                        │
│  ├── 固定欄位 (is_dynamic=false) → formData.fieldKey                │
│  └── 動態欄位 (is_dynamic=true)  → formData.extraData.fieldKey     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 一、類型定義修改

### 1.1 更新 Field 類型

修改 `src/types/field.ts`：

```typescript
// 欄位類型枚舉
export type FieldType = 
  | 'TEXT' 
  | 'NUMBER' 
  | 'DATE' 
  | 'EMAIL' 
  | 'PHONE' 
  | 'SELECT' 
  | 'BOOLEAN'
  | 'TEXTAREA'

// 欄位定義
export interface FieldDefinition {
  id: string
  tableName: string
  fieldKey: string
  fieldName: string
  fieldType: FieldType
  fieldCategory?: string
  description?: string
  isRequired: boolean
  isVisible: boolean
  isEditable: boolean
  isDynamic: boolean  // 新增：是否為動態欄位
  defaultValue?: string
  validationRule?: string  // JSON 格式
  options?: string  // JSON 格式，用於 SELECT 類型
  viewRoles?: string  // JSON 格式
  editRoles?: string  // JSON 格式
  sortOrder: number
  status: 'ACTIVE' | 'INACTIVE'
  deactivatedAt?: string  // 新增
  deactivatedBy?: string  // 新增
  deactivationReason?: string  // 新增
  createdAt: string
  updatedAt: string
}

// 欄位選項（用於 SELECT 類型）
export interface FieldOption {
  label: string
  value: string
}

// 解析 options JSON
export function parseFieldOptions(optionsJson?: string): FieldOption[] {
  if (!optionsJson) return []
  try {
    return JSON.parse(optionsJson)
  } catch {
    return []
  }
}

// 解析 validationRule JSON
export interface ValidationRule {
  min?: number
  max?: number
  minLength?: number
  maxLength?: number
  pattern?: string
  message?: string
}

export function parseValidationRule(ruleJson?: string): ValidationRule | null {
  if (!ruleJson) return null
  try {
    return JSON.parse(ruleJson)
  } catch {
    return null
  }
}

// 新增欄位請求
export interface FieldCreateRequest {
  tableName: string
  fieldKey: string
  fieldName: string
  fieldType: FieldType
  fieldCategory?: string
  description?: string
  isRequired?: boolean
  isVisible?: boolean
  isEditable?: boolean
  isDynamic?: boolean
  defaultValue?: string
  validationRule?: string
  options?: string
  viewRoles?: string
  editRoles?: string
  sortOrder?: number
}

// 更新欄位請求
export interface FieldUpdateRequest extends Partial<FieldCreateRequest> {
  id: string
}
```

### 1.2 更新 Personnel 類型

修改 `src/types/personnel.ts`：

```typescript
export interface Personnel {
  id: string
  
  // 固定欄位
  employeeId: string
  name: string
  organizationId?: string
  department?: string
  position?: string
  personnelType?: string
  ictPersonnelType?: string
  grade?: string
  jobSeries?: string
  hasIctQualification?: boolean
  phone?: string
  email?: string
  taipeiPassAccount?: string
  isIctContact?: boolean
  startDate?: string
  school?: string
  majorDegree?: string
  
  // 動態欄位
  extraData: Record<string, any>
  
  // 狀態欄位
  status: string
  approvalStatus?: string
  createdAt: string
  updatedAt: string
}

export interface PersonnelCreateRequest {
  employeeId: string
  name: string
  organizationId?: string
  department?: string
  position?: string
  personnelType?: string
  ictPersonnelType?: string
  grade?: string
  jobSeries?: string
  hasIctQualification?: boolean
  phone?: string
  email?: string
  taipeiPassAccount?: string
  isIctContact?: boolean
  startDate?: string
  school?: string
  majorDegree?: string
  
  // 動態欄位
  extraData?: Record<string, any>
}

export interface PersonnelUpdateRequest extends Partial<PersonnelCreateRequest> {
  id: string
}
```

---

## 二、API 修改

### 2.1 更新 Field API

修改 `src/api/field.ts`：

```typescript
import apiClient, { USE_MOCK } from './config'
import type { ApiResponse } from '@/types/api'
import type { FieldDefinition, FieldCreateRequest, FieldUpdateRequest } from '@/types/field'

// Mock 資料
const mockFields: FieldDefinition[] = [
  {
    id: '1',
    tableName: 'personnel',
    fieldKey: 'employeeId',
    fieldName: '員工編號',
    fieldType: 'TEXT',
    fieldCategory: '基本資料',
    isRequired: true,
    isVisible: true,
    isEditable: true,
    isDynamic: false,  // 固定欄位
    sortOrder: 1,
    status: 'ACTIVE',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    tableName: 'personnel',
    fieldKey: 'name',
    fieldName: '姓名',
    fieldType: 'TEXT',
    fieldCategory: '基本資料',
    isRequired: true,
    isVisible: true,
    isEditable: true,
    isDynamic: false,
    sortOrder: 2,
    status: 'ACTIVE',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  // ... 更多欄位
]

export const fieldApi = {
  /**
   * 取得所有欄位定義
   */
  async getList(): Promise<FieldDefinition[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockFields
    }
    const response = await apiClient.get<ApiResponse<FieldDefinition[]>>('/fields')
    return response.data.data
  },

  /**
   * 依資料表名稱取得欄位定義
   */
  async getByTableName(tableName: string): Promise<FieldDefinition[]> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockFields.filter(f => f.tableName === tableName)
    }
    const response = await apiClient.get<ApiResponse<FieldDefinition[]>>(`/fields/table/${tableName}`)
    return response.data.data
  },

  /**
   * 新增欄位定義
   */
  async create(data: FieldCreateRequest): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const newField: FieldDefinition = {
        ...data,
        id: `mock-${Date.now()}`,
        isRequired: data.isRequired ?? false,
        isVisible: data.isVisible ?? true,
        isEditable: data.isEditable ?? true,
        isDynamic: data.isDynamic ?? true,
        sortOrder: data.sortOrder ?? mockFields.length + 1,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      return newField
    }
    const response = await apiClient.post<ApiResponse<FieldDefinition>>('/fields', data)
    return response.data.data
  },

  /**
   * 更新欄位定義
   */
  async update(data: FieldUpdateRequest): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const existing = mockFields.find(f => f.id === data.id)
      if (!existing) throw new Error('找不到欄位定義')
      return { ...existing, ...data, updatedAt: new Date().toISOString() }
    }
    const response = await apiClient.put<ApiResponse<FieldDefinition>>(`/fields/${data.id}`, data)
    return response.data.data
  },

  /**
   * 停用欄位（軟刪除）
   */
  async deactivate(id: string, reason?: string): Promise<void> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    await apiClient.delete(`/fields/${id}`, { params: { reason } })
  },

  /**
   * 重新啟用欄位
   */
  async reactivate(id: string): Promise<FieldDefinition> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const existing = mockFields.find(f => f.id === id)
      if (!existing) throw new Error('找不到欄位定義')
      return { ...existing, status: 'ACTIVE' }
    }
    const response = await apiClient.post<ApiResponse<FieldDefinition>>(`/fields/${id}/reactivate`)
    return response.data.data
  },
}

export default fieldApi
```

---

## 三、Store 修改

### 3.1 更新 Field Store

修改 `src/stores/field.ts`：

```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { FieldDefinition, FieldCreateRequest, FieldUpdateRequest } from '@/types/field'
import fieldApi from '@/api/field'

export const useFieldStore = defineStore('field', () => {
  // State
  const fields = ref<FieldDefinition[]>([])
  const currentField = ref<FieldDefinition | null>(null)
  const isLoading = ref(false)

  // Getters
  const sortedFields = computed(() =>
    [...fields.value].sort((a, b) => a.sortOrder - b.sortOrder)
  )

  const visibleFields = computed(() =>
    fields.value
      .filter((f) => f.isVisible && f.status === 'ACTIVE')
      .sort((a, b) => a.sortOrder - b.sortOrder)
  )

  // 新增：依類別分組的欄位
  const fieldsByCategory = computed(() => {
    const grouped: Record<string, FieldDefinition[]> = {}
    visibleFields.value.forEach((field) => {
      const category = field.fieldCategory || '其他'
      if (!grouped[category]) {
        grouped[category] = []
      }
      grouped[category].push(field)
    })
    return grouped
  })

  // 新增：固定欄位
  const staticFields = computed(() =>
    visibleFields.value.filter((f) => !f.isDynamic)
  )

  // 新增：動態欄位
  const dynamicFields = computed(() =>
    visibleFields.value.filter((f) => f.isDynamic)
  )

  // 新增：必填欄位
  const requiredFields = computed(() =>
    visibleFields.value.filter((f) => f.isRequired)
  )

  // Actions
  async function fetchFields(tableName?: string) {
    isLoading.value = true
    try {
      const response = tableName
        ? await fieldApi.getByTableName(tableName)
        : await fieldApi.getList()
      fields.value = response
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function createField(data: FieldCreateRequest) {
    isLoading.value = true
    try {
      const response = await fieldApi.create(data)
      fields.value.push(response)
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updateField(data: FieldUpdateRequest) {
    isLoading.value = true
    try {
      const response = await fieldApi.update(data)
      const index = fields.value.findIndex((f) => f.id === data.id)
      if (index >= 0) {
        fields.value[index] = response
      }
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function deactivateField(id: string, reason?: string) {
    isLoading.value = true
    try {
      await fieldApi.deactivate(id, reason)
      const index = fields.value.findIndex((f) => f.id === id)
      if (index >= 0) {
        fields.value[index].status = 'INACTIVE'
      }
    } finally {
      isLoading.value = false
    }
  }

  async function reactivateField(id: string) {
    isLoading.value = true
    try {
      const response = await fieldApi.reactivate(id)
      const index = fields.value.findIndex((f) => f.id === id)
      if (index >= 0) {
        fields.value[index] = response
      }
      return response
    } finally {
      isLoading.value = false
    }
  }

  function getFieldByKey(fieldKey: string): FieldDefinition | undefined {
    return fields.value.find((f) => f.fieldKey === fieldKey)
  }

  // 新增：根據欄位定義建立驗證規則
  function buildValidationRules() {
    const rules: Record<string, any[]> = {}
    
    requiredFields.value.forEach((field) => {
      rules[field.isDynamic ? `extraData.${field.fieldKey}` : field.fieldKey] = [
        {
          required: true,
          message: `${field.fieldName}為必填欄位`,
          trigger: ['blur', 'change'],
        },
      ]
    })

    return rules
  }

  // 新增：根據欄位定義建立初始表單資料
  function buildInitialFormData(): Record<string, any> {
    const formData: Record<string, any> = {
      extraData: {},
    }

    visibleFields.value.forEach((field) => {
      const defaultValue = getDefaultValue(field)
      if (field.isDynamic) {
        formData.extraData[field.fieldKey] = defaultValue
      } else {
        formData[field.fieldKey] = defaultValue
      }
    })

    return formData
  }

  // 取得欄位預設值
  function getDefaultValue(field: FieldDefinition): any {
    if (field.defaultValue) {
      switch (field.fieldType) {
        case 'NUMBER':
          return Number(field.defaultValue)
        case 'BOOLEAN':
          return field.defaultValue === 'true'
        default:
          return field.defaultValue
      }
    }
    
    switch (field.fieldType) {
      case 'BOOLEAN':
        return false
      case 'NUMBER':
        return null
      default:
        return ''
    }
  }

  return {
    // State
    fields,
    currentField,
    isLoading,

    // Getters
    sortedFields,
    visibleFields,
    fieldsByCategory,
    staticFields,
    dynamicFields,
    requiredFields,

    // Actions
    fetchFields,
    createField,
    updateField,
    deactivateField,
    reactivateField,
    getFieldByKey,
    buildValidationRules,
    buildInitialFormData,
  }
})
```

---

## 四、動態表單組件

### 4.1 建立 DynamicFormItem 組件

建立 `src/components/common/DynamicFormItem.vue`：

```vue
<template>
  <n-form-item
    :label="field.fieldName"
    :path="fieldPath"
    :required="field.isRequired"
  >
    <!-- TEXT -->
    <n-input
      v-if="field.fieldType === 'TEXT'"
      :value="modelValue"
      :placeholder="`請輸入${field.fieldName}`"
      :disabled="!field.isEditable"
      @update:value="handleUpdate"
    />

    <!-- TEXTAREA -->
    <n-input
      v-else-if="field.fieldType === 'TEXTAREA'"
      type="textarea"
      :value="modelValue"
      :placeholder="`請輸入${field.fieldName}`"
      :disabled="!field.isEditable"
      :rows="3"
      @update:value="handleUpdate"
    />

    <!-- NUMBER -->
    <n-input-number
      v-else-if="field.fieldType === 'NUMBER'"
      :value="modelValue"
      :placeholder="`請輸入${field.fieldName}`"
      :disabled="!field.isEditable"
      style="width: 100%"
      @update:value="handleUpdate"
    />

    <!-- DATE -->
    <n-date-picker
      v-else-if="field.fieldType === 'DATE'"
      :value="dateValue"
      type="date"
      :placeholder="`請選擇${field.fieldName}`"
      :disabled="!field.isEditable"
      style="width: 100%"
      @update:value="handleDateUpdate"
    />

    <!-- EMAIL -->
    <n-input
      v-else-if="field.fieldType === 'EMAIL'"
      :value="modelValue"
      :placeholder="`請輸入${field.fieldName}`"
      :disabled="!field.isEditable"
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
      :placeholder="`請輸入${field.fieldName}`"
      :disabled="!field.isEditable"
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
      :placeholder="`請選擇${field.fieldName}`"
      :disabled="!field.isEditable"
      clearable
      @update:value="handleUpdate"
    />

    <!-- BOOLEAN -->
    <n-switch
      v-else-if="field.fieldType === 'BOOLEAN'"
      :value="modelValue"
      :disabled="!field.isEditable"
      @update:value="handleUpdate"
    />

    <!-- 描述 -->
    <template v-if="field.description" #feedback>
      <span class="field-description">{{ field.description }}</span>
    </template>
  </n-form-item>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  NFormItem,
  NInput,
  NInputNumber,
  NDatePicker,
  NSelect,
  NSwitch,
  NIcon,
} from 'naive-ui'
import { MailOutline, CallOutline } from '@vicons/ionicons5'
import type { FieldDefinition, FieldOption } from '@/types/field'
import { parseFieldOptions } from '@/types/field'

const props = defineProps<{
  field: FieldDefinition
  modelValue: any
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
}>()

// 欄位路徑（用於驗證）
const fieldPath = computed(() => {
  return props.field.isDynamic
    ? `extraData.${props.field.fieldKey}`
    : props.field.fieldKey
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
```

### 4.2 建立 DynamicForm 組件

建立 `src/components/common/DynamicForm.vue`：

```vue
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
    <template v-for="(fields, category) in fieldsByCategory" :key="category">
      <n-divider v-if="showCategoryDivider">{{ category }}</n-divider>
      
      <n-grid :cols="cols" :x-gap="24" :y-gap="8">
        <n-grid-item
          v-for="field in fields"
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
  await fieldStore.fetchFields(props.tableName)
})

// 暴露表單方法
defineExpose({
  validate: () => formRef.value?.validate(),
  restoreValidation: () => formRef.value?.restoreValidation(),
})
</script>
```

---

## 五、頁面整合

### 5.1 修改 Personnel.vue

修改人員表單頁面，使用動態表單：

```vue
<template>
  <div class="personnel-page">
    <!-- 頁面標題 -->
    <n-page-header title="人員管理">
      <template #extra>
        <n-button type="primary" @click="handleAdd">
          <template #icon><n-icon><add-outline /></n-icon></template>
          新增人員
        </n-button>
      </template>
    </n-page-header>

    <!-- 資料表格 -->
    <n-data-table
      :columns="columns"
      :data="personnelList"
      :loading="isLoading"
    />

    <!-- 新增/編輯 Modal -->
    <n-modal
      v-model:show="showModal"
      preset="card"
      :title="editingId ? '編輯人員' : '新增人員'"
      style="width: 800px"
    >
      <DynamicForm
        ref="dynamicFormRef"
        v-model="formData"
        table-name="personnel"
        :cols="2"
      />
      
      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false">取消</n-button>
          <n-button type="primary" :loading="isSubmitting" @click="handleSubmit">
            確定
          </n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  NPageHeader,
  NButton,
  NIcon,
  NDataTable,
  NModal,
  NSpace,
  useMessage,
} from 'naive-ui'
import { AddOutline } from '@vicons/ionicons5'
import DynamicForm from '@/components/common/DynamicForm.vue'
import { useFieldStore } from '@/stores/field'
import { usePersonnelStore } from '@/stores/personnel'

const message = useMessage()
const fieldStore = useFieldStore()
const personnelStore = usePersonnelStore()

const showModal = ref(false)
const editingId = ref<string | null>(null)
const isSubmitting = ref(false)
const dynamicFormRef = ref<InstanceType<typeof DynamicForm> | null>(null)

// 表單資料
const formData = ref<Record<string, any>>({
  extraData: {},
})

// 計算屬性
const personnelList = computed(() => personnelStore.personnelList)
const isLoading = computed(() => personnelStore.isLoading)

// 表格欄位（根據欄位定義動態生成）
const columns = computed(() => {
  const cols = fieldStore.visibleFields
    .slice(0, 6)  // 只顯示前 6 個欄位
    .map((field) => ({
      title: field.fieldName,
      key: field.isDynamic ? `extraData.${field.fieldKey}` : field.fieldKey,
      render: (row: any) => {
        if (field.isDynamic) {
          return row.extraData?.[field.fieldKey] ?? '-'
        }
        return row[field.fieldKey] ?? '-'
      },
    }))

  // 加入操作欄
  cols.push({
    title: '操作',
    key: 'actions',
    render: (row) => h(NSpace, null, () => [
      h(NButton, { size: 'small', onClick: () => handleEdit(row) }, () => '編輯'),
    ]),
  })

  return cols
})

// 新增人員
function handleAdd() {
  editingId.value = null
  formData.value = fieldStore.buildInitialFormData()
  showModal.value = true
}

// 編輯人員
function handleEdit(row: any) {
  editingId.value = row.id
  formData.value = { ...row }
  showModal.value = true
}

// 提交表單
async function handleSubmit() {
  try {
    await dynamicFormRef.value?.validate()
    
    isSubmitting.value = true
    
    if (editingId.value) {
      await personnelStore.updatePersonnel({
        id: editingId.value,
        ...formData.value,
      })
      message.success('更新成功')
    } else {
      await personnelStore.createPersonnel(formData.value)
      message.success('新增成功')
    }
    
    showModal.value = false
    await personnelStore.fetchPersonnelList()
  } catch (error) {
    if (error instanceof Error) {
      message.error(error.message)
    }
  } finally {
    isSubmitting.value = false
  }
}

// 初始化
onMounted(async () => {
  await fieldStore.fetchFields('personnel')
  await personnelStore.fetchPersonnelList()
})
</script>
```

### 5.2 修改 FieldManagement.vue

更新欄位管理頁面，支援動態欄位標記：

```vue
<template>
  <div class="field-management">
    <n-page-header title="欄位管理">
      <template #extra>
        <n-button type="primary" @click="handleAdd">
          <template #icon><n-icon><add-outline /></n-icon></template>
          新增欄位
        </n-button>
      </template>
    </n-page-header>

    <n-data-table
      :columns="columns"
      :data="fieldStore.sortedFields"
      :loading="fieldStore.isLoading"
    />

    <!-- 新增/編輯 Modal -->
    <n-modal
      v-model:show="showModal"
      preset="card"
      :title="editingId ? '編輯欄位' : '新增欄位'"
      style="width: 600px"
    >
      <n-form ref="formRef" :model="formData" :rules="rules" label-placement="left" label-width="120">
        <n-form-item label="欄位識別碼" path="fieldKey">
          <n-input
            v-model:value="formData.fieldKey"
            :disabled="!!editingId && !formData.isDynamic"
            placeholder="英文開頭，只允許英文、數字、底線"
          />
        </n-form-item>
        
        <n-form-item label="欄位名稱" path="fieldName">
          <n-input v-model:value="formData.fieldName" placeholder="顯示名稱" />
        </n-form-item>
        
        <n-form-item label="欄位類型" path="fieldType">
          <n-select
            v-model:value="formData.fieldType"
            :options="fieldTypeOptions"
            placeholder="選擇類型"
          />
        </n-form-item>
        
        <n-form-item label="欄位分類">
          <n-input v-model:value="formData.fieldCategory" placeholder="如：基本資料、聯絡資訊" />
        </n-form-item>

        <n-form-item label="動態欄位">
          <n-switch v-model:value="formData.isDynamic" :disabled="!!editingId">
            <template #checked>是（存於 extraData）</template>
            <template #unchecked>否（固定欄位）</template>
          </n-switch>
        </n-form-item>

        <n-form-item label="是否必填">
          <n-switch v-model:value="formData.isRequired" />
        </n-form-item>
        
        <n-form-item label="是否顯示">
          <n-switch v-model:value="formData.isVisible" />
        </n-form-item>
        
        <n-form-item label="是否可編輯">
          <n-switch v-model:value="formData.isEditable" />
        </n-form-item>

        <n-form-item v-if="formData.fieldType === 'SELECT'" label="選項設定">
          <n-dynamic-input
            v-model:value="selectOptions"
            :on-create="() => ({ label: '', value: '' })"
          >
            <template #default="{ value }">
              <n-space>
                <n-input v-model:value="value.label" placeholder="顯示文字" />
                <n-input v-model:value="value.value" placeholder="值" />
              </n-space>
            </template>
          </n-dynamic-input>
        </n-form-item>
        
        <n-form-item label="排序順序">
          <n-input-number v-model:value="formData.sortOrder" :min="1" />
        </n-form-item>
        
        <n-form-item label="描述說明">
          <n-input v-model:value="formData.description" type="textarea" :rows="2" />
        </n-form-item>
      </n-form>
      
      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false">取消</n-button>
          <n-button type="primary" :loading="isSubmitting" @click="handleSubmit">
            確定
          </n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, watch } from 'vue'
import {
  NPageHeader,
  NButton,
  NIcon,
  NDataTable,
  NModal,
  NForm,
  NFormItem,
  NInput,
  NInputNumber,
  NSelect,
  NSwitch,
  NSpace,
  NTag,
  NDynamicInput,
  useMessage,
  useDialog,
} from 'naive-ui'
import type { FormInst } from 'naive-ui'
import { AddOutline, CreateOutline, TrashOutline } from '@vicons/ionicons5'
import { useFieldStore } from '@/stores/field'
import type { FieldCreateRequest } from '@/types/field'

const message = useMessage()
const dialog = useDialog()
const fieldStore = useFieldStore()

const showModal = ref(false)
const editingId = ref<string | null>(null)
const isSubmitting = ref(false)
const formRef = ref<FormInst | null>(null)
const selectOptions = ref<{ label: string; value: string }[]>([])

const formData = ref<Partial<FieldCreateRequest>>({
  tableName: 'personnel',
  fieldKey: '',
  fieldName: '',
  fieldType: 'TEXT',
  fieldCategory: '',
  isDynamic: true,  // 新增時預設為動態欄位
  isRequired: false,
  isVisible: true,
  isEditable: true,
  sortOrder: 1,
})

const fieldTypeOptions = [
  { label: '文字 (TEXT)', value: 'TEXT' },
  { label: '多行文字 (TEXTAREA)', value: 'TEXTAREA' },
  { label: '數字 (NUMBER)', value: 'NUMBER' },
  { label: '日期 (DATE)', value: 'DATE' },
  { label: '電子郵件 (EMAIL)', value: 'EMAIL' },
  { label: '電話 (PHONE)', value: 'PHONE' },
  { label: '下拉選單 (SELECT)', value: 'SELECT' },
  { label: '是/否 (BOOLEAN)', value: 'BOOLEAN' },
]

const rules = {
  fieldKey: [
    { required: true, message: '請輸入欄位識別碼' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '格式錯誤：英文開頭，只允許英文、數字、底線' },
  ],
  fieldName: [{ required: true, message: '請輸入欄位名稱' }],
  fieldType: [{ required: true, message: '請選擇欄位類型' }],
}

// 表格欄位
const columns = computed(() => [
  {
    title: '欄位名稱',
    key: 'fieldName',
  },
  {
    title: '識別碼',
    key: 'fieldKey',
  },
  {
    title: '類型',
    key: 'fieldType',
    render: (row) => h(NTag, { size: 'small' }, () => row.fieldType),
  },
  {
    title: '分類',
    key: 'fieldCategory',
  },
  {
    title: '動態欄位',
    key: 'isDynamic',
    render: (row) => h(NTag, { 
      type: row.isDynamic ? 'info' : 'default',
      size: 'small',
    }, () => row.isDynamic ? '動態' : '固定'),
  },
  {
    title: '必填',
    key: 'isRequired',
    render: (row) => row.isRequired ? '是' : '否',
  },
  {
    title: '顯示',
    key: 'isVisible',
    render: (row) => row.isVisible ? '是' : '否',
  },
  {
    title: '排序',
    key: 'sortOrder',
  },
  {
    title: '操作',
    key: 'actions',
    render: (row) => h(NSpace, null, () => [
      h(NButton, { size: 'small', quaternary: true, onClick: () => handleEdit(row) }, 
        () => h(NIcon, null, () => h(CreateOutline))),
      row.isDynamic && h(NButton, { 
        size: 'small', 
        quaternary: true, 
        type: 'error',
        onClick: () => handleDelete(row),
      }, () => h(NIcon, null, () => h(TrashOutline))),
    ]),
  },
])

// 監聽選項變化
watch(selectOptions, (options) => {
  formData.value.options = JSON.stringify(options)
}, { deep: true })

// 新增
function handleAdd() {
  editingId.value = null
  formData.value = {
    tableName: 'personnel',
    fieldKey: '',
    fieldName: '',
    fieldType: 'TEXT',
    fieldCategory: '',
    isDynamic: true,
    isRequired: false,
    isVisible: true,
    isEditable: true,
    sortOrder: fieldStore.fields.length + 1,
  }
  selectOptions.value = []
  showModal.value = true
}

// 編輯
function handleEdit(row: any) {
  editingId.value = row.id
  formData.value = { ...row }
  selectOptions.value = row.options ? JSON.parse(row.options) : []
  showModal.value = true
}

// 刪除（停用）
function handleDelete(row: any) {
  dialog.warning({
    title: '確認停用',
    content: `確定要停用欄位「${row.fieldName}」嗎？停用後已存在的資料不會被刪除。`,
    positiveText: '確定',
    negativeText: '取消',
    onPositiveClick: async () => {
      await fieldStore.deactivateField(row.id, '管理員手動停用')
      message.success('欄位已停用')
    },
  })
}

// 提交
async function handleSubmit() {
  try {
    await formRef.value?.validate()
    
    isSubmitting.value = true
    
    if (editingId.value) {
      await fieldStore.updateField({
        id: editingId.value,
        ...formData.value,
      })
      message.success('更新成功')
    } else {
      await fieldStore.createField(formData.value as FieldCreateRequest)
      message.success('新增成功')
    }
    
    showModal.value = false
  } catch (error) {
    if (error instanceof Error) {
      message.error(error.message)
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>
```

---

## 六、注意事項

### 6.1 表單資料結構

```typescript
// 表單資料結構
const formData = {
  // 固定欄位（直接存取）
  employeeId: 'E001',
  name: '王小明',
  department: '資訊室',
  
  // 動態欄位（存於 extraData）
  extraData: {
    emergencyContact: '王大明',
    emergencyPhone: '0912-345678',
    bloodType: 'A',
  }
}
```

### 6.2 欄位路徑對應

| 欄位類型 | v-model 路徑 | 驗證 path |
|----------|--------------|-----------|
| 固定欄位 | `formData.name` | `name` |
| 動態欄位 | `formData.extraData.customField` | `extraData.customField` |

### 6.3 效能建議

1. **欄位定義快取**：使用 Pinia store 快取欄位定義，避免重複請求
2. **表單初始化**：使用 `buildInitialFormData()` 建立初始資料
3. **驗證規則**：使用 `buildValidationRules()` 動態生成驗證規則

### 6.4 權限控制

- 只有 `DB_MANAGER` 角色可以新增/修改/停用欄位
- 固定欄位不允許停用或修改 fieldKey
- 前端應根據 `viewRoles`、`editRoles` 控制欄位顯示/編輯權限

---

## 七、測試檢查清單

- [ ] 載入欄位定義
- [ ] 動態渲染表單（依類別分組）
- [ ] 固定欄位輸入/顯示
- [ ] 動態欄位輸入/顯示
- [ ] 表單驗證（必填欄位）
- [ ] 新增人員（含動態欄位）
- [ ] 編輯人員（含動態欄位）
- [ ] 欄位管理 - 新增動態欄位
- [ ] 欄位管理 - 修改欄位
- [ ] 欄位管理 - 停用欄位
- [ ] 表格動態欄位顯示
- [ ] SELECT 類型選項設定
