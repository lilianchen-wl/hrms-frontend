## 1. 型別與 Mock

- [x] 1.1 在 `src/mock/dashboard.ts` 新增 `IctStaffCountByOrganization`、`TrainingCompletionByOrganization`、`ExpiredCertificateDetail`、`PendingItemsCount` 四個介面
- [x] 1.2 新增對應 mock 常數(3 個機關的 IT 人員細分、5 個機關的訓練完成率、5 張逾期證照、一個 `pendingItemsCount`)
- [x] 1.3 匯出 getter:`getIctStaffByOrganization`、`getTrainingCompletionByOrganization(params)`、`getExpiredCertificates`、`getPendingItemsCount`

## 2. API 層

- [x] 2.1 在 `src/api/dashboard.ts` 新增 `getIctStaffByOrganization()`,遵循 `USE_MOCK` 切換 + unwrap `ApiResponse<T>.data`
- [x] 2.2 新增 `getTrainingCompletionByOrganization(params?: { year?: number; sort?: 'ASC' | 'DESC'; limit?: number })`,帶 query string
- [x] 2.3 新增 `getExpiredCertificates()`
- [x] 2.4 新增 `getPendingItemsCount(): Promise<PendingItemsCount>`

## 3. Store 與 Composable

- [x] 3.1 在 `src/stores/user.ts` 新增 `backendRole: ComputedRef<BackendRole>`,優先序 `DB_MANAGER > HR_MANAGER > ORG_MANAGER > HR_VIEWER > GENERAL_USER`,並加上 JSDoc 說明與後端對應
- [x] 3.2 沿用既有 `BackendRole` 型別(`src/types/user.ts` 已有)
- [x] 3.3 在 `src/composables/useAuth.ts` 對外暴露 `backendRole`

## 4. 可重用元件

- [x] 4.1 建立 `src/components/dashboard/IctStaffByOrgTable.vue`:接收 `rows: IctStaffCountByOrganization[]`,以 `NDataTable` 呈現 5 欄位
- [x] 4.2 建立 `src/components/dashboard/TrainingCompletionBarChart.vue`:自行呼叫 API,props `{ year?, sort?, limit? }`,以 `vue-chartjs` `Bar`(horizontal)呈現橫條圖;依完成率給紅/黃/綠色
- [x] 4.3 建立 `src/components/dashboard/ExpiredCertificatesTable.vue`:接收 `rows: ExpiredCertificateDetail[]`,以 `NDataTable` 呈現 5 欄位(含 `daysOverdue` 以 tag 顯示「X 天」)
- [x] 4.4 建立 `src/components/dashboard/RoleBasedDashboard.vue`:內部讀 `backendRole`、依 `PANEL_VISIBILITY` 決定面板呈現與 API 呼叫,GENERAL_USER 顯示 `NAlert` 提示

## 5. Dashboard.vue 重構

- [x] 5.1 `Dashboard.vue` 簡化為只呼叫 `<RoleBasedDashboard />`(取代原 257 行)
- [x] 5.2 API 呼叫依 `PANEL_VISIBILITY` 動態組裝(`HR_VIEWER` 不發 `/training-trends`/`/pending-items`/`/pending-items-count`;`DB_MANAGER` 不發 `/expired-certificates`)
- [x] 5.3 整合新小元件於 `RoleBasedDashboard.vue`
- [x] 5.4 `GENERAL_USER` 顯示 `NAlert` 提示
- [x] 5.5 部門分布卡片標題依角色切換:`ORG_MANAGER` → 「職稱分布」;其他 → 「機關分布」

## 6. 驗證

- [x] 6.1 符號連結 `node_modules` 至主 repo(worktree 復用依賴)
- [x] 6.2 `npm run build`:`vue-tsc` 型別檢查通過、`vite build` 產生 dist
- [ ] 6.3 `VITE_USE_MOCK=true npm run dev`:以瀏覽器切換 4 種角色(可手動改 `localStorage` 的 user 物件)確認版面差異
- [ ] 6.4 確認 `HR_VIEWER` 角色下不會送出 `/training-trends`、`/pending-items`、`/pending-items-count` 請求(DevTools Network tab 驗證)
- [ ] 6.5 確認 `DB_MANAGER` 角色下不會送出 `/expired-certificates` 請求

## 7. 收尾

- [ ] 7.1 本地 commit(遵循 `fix(file1, ...): '說明'` 格式)
- [ ] 7.2 Archive change:`openspec archive add-role-based-dashboard`(由您執行)
