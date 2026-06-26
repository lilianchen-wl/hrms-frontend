<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  NModal,
  NButton,
  NCheckbox,
  NCheckboxGroup,
  NDivider,
  NSpace,
  NText,
  NScrollbar,
} from 'naive-ui'
import type { FieldDefinition } from '@/types/field'

const props = defineProps<{
  show: boolean
  fields: FieldDefinition[]
  exportType: 'csv' | 'excel'
  loading?: boolean
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  confirm: [fieldKeys: string[]]
}>()

const selectedKeys = ref<string[]>([])

// 按 fieldCategory 分組
const fieldsByCategory = computed(() => {
  const grouped: Record<string, FieldDefinition[]> = {}
  props.fields.forEach((field) => {
    const category = field.fieldCategory || '其他'
    if (!grouped[category]) {
      grouped[category] = []
    }
    grouped[category].push(field)
  })
  return grouped
})

const allKeys = computed(() => props.fields.map((f) => f.fieldKey))

const isAllSelected = computed(() => selectedKeys.value.length === allKeys.value.length)
const isIndeterminate = computed(
  () => selectedKeys.value.length > 0 && selectedKeys.value.length < allKeys.value.length
)

// Modal 開啟時預設全選
watch(
  () => props.show,
  (val) => {
    if (val) {
      selectedKeys.value = [...allKeys.value]
    }
  }
)

function handleSelectAll(checked: boolean) {
  selectedKeys.value = checked ? [...allKeys.value] : []
}

function handleClose() {
  emit('update:show', false)
}

function handleConfirm() {
  emit('confirm', [...selectedKeys.value])
}

const title = computed(() => (props.exportType === 'excel' ? '選擇匯出欄位（Excel）' : '選擇匯出欄位（CSV）'))
const confirmLabel = computed(() => (props.exportType === 'excel' ? '匯出 Excel' : '匯出 CSV'))
</script>

<template>
  <NModal
    :show="show"
    preset="card"
    :title="title"
    style="width: 640px"
    :mask-closable="false"
    @update:show="emit('update:show', $event)"
  >
    <div>
      <!-- 全選 + 計數 -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px">
        <NCheckbox
          :checked="isAllSelected"
          :indeterminate="isIndeterminate"
          @update:checked="handleSelectAll"
        >
          全選
        </NCheckbox>
        <NText depth="3" style="font-size: 13px">
          已選 {{ selectedKeys.length }} / {{ allKeys.length }} 欄位
        </NText>
      </div>

      <NDivider style="margin: 8px 0" />

      <!-- 欄位清單（可捲動） -->
      <NScrollbar style="max-height: 400px">
        <div style="padding-right: 8px">
          <template v-for="(categoryFields, category) in fieldsByCategory" :key="category">
            <div style="margin-bottom: 12px">
              <NText strong style="font-size: 13px; color: #666; display: block; margin-bottom: 6px">
                {{ category }}
              </NText>
              <NCheckboxGroup v-model:value="selectedKeys">
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px 8px">
                  <NCheckbox
                    v-for="field in categoryFields"
                    :key="field.fieldKey"
                    :value="field.fieldKey"
                    :label="field.fieldName || field.fieldKey"
                  />
                </div>
              </NCheckboxGroup>
            </div>
          </template>
        </div>
      </NScrollbar>
    </div>

    <template #footer>
      <NSpace justify="end">
        <NButton @click="handleClose">取消</NButton>
        <NButton
          type="primary"
          :disabled="selectedKeys.length === 0 || loading"
          :loading="loading"
          @click="handleConfirm"
        >
          {{ confirmLabel }}
        </NButton>
      </NSpace>
    </template>
  </NModal>
</template>
