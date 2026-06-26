## Why

後端已於 backend change `add-role-based-dashboard` 上線 4 個新儀表板 API 與角色化資料收斂。目前前端 `src/views/Dashboard.vue` 僅對應後端原 4 個端點,且 **未依角色切版**:4 種角色(`HR_MANAGER` / `ORG_MANAGER` / `HR_VIEWER` / `DB_MANAGER`)在規格中應看到不同的資料面板組合,而現在所有登入者看到的都是同一張版面。此外,前端目前的角色抽象 `userRole` 將後端 5 種角色收斂成 `'ADMIN' | 'MANAGER' | 'USER'` 三級,**遺失了區分儀表板版面所需的細緻度**(例如無法區分 `HR_MANAGER` vs `HR_VIEWER`,或 `DB_MANAGER` vs `ORG_MANAGER`)。

## What Changes

- 擴充 `useUserStore` 與 `useAuth`:新增 `backendRole` computed(回傳 `HR_MANAGER` / `ORG_MANAGER` / `HR_VIEWER` / `DB_MANAGER` / `GENERAL_USER`)以支援儀表板版面切換;保留既有 `userRole`(ADMIN/MANAGER/USER)給路由守衛。
- 新增 4 個 API wrapper 於 `src/api/dashboard.ts`:`getIctStaffByOrganization`、`getTrainingCompletionByOrganization(year?, sort?, limit?)`、`getExpiredCertificates`、`getPendingItemsCount`。
- 新增對應 TypeScript 型別於 `src/mock/dashboard.ts` 匯出 + mock 資料。
- 重構 `Dashboard.vue` 為「依角色呈現」:引入 `<RoleBasedDashboard>` 容器元件與每種角色的面板拼裝邏輯(`HR_MANAGER` / `ORG_MANAGER` 共用 7 項資料;`HR_VIEWER` 顯示 4 項;`DB_MANAGER` 顯示 6 項)。
- 新增 3 個可重用小元件:`IctStaffByOrgTable.vue`(機關 IT 人員人數表,分三類別)、`TrainingCompletionBarChart.vue`(分機關訓練完成率橫條圖,預設 bottom 10)、`ExpiredCertificatesTable.vue`(證照逾期明細表,顯示 `daysOverdue`)。
- 更新 `mockDashboard` 支援新端點並沿用 `USE_MOCK` 切換。
- **BREAKING(只影響未上線的 behaviour)**:`/department-distribution` 的顯示字樣,對 `ORG_MANAGER` 改稱「職稱分布」(後端對 ORG_MANAGER 已改以 `position` 分組)。

## Capabilities

### New Capabilities
- `role-based-dashboard-ui`: 前端依登入者後端角色(`HR_MANAGER` / `ORG_MANAGER` / `HR_VIEWER` / `DB_MANAGER`)呈現對應的儀表板面板組合,包含 IT 人員細分、分機關訓練完成率、證照逾期明細、待審核計數與明細等資料點的顯示與互動。

### Modified Capabilities
<!-- 本倉既有 `openspec/specs/` 尚未有 dashboard 相關 spec,因此僅新增,無既有 spec 變更。 -->

## Impact

- **新增檔案**
  - `src/components/dashboard/IctStaffByOrgTable.vue`
  - `src/components/dashboard/TrainingCompletionBarChart.vue`
  - `src/components/dashboard/ExpiredCertificatesTable.vue`
  - `src/components/dashboard/RoleBasedDashboard.vue`(依角色拼裝面板的容器)
- **修改檔案**
  - `src/api/dashboard.ts`:新增 4 個方法
  - `src/mock/dashboard.ts`:新增 4 種型別與 mock 資料、4 個 getter
  - `src/stores/user.ts`:新增 `backendRole` computed
  - `src/composables/useAuth.ts`:對外暴露 `backendRole`
  - `src/views/Dashboard.vue`:改為呼叫 `<RoleBasedDashboard>` 並依 `backendRole` 決定呈現
- **相依**
  - 後端 PR `add-role-based-dashboard` 必須先上線;若未上線,前端依 `USE_MOCK=true` 仍可以 mock 資料 DEV 階段使用。
- **無路由或權限守衛變更**;既有 `meta.roles` 粗粒度守衛不動。
- **Mock vs real API**:所有新端點比照既有 pattern,支援 `USE_MOCK` 切換。
- **無第三方套件新增**;沿用 `naive-ui`、`vue-chartjs`。
