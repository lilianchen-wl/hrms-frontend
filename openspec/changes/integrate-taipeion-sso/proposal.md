## Why

後端 change `integrate-taipeion-sso` 將新增 `POST /api/auth/sso/taipeion`，讓使用者透過台北市政府 TaipeiON SSO 完成驗證即可登入本系統。前端需提供：
1. **Login 頁的「TaipeiON 登入」按鈕**（點擊導向 TaipeiON SSO URL，由設定檔提供）
2. **`?jwt=` 入口攔截**：未來可能取消 Login 頁，TaipeiON 直接 redirect 帶 JWT 進入任一路徑
3. **`/sso` 回調頁**：接收 JWT、呼叫後端登入、寫入 token、轉到 Dashboard

本次範圍**僅實作「已綁定使用者直接登入」**，「待綁定 → 帳密綁定」流程預留 placeholder（catch 到後端 USER_NOT_BOUND 錯誤時統一導回 Login 頁顯示錯誤），完整綁定 UI 後續另開 change。

## What Changes

### 1. 設定 / 環境變數
- `.env.example`、`.env.development`、`.env.production` 新增 `VITE_TAIPEION_SSO_URL`（**留空待填**）
- 對應於 `src/api/config.ts` 或新建 `src/config/sso.ts` 暴露為常數

### 2. API Layer
- `src/api/auth.ts` 新增 `loginWithTaipeionSso(jwt: string): Promise<LoginResponse>`
  - 呼叫 `POST /auth/sso/taipeion`，body `{ jwt }`
  - 沿用既有 `LoginResponse` 型別

### 3. Pinia Store
- `src/stores/user.ts` 新增 action `loginWithTaipeionSso(jwt: string)`：
  - 呼叫 `authApi.loginWithTaipeionSso(jwt)`
  - 成功後與既有 `login()` 走相同流程（寫 localStorage、`user.value` 更新）
- **不**新增 `bindTaipeionAndLogin`（Phase 2）

### 4. 路由 / 入口
- `src/router/index.ts`：
  - 新增 `/sso` 路由，對應新元件 `views/SsoCallback.vue`，`meta.requiresAuth = false`
  - `beforeEach` 新增最前段攔截：若 `to.query.jwt` 存在且 `to.name !== 'SsoCallback'`，則 `next({ name: 'SsoCallback', query: { jwt } })`

### 5. 新元件
- `src/views/SsoCallback.vue`：
  - `onMounted` 取 `route.query.jwt`
  - 呼叫 `userStore.loginWithTaipeionSso(jwt)` → 成功 → `router.replace('/')`
  - 失敗（含 USER_NOT_BOUND）→ 一律導回 `/login?sso_error=<msg>`
  - **不**做綁定表單（Phase 2 待補；於檔案頂部 TODO 註記）
  - UI 顯示 loading spinner + 「SSO 登入驗證中...」

### 6. Login 頁按鈕
- `src/views/Login.vue` 新增「使用 TaipeiON 登入」按鈕：
  - 從 env / config 讀 `VITE_TAIPEION_SSO_URL`
  - 若值為空字串 → 按鈕 disabled + tooltip「尚未設定 TaipeiON 入口」
  - 若值有值 → 點擊 `window.location.href = url`
- 顯示 query `sso_error` 訊息（從 SsoCallback 失敗時 redirect 回來）

### 7. 文案
- 「使用 TaipeiON 登入」按鈕、SsoCallback loading 文案、錯誤訊息（含「您的帳號尚未綁定 TaipeiON，請聯繫管理員」for USER_NOT_BOUND）

## Capabilities

### New Capabilities
- `taipeion-sso-ui`：透過 TaipeiON SSO 入口登入本系統的前端流程（已綁定者直接登入）

## Impact

### 新增檔案
- `src/views/SsoCallback.vue`
- `src/config/sso.ts`（或直接寫於 `api/config.ts`）

### 修改檔案
- `src/api/auth.ts`：新增 `loginWithTaipeionSso`
- `src/stores/user.ts`：新增 action
- `src/router/index.ts`：`/sso` 路由 + `beforeEach` `?jwt=` 攔截
- `src/views/Login.vue`：TaipeiON 按鈕 + `sso_error` 訊息
- `.env.*`：新增 `VITE_TAIPEION_SSO_URL`
- `src/types/user.ts`：若需要新增 SSO 相關型別

### 不變更
- 既有帳密登入流程
- `useUserStore` 的 token 存放策略（保持 localStorage）
- Token refresh 機制
- 路由守衛既有邏輯（只擴充 `?jwt=` 攔截）

## Out of Scope（Phase 2）

- 「待綁定」綁定表單（接在 SsoCallback 中切換 `state = 'bind'` 狀態）
- `bindTaipeionAndLogin` action 與 `POST /auth/sso/taipeion/bind` 串接
- 帳號管理頁面顯示 / 解除 TaipeiON 綁定

## Reference

- 來源實作：`taipei-on-export/frontend/`（移植自 `temporary-baby-admin-frontend`）
- 對應後端 change：`tpe-doit-ict-hrms-backend/openspec/changes/integrate-taipeion-sso/`
- 使用者於 2026-04-28 確認：
  - Q5: 兩入口都做（Login 按鈕 + `?jwt=` 攔截）
  - 尚未取得 TaipeiON SSO redirect URL → 用 env 留空待填
  - 「待綁定」流程不做但留位子（TODO 註解）
