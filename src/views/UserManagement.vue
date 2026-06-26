<script setup lang="ts">
  import { ref, watch, onMounted, computed, h, onUnmounted } from 'vue'
  import { debounce } from 'lodash-es'
  import {
    NButton,
    NIcon,
    NSpace,
    NModal,
    NForm,
    NFormItem,
    NInput,
    NSelect,
    NTag,
    NCheckboxGroup,
    NCheckbox,
    NPagination,
    NDataTable,
    useMessage,
    useDialog,
    type DataTableColumns,
    type FormInst,
    type FormRules,
  } from 'naive-ui'
  import { AddOutline, SearchOutline } from '@vicons/ionicons5'
  import { useUserManagementStore } from '@/stores/user-management'
  import { useUserStore } from '@/stores/user'
  import { useApprovalStore } from '@/stores/approval'
  import organizationApi from '@/api/organization'
  import personnelApi from '@/api/personnel'
  import metadataApi from '@/api/metadata'
  import type { EnumOption } from '@/api/metadata'
  import type { UserAccount } from '@/types/user-management'
  import { ROLE_LABEL_MAP, type BackendRole } from '@/types/user'

  const message = useMessage()
  const dialog = useDialog()
  const store = useUserManagementStore()
  const userStore = useUserStore()
  const approvalStore = useApprovalStore()

  // 篩選
  const keyword = ref('')
  const filterOrgId = ref<string | null>(null)
  const filterRole = ref<string | null>(null)

  // 機關搜尋選項
  const orgOptions = ref<{ label: string; value: string }[]>([])
  const orgSearchLoading = ref(false)

  async function fetchOrgOptions(query: string) {
    orgSearchLoading.value = true
    try {
      const orgs = await organizationApi.search(query)
      orgOptions.value = orgs.map((org: any) => ({ label: org.name, value: org.id }))
    } catch {
      // keep existing
    } finally {
      orgSearchLoading.value = false
    }
  }

  const handleOrgSearch = debounce(fetchOrgOptions, 300)

  // 可綁定人員選項
  const bindablePersonnelOptions = ref<{ label: string; value: string; disabled: boolean; bound: boolean }[]>([])
  const bindablePersonnelLoading = ref(false)

  async function fetchBindablePersonnel(orgId: string, excludeUserId?: string) {
    bindablePersonnelLoading.value = true
    try {
      const list = await personnelApi.getBindableByOrg(orgId, excludeUserId)
      bindablePersonnelOptions.value = list.map((p) => ({
        label: `${p.name}（${p.employeeId}）`,
        value: p.id,
        disabled: p.bound,
        bound: p.bound,
      }))
    } catch {
      bindablePersonnelOptions.value = []
    } finally {
      bindablePersonnelLoading.value = false
    }
  }

  const renderPersonnelOption = ({ node, option }: { node: any; option: any }) => {
    if (option.bound) {
      return h('div', { class: 'flex items-center justify-between w-full' }, [
        h('span', { class: 'text-gray-400' }, option.label as string),
        h(NTag, { size: 'small', type: 'warning', bordered: false }, () => '已綁定'),
      ])
    }
    return node
  }

  // 遠端搜尋已過濾，本地不再篩選
  const remoteFilter = () => true

  onUnmounted(() => {
    handleOrgSearch.cancel()
  })

  // 角色選項
  const roleOptions = ref<EnumOption[]>([])

  async function loadRoleOptions() {
    try {
      roleOptions.value = await metadataApi.getEnumOptions('user-role')
    } catch {
      // fallback 硬編碼
      roleOptions.value = [
        { value: 'GENERAL_USER', label: '一般使用者' },
        { value: 'HR_MANAGER', label: '資通人力作業管理者' },
        { value: 'ORG_MANAGER', label: '機關管理者' },
        { value: 'HR_VIEWER', label: '資通人力作業檢視者' },
        { value: 'DB_MANAGER', label: '資料庫管理者' },
      ]
    }
  }

  // 表格欄位
  const columns = computed<DataTableColumns<UserAccount>>(() => [
    {
      title: '帳號',
      key: 'username',
      width: 150,
    },
    {
      title: '姓名',
      key: 'personnelName',
      width: 120,
      render(row) {
        return row.personnelName || h('span', { class: 'text-gray-400' }, '—')
      },
    },
    {
      title: '機關',
      key: 'organizationName',
      width: 200,
      ellipsis: { tooltip: true },
    },
    {
      title: '角色',
      key: 'roles',
      width: 260,
      render(row) {
        return h(
          NSpace,
          { size: 4 },
          {
            default: () =>
              row.roles.map((role) => {
                const info = ROLE_LABEL_MAP[role as BackendRole]
                return h(
                  NTag,
                  { size: 'small', type: info?.type || 'default', bordered: false },
                  { default: () => info?.label || role },
                )
              }),
          },
        )
      },
    },
    {
      title: '狀態',
      key: 'status',
      width: 80,
      render(row) {
        return h(
          NTag,
          {
            size: 'small',
            type: row.status === 'ACTIVE' ? 'success' : 'default',
            bordered: false,
          },
          { default: () => (row.status === 'ACTIVE' ? '啟用' : '停用') },
        )
      },
    },
    {
      title: '最後登入',
      key: 'lastLoginAt',
      width: 160,
      render(row) {
        if (!row.lastLoginAt) return h('span', { class: 'text-gray-400' }, '尚未登入')
        return new Date(row.lastLoginAt).toLocaleString('zh-TW')
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render(row) {
        const isDbManager = userStore.user?.roles.includes('DB_MANAGER')
        const isOrgManager = userStore.user?.roles.includes('ORG_MANAGER')
        const targetIsDbManager = row.roles.includes('DB_MANAGER')

        // DB_MANAGER：顯示「編輯」按鈕（角色指派、停用已整合進編輯 Modal）
        if (isDbManager) {
          return h(NSpace, { size: 4 }, {
            default: () => [
              h(
                NButton,
                { size: 'small', onClick: () => openEditModal(row) },
                { default: () => '編輯' },
              ),
            ],
          })
        }

        // ORG_MANAGER：對 DB_MANAGER 帳號不顯示任何按鈕
        if (isOrgManager && !targetIsDbManager) {
          return h(NSpace, { size: 4 }, {
            default: () => [
              h(
                NButton,
                { size: 'small', type: 'info', ghost: true, onClick: () => openPermissionModal(row) },
                { default: () => '申請角色變更' },
              ),
            ],
          })
        }

        // 其他情況（ORG_MANAGER 看 DB_MANAGER 帳號、或其他角色）：不顯示按鈕
        return null
      },
    },
  ])

  // 搜尋
  function handleSearch() {
    store.setSearchParams({
      keyword: keyword.value || undefined,
      organizationId: filterOrgId.value || undefined,
      role: filterRole.value || undefined,
    })
    store.setPage(1)
    store.fetchUserList()
  }

  function handleReset() {
    keyword.value = ''
    filterOrgId.value = null
    filterRole.value = null
    store.resetSearchParams()
    store.fetchUserList()
  }

  function handlePageChange(p: number) {
    store.setPage(p)
    store.fetchUserList()
  }

  function handlePageSizeChange(s: number) {
    store.setPageSize(s)
    store.fetchUserList()
  }

  // ===== 新增帳號 Modal =====
  const showCreateModal = ref(false)
  const createFormRef = ref<FormInst | null>(null)
  const createForm = ref({
    username: '',
    password: '',
    organizationId: '' as string,
    personnelId: null as string | null,
    roleCodes: [] as string[],
  })

  const createRules: FormRules = {
    username: [{ required: true, message: '請輸入帳號', trigger: 'blur' }],
    password: [
      { required: true, message: '請輸入密碼', trigger: 'blur' },
      { min: 6, max: 100, message: '密碼長度需 6-100 字元', trigger: 'blur' },
    ],
    organizationId: [{ required: true, message: '請選擇機關', trigger: 'change' }],
    roleCodes: [
      {
        type: 'array',
        required: true,
        message: '請至少選擇一個角色',
        trigger: 'change',
      },
    ],
  }

  function openCreateModal() {
    createForm.value = {
      username: '',
      password: '',
      organizationId: '',
      personnelId: null,
      roleCodes: [],
    }
    showCreateModal.value = true
  }

  async function handleCreate() {
    const valid = await createFormRef.value?.validate().catch(() => false)
    if (!valid) return

    try {
      await store.createUser(createForm.value)
      message.success('帳號建立成功')
      showCreateModal.value = false
    } catch (error: any) {
      message.error(error?.response?.data?.message || '建立失敗')
    }
  }

  // ===== 編輯帳號 Modal =====
  const showEditModal = ref(false)
  const editFormRef = ref<FormInst | null>(null)
  const editingUserId = ref<string>('')
  const editForm = ref({
    password: '',
    organizationId: '' as string,
    personnelId: null as string | null,
    roleCodes: [] as string[],
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  })

  const editRules: FormRules = {
    password: [
      { min: 6, max: 100, message: '密碼長度需 6-100 字元', trigger: 'blur' },
    ],
    organizationId: [{ required: true, message: '請選擇機關', trigger: 'change' }],
    roleCodes: [
      {
        type: 'array',
        required: true,
        message: '請至少選擇一個角色',
        trigger: 'change',
      },
    ],
  }

  const isInitEditForm = ref(false)

  function openEditModal(user: UserAccount) {
    editingUserId.value = user.id
    isInitEditForm.value = true
    editForm.value = {
      password: '',
      organizationId: user.organizationId,
      personnelId: user.personnelId,
      roleCodes: [...user.roles],
      status: user.status,
    }
    // 確保機關選項包含當前機關
    if (!orgOptions.value.some((o) => o.value === user.organizationId)) {
      orgOptions.value.unshift({ label: user.organizationName, value: user.organizationId })
    }
    // 載入該機關的可綁定人員
    if (user.organizationId) {
      fetchBindablePersonnel(user.organizationId, user.id)
    }
    showEditModal.value = true
  }

  // 新增帳號：機關變更時載入可綁定人員
  watch(
    () => createForm.value.organizationId,
    (orgId) => {
      createForm.value.personnelId = null
      if (orgId) {
        fetchBindablePersonnel(orgId)
      } else {
        bindablePersonnelOptions.value = []
      }
    },
  )

  // 編輯帳號：機關變更時載入可綁定人員
  watch(
    () => editForm.value.organizationId,
    (orgId) => {
      if (isInitEditForm.value) {
        isInitEditForm.value = false
        return
      }
      editForm.value.personnelId = null
      if (orgId) {
        fetchBindablePersonnel(orgId, editingUserId.value)
      } else {
        bindablePersonnelOptions.value = []
      }
    },
  )

  async function handleEdit() {
    const valid = await editFormRef.value?.validate().catch(() => false)
    if (!valid) return

    try {
      const data: Record<string, any> = {
        organizationId: editForm.value.organizationId,
        personnelId: editForm.value.personnelId,
        status: editForm.value.status,
      }
      if (editForm.value.password) {
        data.password = editForm.value.password
      }
      await store.updateUser(editingUserId.value, data)
      // 同步更新角色
      await store.updateUserRoles(editingUserId.value, editForm.value.roleCodes)
      message.success('帳號更新成功')
      showEditModal.value = false
    } catch (error: any) {
      message.error(error?.response?.data?.message || '更新失敗')
    }
  }

  // ===== 停用（由編輯 Modal 的狀態欄位取代，保留函式供未來使用） =====
  function handleDeactivate(user: UserAccount) {
    dialog.warning({
      title: '停用帳號',
      content: `確定要停用帳號「${user.username}」嗎？停用後該帳號將無法登入。`,
      positiveText: '確定停用',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          await store.deactivateUser(user.id)
          message.success('帳號已停用')
        } catch (error: any) {
          message.error(error?.response?.data?.message || '停用失敗')
        }
      },
    })
  }

  // ===== 權限申請 Modal =====
  const showPermissionModal = ref(false)
  const permissionTarget = ref<UserAccount | null>(null)
  const rolesToGrant = ref<BackendRole[]>([])
  const rolesToRemove = ref<BackendRole[]>([])
  const isSubmittingPermission = ref(false)

  // ORG_MANAGER / DB_MANAGER 皆可管理除 DB_MANAGER 以外的所有角色
  const MANAGEABLE_ROLES: BackendRole[] = ['ORG_MANAGER', 'HR_MANAGER', 'HR_VIEWER', 'GENERAL_USER']

  const canManagePermissions = computed(() => {
    const userRoles = userStore.user?.roles || []
    return userRoles.includes('ORG_MANAGER') || userRoles.includes('DB_MANAGER')
  })

  // 可「授予」的角色：目標使用者目前「沒有」的可管理角色
  const grantableRoleOptions = computed(() => {
    if (!canManagePermissions.value || !permissionTarget.value) return []
    const current = new Set(permissionTarget.value.roles as BackendRole[])
    return MANAGEABLE_ROLES.filter((r) => !current.has(r)).map((role) => ({
      label: ROLE_LABEL_MAP[role]?.label || role,
      value: role,
    }))
  })

  // 可「移除」的角色：目標使用者目前「擁有」的可管理角色
  const removableRoleOptions = computed(() => {
    if (!canManagePermissions.value || !permissionTarget.value) return []
    const current = new Set(permissionTarget.value.roles as BackendRole[])
    return MANAGEABLE_ROLES.filter((r) => current.has(r)).map((role) => ({
      label: ROLE_LABEL_MAP[role]?.label || role,
      value: role,
    }))
  })

  function openPermissionModal(row: UserAccount) {
    permissionTarget.value = row
    rolesToGrant.value = []
    rolesToRemove.value = []
    showPermissionModal.value = true
  }

  async function handlePermissionSubmit() {
    if (!permissionTarget.value) return
    if (rolesToGrant.value.length === 0 && rolesToRemove.value.length === 0) {
      message.warning('請至少選擇一個要授予或移除的角色')
      return
    }
    const overlap = rolesToGrant.value.filter((r) => rolesToRemove.value.includes(r))
    if (overlap.length > 0) {
      message.warning('同一角色不能同時授予與移除')
      return
    }
    isSubmittingPermission.value = true
    try {
      await approvalStore.submitForApproval({
        organizationId: userStore.user!.organizationId,
        requestType: 'PERMISSION_GRANT',
        entityType: 'PERMISSION',
        entityId: permissionTarget.value.id,
        afterData: {
          rolesToGrant: [...rolesToGrant.value],
          rolesToRemove: [...rolesToRemove.value],
        },
      })
      message.success('權限變更申請已送出')
      showPermissionModal.value = false
    } catch (error: any) {
      message.error(error?.response?.data?.message || error?.message || '申請送出失敗')
    } finally {
      isSubmittingPermission.value = false
    }
  }

  // 初始化
  onMounted(async () => {
    await Promise.all([fetchOrgOptions(''), loadRoleOptions()])
    store.fetchUserList()
  })
</script>

<template>
  <div class="p-6">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-xl font-bold">帳號管理</h2>
      <NButton v-if="userStore.user?.roles.includes('DB_MANAGER')" type="primary" @click="openCreateModal">
        <template #icon>
          <NIcon><AddOutline /></NIcon>
        </template>
        新增帳號
      </NButton>
    </div>

    <!-- 篩選列 -->
    <div class="mb-4 flex items-center gap-3 flex-wrap">
      <NInput
        v-model:value="keyword"
        placeholder="搜尋帳號..."
        clearable
        style="width: 200px"
        @keyup.enter="handleSearch"
      />
      <NSelect
        v-model:value="filterOrgId"
        :options="orgOptions"
        placeholder="篩選機關"
        filterable
        remote
        clearable
        :filter="remoteFilter"
        :loading="orgSearchLoading"
        style="width: 220px"
        @search="handleOrgSearch"
      />
      <NSelect
        v-model:value="filterRole"
        :options="roleOptions"
        placeholder="篩選角色"
        clearable
        style="width: 180px"
      />
      <NButton type="primary" @click="handleSearch">
        <template #icon>
          <NIcon><SearchOutline /></NIcon>
        </template>
        搜尋
      </NButton>
      <NButton @click="handleReset">重設</NButton>
    </div>

    <!-- 資料表 -->
    <NDataTable
      :columns="columns"
      :data="store.userList"
      :loading="store.isLoading"
      :scroll-x="1200"
      :bordered="false"
      size="small"
    />
    <div class="mt-4 flex items-center justify-between">
      <span class="text-sm text-gray-500">共 {{ store.total }} 筆</span>
      <NPagination
        :page="store.page"
        :page-size="store.pageSize"
        :item-count="store.total"
        :page-sizes="[10, 20, 50]"
        show-size-picker
        @update:page="handlePageChange"
        @update:page-size="handlePageSizeChange"
      />
    </div>

    <!-- 新增帳號 Modal -->
    <NModal
      v-model:show="showCreateModal"
      title="新增帳號"
      preset="card"
      style="width: 520px; max-height: 80vh"
      content-class="!overflow-y-auto"
      :mask-closable="false"
    >
      <NForm
        ref="createFormRef"
        :model="createForm"
        :rules="createRules"
        label-placement="left"
        label-width="80"
      >
        <NFormItem label="帳號" path="username">
          <NInput v-model:value="createForm.username" placeholder="請輸入帳號" />
        </NFormItem>
        <NFormItem label="密碼" path="password">
          <NInput
            v-model:value="createForm.password"
            type="password"
            show-password-on="click"
            placeholder="請輸入密碼（6-100 字元）"
          />
        </NFormItem>
        <NFormItem label="機關" path="organizationId">
          <NSelect
            v-model:value="createForm.organizationId"
            :options="orgOptions"
            placeholder="搜尋機關..."
            filterable
            remote
            :filter="remoteFilter"
            :loading="orgSearchLoading"
            @search="handleOrgSearch"
          />
        </NFormItem>
        <NFormItem label="綁定人員" path="personnelId">
          <NSelect
            v-model:value="createForm.personnelId"
            :options="bindablePersonnelOptions"
            :placeholder="createForm.organizationId ? '選擇綁定人員（選填）' : '請先選擇機關'"
            :disabled="!createForm.organizationId"
            :loading="bindablePersonnelLoading"
            :render-option="renderPersonnelOption"
            filterable
            clearable
          />
        </NFormItem>
        <NFormItem label="角色" path="roleCodes">
          <NCheckboxGroup v-model:value="createForm.roleCodes">
            <NSpace>
              <NCheckbox
                v-for="role in roleOptions"
                :key="role.value"
                :value="role.value"
                :label="role.label"
              />
            </NSpace>
          </NCheckboxGroup>
        </NFormItem>
      </NForm>
      <template #action>
        <NSpace justify="end">
          <NButton @click="showCreateModal = false">取消</NButton>
          <NButton type="primary" :loading="store.isLoading" @click="handleCreate">建立</NButton>
        </NSpace>
      </template>
    </NModal>

    <!-- 編輯帳號 Modal -->
    <NModal
      v-model:show="showEditModal"
      title="編輯帳號"
      preset="card"
      style="width: 520px; max-height: 80vh"
      content-class="!overflow-y-auto"
      :mask-closable="false"
    >
      <NForm
        ref="editFormRef"
        :model="editForm"
        :rules="editRules"
        label-placement="left"
        label-width="80"
      >
        <NFormItem label="密碼" path="password">
          <NInput
            v-model:value="editForm.password"
            type="password"
            show-password-on="click"
            placeholder="不修改請留空"
          />
        </NFormItem>
        <NFormItem label="機關" path="organizationId">
          <NSelect
            v-model:value="editForm.organizationId"
            :options="orgOptions"
            placeholder="搜尋機關..."
            filterable
            remote
            :filter="remoteFilter"
            :loading="orgSearchLoading"
            @search="handleOrgSearch"
          />
        </NFormItem>
        <NFormItem label="綁定人員" path="personnelId">
          <NSelect
            v-model:value="editForm.personnelId"
            :options="bindablePersonnelOptions"
            :placeholder="editForm.organizationId ? '選擇綁定人員（選填）' : '請先選擇機關'"
            :disabled="!editForm.organizationId"
            :loading="bindablePersonnelLoading"
            :render-option="renderPersonnelOption"
            filterable
            clearable
          />
        </NFormItem>
        <NFormItem label="角色" path="roleCodes">
          <NCheckboxGroup v-model:value="editForm.roleCodes">
            <NSpace>
              <NCheckbox
                v-for="role in roleOptions"
                :key="role.value"
                :value="role.value"
                :label="role.label"
              />
            </NSpace>
          </NCheckboxGroup>
        </NFormItem>
        <NFormItem label="狀態">
          <NSelect
            v-model:value="editForm.status"
            :options="[
              { label: '啟用', value: 'ACTIVE' },
              { label: '停用', value: 'INACTIVE' },
            ]"
          />
        </NFormItem>
      </NForm>
      <template #action>
        <NSpace justify="end">
          <NButton @click="showEditModal = false">取消</NButton>
          <NButton type="primary" :loading="store.isLoading" @click="handleEdit">儲存</NButton>
        </NSpace>
      </template>
    </NModal>

    <!-- 權限申請 Modal -->
    <NModal
      v-model:show="showPermissionModal"
      title="申請角色變更"
      preset="card"
      style="width: 520px"
      :mask-closable="false"
    >
      <NForm label-placement="left" label-width="100">
        <NFormItem label="目標使用者">
          <span class="font-semibold">{{ permissionTarget?.personnelName || permissionTarget?.username }}</span>
        </NFormItem>
        <NFormItem label="現有角色">
          <NSpace size="small">
            <NTag
              v-for="role in permissionTarget?.roles"
              :key="role"
              size="small"
              :type="ROLE_LABEL_MAP[role as BackendRole]?.type || 'default'"
              :bordered="false"
            >
              {{ ROLE_LABEL_MAP[role as BackendRole]?.label || role }}
            </NTag>
            <span v-if="!permissionTarget?.roles?.length" class="text-gray-400">無</span>
          </NSpace>
        </NFormItem>
        <NFormItem label="要授予的角色">
          <template v-if="grantableRoleOptions.length === 0">
            <span class="text-gray-400">無可授予的角色（已擁有所有可管理角色）</span>
          </template>
          <NCheckboxGroup v-else v-model:value="rolesToGrant">
            <NSpace>
              <NCheckbox
                v-for="opt in grantableRoleOptions"
                :key="opt.value"
                :value="opt.value"
                :label="opt.label"
              />
            </NSpace>
          </NCheckboxGroup>
        </NFormItem>
        <NFormItem label="要移除的角色">
          <template v-if="removableRoleOptions.length === 0">
            <span class="text-gray-400">無可移除的角色</span>
          </template>
          <NCheckboxGroup v-else v-model:value="rolesToRemove">
            <NSpace>
              <NCheckbox
                v-for="opt in removableRoleOptions"
                :key="opt.value"
                :value="opt.value"
                :label="opt.label"
              />
            </NSpace>
          </NCheckboxGroup>
        </NFormItem>
      </NForm>
      <template #action>
        <NSpace justify="end">
          <NButton @click="showPermissionModal = false">取消</NButton>
          <NButton type="primary" :loading="isSubmittingPermission" @click="handlePermissionSubmit">送出申請</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>
