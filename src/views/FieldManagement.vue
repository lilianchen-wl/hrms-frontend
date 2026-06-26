<script setup lang="ts">
  import { ref, h, onMounted, computed, watch } from 'vue'
  import {
    NCard,
    NButton,
    NIcon,
    NSpace,
    NModal,
    NForm,
    NFormItem,
    NInput,
    NSelect,
    NSwitch,
    NInputNumber,
    NTag,
    NDynamicInput,
    useMessage,
    useDialog,
  } from 'naive-ui'
  import type { DataTableColumns, FormInst, FormRules, SelectOption } from 'naive-ui'
  import { AddOutline, CreateOutline, TrashOutline, InformationCircleOutline } from '@vicons/ionicons5'
  import DataTable from '@/components/common/DataTable.vue'
  import { useFieldStore } from '@/stores/field'
  import type { FieldDefinition, FieldCreateRequest } from '@/types/field'
  import { parseRoles } from '@/types/field'
  import { ROLE_LABEL_MAP } from '@/types/user'
  import type { BackendRole } from '@/types/user'

  const props = withDefaults(
    defineProps<{
      tableName?: string
    }>(),
    {
      tableName: 'personnel',
    }
  )

  const message = useMessage()
  const dialog = useDialog()
  const fieldStore = useFieldStore()

  const showModal = ref(false)
  const modalTitle = ref('新增欄位')
  const formRef = ref<FormInst | null>(null)
  const formMode = ref<'add' | 'edit'>('add')
  const editingId = ref<string | null>(null)
  const selectOptions = ref<{ label: string; value: string }[]>([])
  const selectedViewRoles = ref<BackendRole[]>([])
  const selectedEditRoles = ref<BackendRole[]>([])

  const roleOptions: SelectOption[] = (Object.keys(ROLE_LABEL_MAP) as BackendRole[]).map((role) => ({
    label: ROLE_LABEL_MAP[role].label,
    value: role,
  }))

  const formData = ref<Partial<FieldCreateRequest>>({
    tableName: props.tableName,
    fieldKey: '',
    fieldName: '',
    description: '',
    fieldType: 'TEXT',
    fieldCategory: '基本資料',
    isDynamic: true,
    isRequired: false,
    isVisible: true,
    isEditable: true,
    requiresApproval: true,
    sortOrder: 1,
    defaultValue: '',
    validationRule: '',
  })

  const rules: FormRules = {
    fieldKey: [
      { required: true, message: '請輸入欄位代碼', trigger: 'blur' },
      {
        pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
        message: '英文開頭，只允許英文、數字、底線',
        trigger: 'blur',
      },
    ],
    fieldName: [{ required: true, message: '請輸入欄位名稱', trigger: 'blur' }],
    fieldType: [{ required: true, message: '請選擇欄位類型', trigger: 'change' }],
  }

  const fieldTypeOptions: SelectOption[] = [
    { label: '文字 (TEXT)', value: 'TEXT' },
    { label: '多行文字 (TEXTAREA)', value: 'TEXTAREA' },
    { label: '數字 (NUMBER)', value: 'NUMBER' },
    { label: '日期 (DATE)', value: 'DATE' },
    { label: '日期時間 (DATETIME)', value: 'DATETIME' },
    { label: '下拉選單 (SELECT)', value: 'SELECT' },
    { label: '多選選單 (MULTI_SELECT)', value: 'MULTI_SELECT' },
    { label: '單選按鈕 (RADIO)', value: 'RADIO' },
    { label: '核取方塊 (CHECKBOX)', value: 'CHECKBOX' },
    { label: '電話 (PHONE)', value: 'PHONE' },
    { label: '電子郵件 (EMAIL)', value: 'EMAIL' },
    { label: '布林值 (BOOLEAN)', value: 'BOOLEAN' },
  ]

  const fieldCategoryOptions: SelectOption[] = [
    { label: '基本資料', value: '基本資料' },
    { label: '人員分類', value: '人員分類' },
    { label: '任用資格', value: '任用資格' },
    { label: '聯絡資訊', value: '聯絡資訊' },
    { label: '學歷', value: '學歷' },
    { label: '其他', value: '其他' },
  ]

  const showOptionsField = computed(() => {
    const type = formData.value.fieldType
    return ['SELECT', 'MULTI_SELECT', 'RADIO', 'CHECKBOX'].includes(type || '')
  })

  const fieldTypeMap: Record<string, string> = {
    TEXT: '文字',
    TEXTAREA: '多行文字',
    NUMBER: '數字',
    DATE: '日期',
    DATETIME: '日期時間',
    SELECT: '下拉選單',
    MULTI_SELECT: '多選選單',
    RADIO: '單選按鈕',
    CHECKBOX: '核取方塊',
    FILE: '檔案',
    IMAGE: '圖片',
    PHONE: '電話',
    EMAIL: '電子郵件',
    BOOLEAN: '布林值',
  }

  const columns: DataTableColumns<FieldDefinition> = [
    {
      title: '排序',
      key: 'sortOrder',
      width: 60,
    },
    {
      title: '欄位代碼',
      key: 'fieldKey',
      width: 140,
    },
    {
      title: '欄位名稱',
      key: 'fieldName',
      width: 140,
    },
    {
      title: '欄位類型',
      key: 'fieldType',
      width: 100,
      render(row) {
        return fieldTypeMap[row.fieldType] || row.fieldType
      },
    },
    {
      title: '分類',
      key: 'fieldCategory',
      width: 100,
    },
    {
      title: '動態欄位',
      key: 'isDynamic',
      width: 90,
      render(row) {
        return h(
          NTag,
          {
            type: row.isDynamic ? 'info' : 'default',
            size: 'small',
          },
          () => (row.isDynamic ? '動態' : '固定')
        )
      },
    },
    {
      title: '必填',
      key: 'isRequired',
      width: 60,
      render(row) {
        return row.isRequired ? '是' : '否'
      },
    },
    {
      title: '顯示',
      key: 'isVisible',
      width: 60,
      render(row) {
        return row.isVisible ? '是' : '否'
      },
    },
    {
      title: '可編輯',
      key: 'isEditable',
      width: 70,
      render(row) {
        return row.isEditable ? '是' : '否'
      },
    },
    ...(props.tableName === 'personnel'
      ? [
          {
            title: '需審核',
            key: 'requiresApproval',
            width: 80,
            render(row: FieldDefinition) {
              return row.requiresApproval !== false ? '是' : '否'
            },
          } as DataTableColumns<FieldDefinition>[number],
        ]
      : []),
    {
      title: '可檢視角色',
      key: 'viewRoles',
      width: 140,
      render(row) {
        const roles = parseRoles(row.viewRoles)
        if (roles.length === 0) return h('span', { style: 'color: #999' }, '全部')
        return h(NSpace, { size: 4 }, () =>
          roles.map((role) => {
            const info = ROLE_LABEL_MAP[role]
            return info
              ? h(NTag, { size: 'small', type: info.type }, () => info.label)
              : h(NTag, { size: 'small' }, () => role)
          })
        )
      },
    },
    {
      title: '可編輯角色',
      key: 'editRoles',
      width: 140,
      render(row) {
        const roles = parseRoles(row.editRoles)
        if (roles.length === 0) return h('span', { style: 'color: #999' }, '全部')
        return h(NSpace, { size: 4 }, () =>
          roles.map((role) => {
            const info = ROLE_LABEL_MAP[role]
            return info
              ? h(NTag, { size: 'small', type: info.type }, () => info.label)
              : h(NTag, { size: 'small' }, () => role)
          })
        )
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render(row) {
        return h(NSpace, { size: 'small' }, () => [
          h(
            NButton,
            {
              size: 'small',
              quaternary: true,
              onClick: () => handleEdit(row),
            },
            { icon: () => h(NIcon, null, () => h(CreateOutline)) }
          ),
          row.isDynamic &&
            h(
              NButton,
              {
                size: 'small',
                quaternary: true,
                type: 'error',
                onClick: () => handleDeactivate(row),
              },
              { icon: () => h(NIcon, null, () => h(TrashOutline)) }
            ),
        ])
      },
    },
  ]

  // 監聽選項變化
  watch(
    selectOptions,
    (options) => {
      formData.value.options = JSON.stringify(options)
    },
    { deep: true }
  )

  onMounted(async () => {
    await fieldStore.fetchFields(props.tableName)
  })

  watch(
    () => props.tableName,
    async (newVal) => {
      await fieldStore.fetchFields(newVal)
    }
  )

  function handleAdd() {
    formMode.value = 'add'
    editingId.value = null
    modalTitle.value = '新增欄位'
    formData.value = {
      tableName: props.tableName,
      fieldKey: '',
      fieldName: '',
      description: '',
      fieldType: 'TEXT',
      fieldCategory: '基本資料',
      isDynamic: true,
      isRequired: false,
      isVisible: true,
      isEditable: true,
      requiresApproval: true,
      sortOrder: fieldStore.fields.length + 1,
      defaultValue: '',
      validationRule: '',
    }
    selectOptions.value = []
    selectedViewRoles.value = []
    selectedEditRoles.value = []
    showModal.value = true
  }

  function handleEdit(row: FieldDefinition) {
    formMode.value = 'edit'
    editingId.value = row.id ?? null
    modalTitle.value = '編輯欄位'
    formData.value = {
      tableName: row.tableName,
      fieldKey: row.fieldKey,
      fieldName: row.fieldName,
      description: row.description,
      fieldType: row.fieldType,
      fieldCategory: row.fieldCategory,
      isDynamic: row.isDynamic,
      isRequired: row.isRequired,
      isVisible: row.isVisible,
      isEditable: row.isEditable,
      requiresApproval: row.requiresApproval !== false,
      sortOrder: row.sortOrder,
      defaultValue: row.defaultValue,
      validationRule: row.validationRule,
    }
    selectOptions.value = row.options ? JSON.parse(row.options) : []
    selectedViewRoles.value = parseRoles(row.viewRoles)
    selectedEditRoles.value = parseRoles(row.editRoles)
    showModal.value = true
  }

  function handleDeactivate(row: FieldDefinition) {
    dialog.warning({
      title: '確認停用',
      content: `確定要停用欄位「${row.fieldName}」嗎？停用後已存在的資料不會被刪除。`,
      positiveText: '確定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await fieldStore.deactivateField(row.id, '管理員手動停用')
          message.success('欄位已停用')
        } catch (error: any) {
          message.error(error.message || '停用失敗')
        }
      },
    })
  }

  async function handleSubmit() {
    try {
      await formRef.value?.validate()
    } catch (validationError) {
      return
    }

    try {
      const submitData = {
        ...formData.value,
        viewRoles: selectedViewRoles.value.length > 0 ? selectedViewRoles.value.join(',') : '',
        editRoles: selectedEditRoles.value.length > 0 ? selectedEditRoles.value.join(',') : '',
      }

      if (formMode.value === 'edit') {
        if (submitData.isDynamic === false) {
          await fieldStore.updateFieldUiConfig(
            submitData.tableName || props.tableName,
            submitData.fieldKey || '',
            submitData as any
          )
        } else {
          if (!editingId.value) {
            message.error('找不到欄位 ID，無法更新')
            return
          }
          await fieldStore.updateField({
            id: editingId.value,
            ...submitData,
          } as any)
        }
        message.success('更新成功')
      } else {
        await fieldStore.createField(submitData as FieldCreateRequest)
        message.success('新增成功')
      }

      showModal.value = false
    } catch (error: any) {
      message.error(error?.message || '操作失敗')
    }
  }
</script>

<template>
  <div class="field-management-page">
    <!-- Data Table -->
    <NCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span>欄位定義</span>
          <NButton type="primary" @click="handleAdd">
            <template #icon>
              <NIcon :component="AddOutline" />
            </template>
            新增欄位
          </NButton>
        </div>
      </template>

      <DataTable
        :columns="columns"
        :data="fieldStore.sortedFields"
        :loading="fieldStore.isLoading"
        :pagination="false"
        :show-export="false"
        :show-refresh="true"
        @refresh="fieldStore.fetchFields"
      />
    </NCard>

    <!-- Add/Edit Modal -->
    <NModal
      v-model:show="showModal"
      :title="modalTitle"
      preset="card"
      style="width: 700px"
      :mask-closable="false"
    >
      <NForm
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-placement="left"
        label-width="120"
      >
        <NFormItem label="欄位代碼" path="fieldKey">
          <NInput
            v-model:value="formData.fieldKey"
            placeholder="英文開頭,只允許英文、數字、底線"
            :disabled="formData.isDynamic === false"
          >
            <template v-if="formData.isDynamic === false" #suffix>
              <NIcon
                :component="InformationCircleOutline"
                style="cursor: help"
                title="固定欄位的識別碼由資料庫 schema 決定,無法修改"
              />
            </template>
          </NInput>
          <template v-if="formData.isDynamic === false" #feedback>
            <span style="color: #999; font-size: 12px">
              固定欄位的識別碼由資料庫 schema 決定,無法修改
            </span>
          </template>
        </NFormItem>

        <NFormItem label="欄位名稱" path="fieldName">
          <NInput v-model:value="formData.fieldName" placeholder="請輸入欄位名稱" />
        </NFormItem>

        <NFormItem label="欄位分類">
          <NSelect
            v-model:value="formData.fieldCategory"
            :options="fieldCategoryOptions"
            placeholder="選擇分類"
            filterable
            tag
          />
        </NFormItem>

        <NFormItem label="說明">
          <NInput
            v-model:value="formData.description"
            type="textarea"
            placeholder="請輸入欄位說明"
          />
        </NFormItem>

        <NFormItem label="欄位類型" path="fieldType">
          <NSelect
            v-model:value="formData.fieldType"
            :options="fieldTypeOptions"
            :disabled="formData.isDynamic === false"
          />
          <template v-if="formData.isDynamic === false" #feedback>
            <span style="color: #999; font-size: 12px">
              固定欄位的類型由資料庫 schema 決定,無法修改
            </span>
          </template>
        </NFormItem>

        <NFormItem label="動態欄位">
          <NTag :type="formData.isDynamic ? 'info' : 'default'" size="medium">
            {{ formData.isDynamic ? '動態欄位' : '固定欄位' }}
          </NTag>
        </NFormItem>

        <NFormItem label="必填">
          <NSwitch v-model:value="formData.isRequired" />
        </NFormItem>

        <NFormItem label="顯示">
          <NSwitch v-model:value="formData.isVisible" />
        </NFormItem>

        <NFormItem label="可編輯">
          <NSwitch v-model:value="formData.isEditable" />
        </NFormItem>

        <NFormItem v-if="props.tableName === 'personnel'" label="需審核">
          <NSwitch v-model:value="formData.requiresApproval" />
        </NFormItem>

        <NFormItem label="可檢視角色">
          <NSelect
            v-model:value="selectedViewRoles"
            :options="roleOptions"
            multiple
            clearable
            placeholder="不限（所有角色皆可檢視）"
          />
        </NFormItem>

        <NFormItem label="可編輯角色">
          <NSelect
            v-model:value="selectedEditRoles"
            :options="roleOptions"
            multiple
            clearable
            placeholder="不限（所有角色皆可編輯）"
          />
        </NFormItem>

        <NFormItem v-if="showOptionsField" label="選項設定">
          <NDynamicInput
            v-model:value="selectOptions"
            :on-create="() => ({ label: '', value: '' })"
          >
            <template #default="{ value }">
              <NSpace>
                <NInput v-model:value="value.label" placeholder="顯示文字" style="width: 200px" />
                <NInput v-model:value="value.value" placeholder="值" style="width: 200px" />
              </NSpace>
            </template>
          </NDynamicInput>
        </NFormItem>

        <NFormItem label="排序">
          <NInputNumber v-model:value="formData.sortOrder" :min="0" />
        </NFormItem>

        <NFormItem label="預設值">
          <NInput v-model:value="formData.defaultValue" placeholder="請輸入預設值" />
        </NFormItem>

        <NFormItem label="驗證規則">
          <NInput v-model:value="formData.validationRule" placeholder="正則表達式或 JSON 格式" />
        </NFormItem>
      </NForm>

      <template #footer>
        <NSpace justify="end">
          <NButton @click="showModal = false">取消</NButton>
          <NButton type="primary" :loading="fieldStore.isLoading" @click="handleSubmit">
            確定
          </NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>
