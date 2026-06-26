## Context

前端已具備完整的 API 層 / Mock 切換(`USE_MOCK` 透過 `import.meta.env.VITE_USE_MOCK`)、Pinia user store、naive-ui 元件庫、vue-chartjs 圖表。`src/views/Dashboard.vue`(257 行)已用 `NGrid` 排版 4 張統計卡 + 2 張圖表 + 1 張待審核表;`src/stores/user.ts` 已把後端角色壓縮為 `'ADMIN' | 'MANAGER' | 'USER'`(`ADMIN_ROLES=[DB_MANAGER, ORG_MANAGER]`、`MANAGER_ROLES=[HR_MANAGER]`)。

缺口:
- 儀表板版面對所有登入者相同 → 規格要求 4 種後端角色看到不同面板組合。
- 現有 `userRole` 粗粒度(ADMIN/MANAGER/USER)無法區分 `HR_MANAGER` vs `HR_VIEWER`、`DB_MANAGER` vs `ORG_MANAGER`。
- 缺 4 個 API wrapper 與對應型別。

## Goals / Non-Goals

**Goals:**
- 依後端角色呈現對應的儀表板面板,不依賴前端 RBAC(已由後端 `@PreAuthorize` 控管;前端僅是顯示選擇)。
- 維持既有 mock/real API 切換模式,不改 `src/api/config.ts` 的攔截器。
- 新增的小元件皆可獨立掛載,便於後續復用。

**Non-Goals:**
- 不改既有 `userRole`(`ADMIN`/`MANAGER`/`USER`)的語意,避免影響 Sidebar 與路由守衛。
- 不處理多角色(`roles: string[]` 其中含多個)的主角色選擇 UI;沿用後端 `getCurrentRole()` 的優先序(DB_MANAGER > HR_MANAGER > ORG_MANAGER > HR_VIEWER > GENERAL_USER),但這是後端判斷;前端的 `backendRole` 使用與後端相同優先序規則從 `roles` 陣列取第一個匹配。
- 不做響應式 media query 特別調整;沿用既有 NGrid responsive。
- 不導入新的第三方套件。

## Decisions

### 1. 新增 `backendRole` computed 而非替換 `userRole`

- **決定**:在 `src/stores/user.ts` 新增 `backendRole: ComputedRef<BackendUserRole>`,值域為 `'HR_MANAGER' | 'ORG_MANAGER' | 'HR_VIEWER' | 'DB_MANAGER' | 'GENERAL_USER'`。取 `roles` 陣列第一個按優先序匹配的值(與後端 `CustomUserDetails.getCurrentRole()` 一致)。既有 `userRole`/`isAdmin`/`isManager` 保留不動。
- **理由**:既有 `userRole` 被路由守衛與 Sidebar 大量使用,替換風險大;新增一條細粒度管道風險最低。
- **替代**:直接把 `userRole` 改為細粒度 → 需要修所有引用點;拒絕。

### 2. `Dashboard.vue` 重構成「容器 + 小元件」

- **決定**:`Dashboard.vue` 只負責(a)取得 `backendRole`、(b)觸發 API 呼叫(依角色呼叫所需端點)、(c)把 props 分派給 `<RoleBasedDashboard>`。版面組合搬到 `RoleBasedDashboard.vue`,內部以 `v-if="role === 'HR_MANAGER' || role === 'ORG_MANAGER'"` 等條件拼裝小元件。
- **理由**:現 `Dashboard.vue` 已 257 行,再加 4 組 panel 會過長。拆分後每個元件獨立、利於複用與測試。
- **替代**:用 `defineAsyncComponent` 動態載入不同 layout → 過度工程;拒絕。

### 3. API 呼叫採「全部呼叫、依角色顯示」 vs 「依角色呼叫」

- **決定**:**依角色呼叫**。每個角色需要哪些端點,才發對應請求;沒有該權限的端點不呼叫(否則會收 403 雜訊)。在 `Dashboard.vue` 的 `onMounted()` 中依 `backendRole` 動態組請求清單。
- **理由**:`HR_VIEWER` 對 `/pending-items`、`/training-trends` 不具存取權,若照單全發會噴 403 錯誤 toast;`DB_MANAGER` 對 `/expired-certificates` 亦然。
- **替代**:一次全部發,忽略 403 → 使用者體驗不佳且 console 雜訊。

### 4. 訓練完成率橫條圖的排序與互動

- **決定**:`TrainingCompletionBarChart` 預設呼叫 `getTrainingCompletionByOrganization(currentYear, 'ASC', 10)`(後 10 名);提供 `sort` / `limit` props 讓呼叫者覆寫。顏色由紅漸綠以凸顯完成率高低。
- **理由**:規格指定「完成率由低至高排列、前 10 名」。
- **互動**:先不做切換年度/排序的 UI 控制,保留 props 介面即可;若 PO 要求再加。

### 5. 證照逾期以表格呈現,含 `daysOverdue`

- **決定**:`ExpiredCertificatesTable` 用 `NDataTable`,欄位:人員、機關、證照類型、到期日、逾期天數(`daysOverdue`)。預設依 `daysOverdue` 降冪(後端已排序好,前端照單接受)。超過 100 筆顯示分頁。
- **理由**:明細資料適合表格;與現有 pending items 表格風格一致。

### 6. 機關 IT 人員人數表格 vs 堆疊長條

- **決定**:用 `NDataTable` + 總覽 summary row(至 `HR_MANAGER` / `HR_VIEWER` / `DB_MANAGER` 跨機關視角),欄位:機關、資訊主管、資訊業務、資通安全專職、合計。`ORG_MANAGER` 只會有一筆。
- **理由**:使用者要能看到各機關原始數字,表格最清楚;視覺效果可以後續以 tabs 切換 chart view。

### 7. Mock 資料生成規則

- **決定**:複製既有 `mockDashboardStats` 的常數風格,提供寫死的合理資料(3 個機關、各 3 類別人數、5 張逾期證照等),不隨機生成,以保證測試穩定。
- **理由**:隨機 mock 會讓截圖/測試抖動。

## Risks / Trade-offs

- **[風險] `backendRole` 與後端 `getCurrentRole()` 優先序漂移** → 在 `src/stores/user.ts` 的 comment 明寫優先序規則並引用後端 `CustomUserDetails.getCurrentRole()`,文字化為單一事實來源;若未來後端調整需同步。
- **[風險] 後端 API 未上線時,即使 `USE_MOCK=false` 也會 404** → dev 階段請前端開發者設 `VITE_USE_MOCK=true`;在 `.env.development` 預設開啟 mock。
- **[取捨] 不改既有 `userRole` 抽象** → 好處是不影響路由/Sidebar;代價是 store 出現兩種角色語意,需在 JSDoc 清楚區分何者用於 UI 顯示何者用於路由授權。
- **[取捨] 未做 i18n** → 沿用既有中文硬編碼;專案目前其他 view 也未 i18n,維持一致。
- **[風險] 案例轉換攔截器對 enum 字串值的誤轉** → 後端 `CertificateType` 以 enum name(例如 `CEH`)回傳,屬已知問題(已有前例處理)。本次若前端直接顯示 `certificateType` 字串,需在顯示前對應中文或顯示代碼即可;不觸碰攔截器。

## Migration Plan

1. 先合併本 change 後,dev 環境以 `VITE_USE_MOCK=true` 驗證版面。
2. 後端上線後切 `VITE_USE_MOCK=false`,依角色驗證真實資料。
3. 回滾:revert commit 即可;無 persistent state 變更。

## Open Questions

- 訓練完成率橫條圖是否需要「切換年度」下拉?本次先不做,保留 props 介面。
- 機關 IT 人員人數表是否需要「小計 / 總計」列?目前以 `totalCount` 欄位顯示每列合計,未加總計列。
