import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { FieldDefinition, FieldCreateRequest, FieldUpdateRequest } from '@/types/field'
import fieldApi from '@/api/field'
import { useFieldPermission } from '@/composables/useFieldPermission'

export const useFieldStore = defineStore('field', () => {
  const { canView, canEdit } = useFieldPermission()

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
      .filter((f) => f.isVisible && f.status === 'ACTIVE' && canView(f))
      .sort((a, b) => a.sortOrder - b.sortOrder)
  )

  // 依類別分組的欄位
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

  // 固定欄位
  const staticFields = computed(() =>
    visibleFields.value.filter((f) => !f.isDynamic)
  )

  // 動態欄位
  const dynamicFields = computed(() =>
    visibleFields.value.filter((f) => f.isDynamic)
  )

  // 可編輯欄位
  const editableFields = computed(() =>
    visibleFields.value.filter((f) => f.isEditable && canEdit(f))
  )

  // 必填欄位
  const requiredFields = computed(() =>
    visibleFields.value.filter((f) => f.isRequired)
  )

  // 欄位是否需審核的 key→boolean map（fieldKey 未註冊時保守視為 true）
  const requiresApprovalMap = computed<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {}
    fields.value.forEach((f) => {
      map[f.fieldKey] = f.requiresApproval !== false
    })
    return map
  })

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

  async function fetchFieldById(id: string) {
    isLoading.value = true
    try {
      const response = await fieldApi.getById(id)
      currentField.value = response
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
      if (currentField.value?.id === data.id) {
        currentField.value = response
      }
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function updateFieldUiConfig(tableName: string, fieldKey: string, data: FieldUpdateRequest) {
    isLoading.value = true
    try {
      const response = await fieldApi.updateUiConfig(tableName, fieldKey, data)
      const index = fields.value.findIndex((f) => f.tableName === tableName && f.fieldKey === fieldKey)
      if (index >= 0) {
        fields.value[index] = response
      }
      if (currentField.value?.tableName === tableName && currentField.value?.fieldKey === fieldKey) {
        currentField.value = response
      }
      return response
    } finally {
      isLoading.value = false
    }
  }

  async function deleteField(id: string) {
    isLoading.value = true
    try {
      await fieldApi.deactivate(id)
      fields.value = fields.value.filter((f) => f.id !== id)
      if (currentField.value?.id === id) {
        currentField.value = null
      }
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
        fields.value[index] = Object.assign({}, fields.value[index], { status: 'INACTIVE' as const })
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

  async function updateFieldOrder(fieldIds: string[]) {
    isLoading.value = true
    try {
      await fieldApi.updateOrder(fieldIds)
      fieldIds.forEach((id, index) => {
        const field = fields.value.find((f) => f.id === id)
        if (field) {
          field.sortOrder = index + 1
        }
      })
    } finally {
      isLoading.value = false
    }
  }

  function getFieldByKey(fieldKey: string): FieldDefinition | undefined {
    return fields.value.find((f) => f.fieldKey === fieldKey)
  }

  // 根據欄位定義建立驗證規則
  function buildValidationRules() {
    const rules: Record<string, any[]> = {}

    requiredFields.value.forEach((field) => {
      const path = field.isDynamic ? `extraData.${field.fieldKey}` : field.fieldKey
      rules[path] = [
        {
          required: true,
          message: `${field.fieldName}為必填欄位`,
          trigger: ['blur', 'change'],
        },
      ]
    })

    return rules
  }

  // 根據欄位定義建立初始表單資料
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
    editableFields,
    fieldsByCategory,
    staticFields,
    dynamicFields,
    requiredFields,
    requiresApprovalMap,

    // Actions
    fetchFields,
    fetchFieldById,
    createField,
    updateField,
    updateFieldUiConfig,
    deleteField,
    deactivateField,
    reactivateField,
    updateFieldOrder,
    getFieldByKey,
    buildValidationRules,
    buildInitialFormData,
  }
})
