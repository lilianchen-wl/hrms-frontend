<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { NCard, NForm, NFormItem, NInput, NButton, NAlert, useMessage, NTooltip } from 'naive-ui'
  import { LockClosedOutline, PersonOutline } from '@vicons/ionicons5'
  import { useAuth } from '@/composables/useAuth'
  import { TAIPEION_SSO_URL, isTaipeionSsoConfigured } from '@/config/sso'
  import type { FormInst, FormRules } from 'naive-ui'

  const route = useRoute()
  const router = useRouter()
  const { login, isLoading } = useAuth()
  const message = useMessage()
  const formRef = ref<FormInst | null>(null)

  const formData = reactive({
    username: '',
    password: '',
  })

  const rules: FormRules = {
    username: [{ required: true, message: '請輸入帳號', trigger: ['blur', 'input'] }],
    password: [{ required: true, message: '請輸入密碼', trigger: ['blur', 'input'] }],
  }

  const ssoError = ref<string>('')

  onMounted(() => {
    // 從 SsoCallback redirect 回來的錯誤訊息
    const err = route.query.sso_error
    if (typeof err === 'string' && err.length > 0) {
      ssoError.value = err
      // 清除 query 避免重整時再次顯示
      router.replace({ name: 'Login', query: {} })
    }
  })

  async function handleSubmit() {
    try {
      await formRef.value?.validate()
      await login({
        username: formData.username,
        password: formData.password,
      })
      message.success('登入成功')
    } catch (error: any) {
      if (error?.message) {
        message.error(error.response?.data?.message || error.message)
      }
    }
  }

  function handleEnter(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      handleSubmit()
    }
  }

  function handleSsoClick() {
    if (!isTaipeionSsoConfigured()) {
      return
    }
    window.location.href = TAIPEION_SSO_URL
  }
</script>

<template>
  <div
    class="login-page min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-100"
  >
    <NCard class="w-full max-w-md shadow-xl" :bordered="false">
      <template #header>
        <div class="text-center">
          <h1 class="text-2xl font-bold text-primary mb-2">資通人力管理系統</h1>
          <p class="text-gray-500 text-sm">ICT Human Resource Management System</p>
        </div>
      </template>

      <NAlert
        v-if="ssoError"
        type="error"
        class="mb-4"
        :show-icon="true"
        closable
        @close="ssoError = ''"
      >
        {{ ssoError }}
      </NAlert>

      <NForm
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-placement="left"
        label-width="0"
        size="large"
      >
        <NFormItem path="username">
          <NInput v-model:value="formData.username" placeholder="請輸入帳號" @keyup="handleEnter">
            <template #prefix>
              <n-icon :component="PersonOutline" class="text-gray-400" />
            </template>
          </NInput>
        </NFormItem>

        <NFormItem path="password">
          <NInput
            v-model:value="formData.password"
            type="password"
            placeholder="請輸入密碼"
            show-password-on="click"
            @keyup="handleEnter"
          >
            <template #prefix>
              <n-icon :component="LockClosedOutline" class="text-gray-400" />
            </template>
          </NInput>
        </NFormItem>

        <NButton type="primary" block size="large" :loading="isLoading" @click="handleSubmit">
          登入
        </NButton>

        <div class="my-4 flex items-center">
          <div class="flex-1 border-t border-gray-200"></div>
          <span class="px-3 text-xs text-gray-400">或</span>
          <div class="flex-1 border-t border-gray-200"></div>
        </div>

        <NTooltip :disabled="isTaipeionSsoConfigured()" placement="top">
          <template #trigger>
            <div>
              <NButton
                block
                size="large"
                :disabled="!isTaipeionSsoConfigured()"
                @click="handleSsoClick"
              >
                使用 TaipeiON 登入
              </NButton>
            </div>
          </template>
          尚未設定 TaipeiON 入口
        </NTooltip>
      </NForm>

      <template #footer>
        <div class="text-center text-gray-400 text-xs">
          <p>臺北市政府資訊局 &copy; 2026</p>
        </div>
      </template>
    </NCard>
  </div>
</template>

<style scoped>
  .text-primary {
    color: #18a0a0;
  }

  .login-page :deep(.n-card-header) {
    padding-bottom: 0;
  }

  .login-page :deep(.n-card__content) {
    padding-top: 24px;
  }

  .login-page :deep(.n-card__footer) {
    padding-top: 16px;
    border-top: 1px solid #eee;
  }
</style>
