<!--
  TaipeiON SSO 回調頁。

  入口：
  1. Login 頁「TaipeiON 登入」按鈕 → 外部 SSO → redirect 帶 ?jwt= 回我方網址
  2. router.beforeEach 攔截任何路徑的 ?jwt= 後轉到 /sso?jwt=

  流程：
  - onMounted 取 query.jwt
  - 呼叫 userStore.loginWithTaipeionSso(jwt)
  - 成功 → router.replace('/')
  - 失敗（含未綁定）→ router.replace('/login?sso_error=...')

  TODO Phase 2: 補上「未綁定 → 帳密綁定」表單與 bindTaipeionAndLogin action。
                目前未綁定的後端錯誤（USER_NOT_BOUND, HTTP 401）統一導回 Login。
-->
<script setup lang="ts">
  import { onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { NSpin } from 'naive-ui'
  import { useUserStore } from '@/stores/user'
  import type { AxiosError } from 'axios'
  import type { ApiResponse } from '@/types/api'

  const route = useRoute()
  const router = useRouter()
  const userStore = useUserStore()

  const message = ref('SSO 登入驗證中...')

  onMounted(async () => {
    const jwt = route.query.jwt as string | undefined

    if (!jwt) {
      router.replace({ name: 'Login', query: { sso_error: '缺少 JWT 參數' } })
      return
    }

    try {
      await userStore.loginWithTaipeionSso(jwt)
      router.replace('/')
    } catch (err) {
      const errorMsg = parseSsoErrorMessage(err)
      router.replace({ name: 'Login', query: { sso_error: errorMsg } })
    }
  })

  /**
   * 從錯誤物件抽出可讀訊息。
   * 特殊處理 USER_NOT_BOUND 錯誤碼，提供更友善的文案。
   */
  function parseSsoErrorMessage(err: unknown): string {
    const axiosErr = err as AxiosError<ApiResponse<unknown>>
    const data = axiosErr?.response?.data as
      | { code?: string; message?: string }
      | undefined

    if (data?.code === 'E1112') {
      // USER_NOT_BOUND
      return '您的帳號尚未綁定 TaipeiON，請聯繫管理員'
    }

    return data?.message || (err as Error)?.message || 'SSO 登入失敗'
  }
</script>

<template>
  <div
    class="sso-page min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-100"
  >
    <div class="text-center">
      <NSpin size="large" />
      <p class="mt-4 text-gray-600">{{ message }}</p>
    </div>
  </div>
</template>
