## Context

本系統前端為 Vue 3 + Pinia + Vue Router + axios。現有 `Login.vue` 用 `userStore.login()` 走帳密登入；`router.beforeEach` 已處理 `requiresAuth` 與 role-based access。Token 存 `localStorage`。

來源（`temporary-baby-admin-frontend`）使用 `useApiFetch`（ofetch）+ sessionStorage + Pinia accountStore。本次依本專案既有風格調整：使用 `apiClient`（axios）、保留 localStorage、新增進 `useUserStore`。

## Goals / Non-Goals

**Goals:**
- 不破壞既有帳密登入
- 兩種入口（Login 按鈕 / `?jwt=` 攔截）共用同一個 `/sso` 處理頁
- TaipeiON URL 用 env 設定，留空時按鈕 disabled
- 失敗一律導回 `/login` 並顯示訊息（包含未綁定）
- Phase 2「綁定 UI」的接點先預留 TODO，不寫半成品

**Non-Goals:**
- 不重寫 token 存放（維持 localStorage）
- 不替 `useUserStore` 重構（只新增 action）
- 不在 SsoCallback 寫綁定表單
- 不打 mock：SsoCallback 永遠走真實後端 endpoint（mock 模式則沿用 `USE_MOCK` 邏輯）

## Decisions

### D1: `?jwt=` 攔截放在 router beforeEach 最前段

```ts
router.beforeEach((to, _from, next) => {
  // ★ 最先檢查：?jwt= 攔截到 SsoCallback
  if (to.query.jwt && to.name !== 'SsoCallback') {
    next({ name: 'SsoCallback', query: { jwt: to.query.jwt } })
    return
  }
  // ... 既有 requiresAuth / role 檢查
})
```

放最前段確保：未來移除 Login 頁時，TaipeiON 直接 redirect 到任何路徑（含 `/`）都能被攔下。

### D2: `/sso` 路由 `requiresAuth = false`

SsoCallback 必定在「尚未登入」狀態進入，故 `meta.requiresAuth = false`。否則 beforeEach 會把它 redirect 到 `/login`，造成回圈。

### D3: 失敗一律 redirect 回 `/login?sso_error=`

不在 SsoCallback 顯示錯誤畫面，因為：
- 統一錯誤呈現位置
- 簡化 SsoCallback 元件（loading only）
- Login 頁本來就有錯誤訊息區，重用即可

`Login.vue` 在 `onMounted` 讀 `route.query.sso_error`，顯示為紅色警示框 1 次後清除 query。

### D4: TaipeiON SSO URL 用 env，留空時按鈕 disabled

```ts
const ssoUrl = import.meta.env.VITE_TAIPEION_SSO_URL ?? ''
const isSsoConfigured = computed(() => ssoUrl.trim().length > 0)
```

按鈕：
```vue
<Button :disabled="!isSsoConfigured" @click="handleSsoClick">
  使用 TaipeiON 登入
</Button>
<span v-if="!isSsoConfigured" class="hint">尚未設定 TaipeiON 入口</span>
```

理由：避免 ops 還沒填 URL 時前端崩潰；button disabled 可清楚傳達狀態。

### D5: 待綁定流程的 placeholder

不做 `state: 'loading' | 'bind'` 狀態切換、不做綁定表單。SsoCallback 結構：

```ts
onMounted(async () => {
  const jwt = route.query.jwt as string
  if (!jwt) {
    return router.replace({ name: 'Login', query: { sso_error: '缺少 JWT 參數' } })
  }
  try {
    await userStore.loginWithTaipeionSso(jwt)
    router.replace('/')
  } catch (err: any) {
    // TODO Phase 2: 若 err 為 USER_NOT_BOUND，切換到綁定表單
    //               目前統一導回 Login 顯示錯誤
    const msg = parseErrorMessage(err)
    router.replace({ name: 'Login', query: { sso_error: msg } })
  }
})
```

檔案頂部標：
```ts
// TODO Phase 2: 補上「未綁定 → 帳密綁定」表單與 bindTaipeionAndLogin action
```

### D6: 不打 mock

`USE_MOCK=true` 時，SsoCallback 仍呼叫真後端（因為 mock 模式只是 dev 便利，SSO 本來就需要 TSMPC + 後端）。若 dev 環境 `USE_MOCK=true` 又沒有後端，按鈕本來就 disabled（URL 為空）→ 自然不會觸發。

## Risks / Trade-offs

| 風險 | 對策 |
|------|------|
| `?jwt=` 攔截過度敏感誤殺其他 query | 限定條件 `to.query.jwt && to.name !== 'SsoCallback'`；其他路由若需要 `jwt` query 需取別名 |
| Login 顯示 sso_error 後重整仍存在 | `onMounted` 讀完後 `router.replace({ query: {} })` 清除 |
| ops 忘記填 URL | 按鈕 disabled + 「尚未設定」提示，使用者不會點到死 URL |
| 後端未綁定錯誤訊息不友善 | 在前端 `parseErrorMessage` 攔 USER_NOT_BOUND code 改文案：「您的帳號尚未綁定 TaipeiON，請聯繫管理員」 |

## Phase 2 Preview（不在本次實作）

未來補綁定 UI 時：
1. SsoCallback 加入 `state: 'loading' | 'bind' | 'error'` 狀態機
2. 後端 USER_NOT_BOUND 改回「待綁定」response（accessToken=null, username=loginId）
3. 新增 `userStore.bindTaipeionAndLogin(username, password, taipeionLoginId, originalJwt)`
4. SsoCallback 渲染綁定表單（vee-validate 或現有 form 元件）
