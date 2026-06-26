## 1. 環境變數 / Config

- [ ] 1.1 `.env.example`、`.env.development`、`.env.production` 新增 `VITE_TAIPEION_SSO_URL=`（留空）
- [ ] 1.2 新增 `src/config/sso.ts` 匯出 `TAIPEION_SSO_URL` 常數（讀 env），或直接放 `src/api/config.ts`

## 2. Type / API Layer

- [ ] 2.1 `src/api/auth.ts` 新增：
  ```ts
  async loginWithTaipeionSso(jwt: string): Promise<LoginResponse> {
    const response = await apiClient.post<ApiResponse<LoginResponse>>(
      '/auth/sso/taipeion',
      { jwt },
    )
    return response.data.data
  }
  ```
  - 與既有 `login` 同 response 處理風格
  - `USE_MOCK` 模式：直接 throw `'Mock 不支援 TaipeiON SSO'` 或拋假帳號（依現有 mock 風格決定）

## 3. Pinia Store

- [ ] 3.1 `src/stores/user.ts` 新增 action `loginWithTaipeionSso(jwt: string)`：
  - 呼叫 `authApi.loginWithTaipeionSso(jwt)`
  - 寫入 `token`、`refreshToken`、`user` ref + 三個 localStorage key
  - 回傳 response（與 `login()` 一致）
- [ ] 3.2 `useUserStore` return 物件加入 `loginWithTaipeionSso`

## 4. SsoCallback 元件

- [ ] 4.1 新增 `src/views/SsoCallback.vue`
  - 檔案頂部標 `// TODO Phase 2: 補上「未綁定 → 帳密綁定」表單`
  - `onMounted`：取 `route.query.jwt` → 缺少則 redirect login
  - 呼叫 `userStore.loginWithTaipeionSso(jwt)` → 成功 `router.replace('/')`
  - catch → `router.replace({ name: 'Login', query: { sso_error: msg } })`
  - UI：loading spinner + 文案
- [ ] 4.2 新增 helper `parseErrorMessage(err)`：對 axios error 抽出 `response.data.message`，特殊處理 `USER_NOT_BOUND` 改文案

## 5. Router

- [ ] 5.1 `src/router/index.ts` `routes` 新增：
  ```ts
  {
    path: '/sso',
    name: 'SsoCallback',
    component: () => import('@/views/SsoCallback.vue'),
    meta: { requiresAuth: false, title: 'SSO 登入中' },
  },
  ```
- [ ] 5.2 `beforeEach` 最前段插入 `?jwt=` 攔截：
  ```ts
  if (to.query.jwt && to.name !== 'SsoCallback') {
    next({ name: 'SsoCallback', query: { jwt: to.query.jwt as string } })
    return
  }
  ```

## 6. Login 頁

- [ ] 6.1 `src/views/Login.vue` 新增「使用 TaipeiON 登入」按鈕：
  - 從 config 讀 SSO URL
  - URL 空 → 按鈕 disabled + 「尚未設定 TaipeiON 入口」 hint
  - URL 有值 → 點擊 `window.location.href = TAIPEION_SSO_URL`
- [ ] 6.2 顯示 `route.query.sso_error` 訊息（紅色警示），讀取後呼叫 `router.replace({ query: {} })` 清除

## 7. 驗證

- [ ] 7.1 `npm run lint` 無錯誤
- [ ] 7.2 `npm run build` 成功
- [ ] 7.3 手動測試：
  - 7.3.1 Login 頁顯示「使用 TaipeiON 登入」按鈕；URL 留空時 disabled
  - 7.3.2 直接訪問 `/?jwt=fakeJwt` → 自動轉到 `/sso?jwt=fakeJwt`
  - 7.3.3 `/sso?jwt=` 沒帶 jwt → 導回 Login 顯示錯誤
  - 7.3.4 `/sso?jwt=invalid` → 後端 4xx → 導回 Login 顯示「SSO 登入失敗」
  - 7.3.5 後端設 fake mode + fakeUsername=有效 user → `/sso?jwt=anything` → 成功登入到 Dashboard
- [ ] 7.4 `openspec validate integrate-taipeion-sso --strict` 通過

## 8. Phase 2 預留檢核

- [ ] 8.1 確認 `SsoCallback.vue` 頂部有 `// TODO Phase 2:` 註解
- [ ] 8.2 確認**未**新增 `bindTaipeionAndLogin` action / 綁定表單 / `state: 'bind'` 狀態切換
- [ ] 8.3 確認 SsoCallback 失敗路徑統一導 Login（不是顯示綁定 UI）
