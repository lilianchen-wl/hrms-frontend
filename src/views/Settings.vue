<script setup lang="ts">
  import { ref } from 'vue'
  import {
    NCard,
    NTabs,
    NTabPane,
    NForm,
    NFormItem,
    NInput,
    NSelect,
    NSwitch,
    NInputNumber,
    NButton,
    NDescriptions,
    NDescriptionsItem,
    useMessage,
  } from 'naive-ui'
  import type { SelectOption } from 'naive-ui'

  const message = useMessage()
  const activeTab = ref('general')
  const isSaving = ref(false)

  // General Settings
  const generalSettings = ref({
    systemName: '資通人力管理系統',
    systemDescription: 'ICT Human Resource Management System',
    defaultLanguage: 'zh-TW',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: 'HH:mm:ss',
  })

  // Notification Settings
  const notificationSettings = ref({
    enableEmail: true,
    enablePush: false,
    certificateExpiryDays: 30,
    trainingReminderDays: 7,
  })

  // Security Settings
  const securitySettings = ref({
    sessionTimeout: 30,
    passwordMinLength: 8,
    passwordRequireSpecial: true,
    maxLoginAttempts: 5,
  })

  const languageOptions: SelectOption[] = [
    { label: '繁體中文', value: 'zh-TW' },
    { label: '簡體中文', value: 'zh-CN' },
    { label: 'English', value: 'en' },
  ]

  const dateFormatOptions: SelectOption[] = [
    { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
    { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY' },
    { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY' },
    { label: 'YYYY年MM月DD日', value: 'YYYY年MM月DD日' },
  ]

  async function handleSaveGeneral() {
    isSaving.value = true
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))
      message.success('一般設定已儲存')
    } finally {
      isSaving.value = false
    }
  }

  async function handleSaveNotification() {
    isSaving.value = true
    try {
      await new Promise((resolve) => setTimeout(resolve, 500))
      message.success('通知設定已儲存')
    } finally {
      isSaving.value = false
    }
  }

  async function handleSaveSecurity() {
    isSaving.value = true
    try {
      await new Promise((resolve) => setTimeout(resolve, 500))
      message.success('安全設定已儲存')
    } finally {
      isSaving.value = false
    }
  }
</script>

<template>
  <div class="settings-page">
    <NCard>
      <NTabs v-model:value="activeTab" type="line">
        <!-- General Settings -->
        <NTabPane name="general" tab="一般設定">
          <NForm
            :model="generalSettings"
            label-placement="left"
            label-width="120"
            class="max-w-xl"
          >
            <NFormItem label="系統名稱">
              <NInput v-model:value="generalSettings.systemName" />
            </NFormItem>

            <NFormItem label="系統描述">
              <NInput
                v-model:value="generalSettings.systemDescription"
                type="textarea"
                :rows="2"
              />
            </NFormItem>

            <NFormItem label="預設語言">
              <NSelect
                v-model:value="generalSettings.defaultLanguage"
                :options="languageOptions"
              />
            </NFormItem>

            <NFormItem label="日期格式">
              <NSelect
                v-model:value="generalSettings.dateFormat"
                :options="dateFormatOptions"
              />
            </NFormItem>

            <NFormItem label="">
              <NButton type="primary" :loading="isSaving" @click="handleSaveGeneral">
                儲存設定
              </NButton>
            </NFormItem>
          </NForm>
        </NTabPane>

        <!-- Notification Settings -->
        <NTabPane name="notification" tab="通知設定">
          <NForm
            :model="notificationSettings"
            label-placement="left"
            label-width="150"
            class="max-w-xl"
          >
            <NFormItem label="啟用電子郵件通知">
              <NSwitch v-model:value="notificationSettings.enableEmail" />
            </NFormItem>

            <NFormItem label="啟用推播通知">
              <NSwitch v-model:value="notificationSettings.enablePush" />
            </NFormItem>

            <NFormItem label="證照到期提醒天數">
              <NInputNumber
                v-model:value="notificationSettings.certificateExpiryDays"
                :min="1"
                :max="365"
                style="width: 200px"
              >
                <template #suffix>天</template>
              </NInputNumber>
            </NFormItem>

            <NFormItem label="訓練提醒天數">
              <NInputNumber
                v-model:value="notificationSettings.trainingReminderDays"
                :min="1"
                :max="30"
                style="width: 200px"
              >
                <template #suffix>天</template>
              </NInputNumber>
            </NFormItem>

            <NFormItem label="">
              <NButton type="primary" :loading="isSaving" @click="handleSaveNotification">
                儲存設定
              </NButton>
            </NFormItem>
          </NForm>
        </NTabPane>

        <!-- Security Settings -->
        <NTabPane name="security" tab="安全設定">
          <NForm
            :model="securitySettings"
            label-placement="left"
            label-width="150"
            class="max-w-xl"
          >
            <NFormItem label="Session 逾時時間">
              <NInputNumber
                v-model:value="securitySettings.sessionTimeout"
                :min="5"
                :max="120"
                style="width: 200px"
              >
                <template #suffix>分鐘</template>
              </NInputNumber>
            </NFormItem>

            <NFormItem label="密碼最小長度">
              <NInputNumber
                v-model:value="securitySettings.passwordMinLength"
                :min="6"
                :max="32"
                style="width: 200px"
              >
                <template #suffix>字元</template>
              </NInputNumber>
            </NFormItem>

            <NFormItem label="密碼需包含特殊字元">
              <NSwitch v-model:value="securitySettings.passwordRequireSpecial" />
            </NFormItem>

            <NFormItem label="最大登入嘗試次數">
              <NInputNumber
                v-model:value="securitySettings.maxLoginAttempts"
                :min="3"
                :max="10"
                style="width: 200px"
              >
                <template #suffix>次</template>
              </NInputNumber>
            </NFormItem>

            <NFormItem label="">
              <NButton type="primary" :loading="isSaving" @click="handleSaveSecurity">
                儲存設定
              </NButton>
            </NFormItem>
          </NForm>
        </NTabPane>

        <!-- System Info -->
        <NTabPane name="info" tab="系統資訊">
          <NDescriptions
            label-placement="left"
            :column="1"
            bordered
            class="max-w-xl"
          >
            <NDescriptionsItem label="系統版本">v1.0.0</NDescriptionsItem>
            <NDescriptionsItem label="前端框架">Vue 3.x + TypeScript</NDescriptionsItem>
            <NDescriptionsItem label="UI 元件庫">Naive UI</NDescriptionsItem>
            <NDescriptionsItem label="狀態管理">Pinia</NDescriptionsItem>
            <NDescriptionsItem label="建置日期">2024-12-01</NDescriptionsItem>
            <NDescriptionsItem label="開發單位">臺北市政府資訊局</NDescriptionsItem>
          </NDescriptions>
        </NTabPane>
      </NTabs>
    </NCard>
  </div>
</template>
