## Why

後端資料審核模組 6 支 API 已全數完成（模板 CRUD + resolved、submit/approve/reject/pending/detail），但前端完全沒有審核相關頁面與元件。機關管理者無法設定審核流程，審核人無法檢視待審案件、核准或退回，一般使用者無法追蹤申請進度。此模組是 Phase 2 資料修改流程的核心 UI，也是模組 5（權限審核）的基礎。

## What Changes

- 新增審核流程模板設定頁面：機關管理者可設定各類型資料的審核流程（指定審核人/單位主管/統籌機關主管），支援建立/編輯/刪除自訂模板與恢復系統預設
- 新增審核管理頁面：NTabs 分「待審核案件」和「我的送審案件」，審核人檢視待審案件、核准/退回，申請人追蹤送審進度
- 人員/證照編輯頁角色分流：DB_MANAGER 直接儲存（PUT），其他角色計算 diff 送出審核（POST /api/approvals/submit）
- RequestType 枚舉改名適配：PERSONNEL_CHANGE / CERTIFICATE_CHANGE / TRAINING_CHANGE
- ApproverType 動態載入，新增 COORDINATOR_SUPERVISOR 支援
- E1610/E1607 錯誤攔截與提示
- 新增通用 ApprovalTimeline 元件：NTimeline 為基礎的審核步驟視覺化，供模組 5 複用
- 新增通用 DataDiffView 元件：before/after 資料比對顯示，支援任意實體欄位
- 新增 approval 型別定義、API 層（含 my-submissions）、Pinia Store
- 更新路由（審核管理開放所有使用者）與側邊欄導航

## Capabilities

### New Capabilities
- `approval-template-management`: 審核流程模板設定頁面（CRUD + resolved 查詢 + 步驟動態編輯 + COORDINATOR_SUPERVISOR）
- `approval-operations`: 審核操作頁面（待審清單 + 我的送審 + 詳情 modal + 核准/退回 + diff 比對 + timeline 顯示）
- `role-based-edit`: 人員/證照編輯頁角色分流（DB_MANAGER 直接儲存 vs 其他角色送出審核）

### Modified Capabilities

- `personnel-edit`: 新增 canDirectEdit 判斷、diff 計算、送審按鈕
- `certificate-edit`: 同上模式

## Impact

- **新增檔案**：10 檔（types、api x3、stores x2、components x2、views x2）
- **修改檔案**：router/index.ts（路由開放）、Sidebar.vue（選單調整）、Personnel.vue（角色分流）、CertificateManagement.vue（角色分流）、package.json（新增 vuedraggable）
- **元件複用**：DataTable、SearchFilter、StatusTag（已有 SUBMITTED/REVIEWING/APPROVED/REJECTED mapping）
- **Naive UI 新使用**：NTimeline、NTimelineItem、NTabs、NTabPane
- **新增套件**：vuedraggable@next（步驟拖拉排序）
- **後端 API 依賴**：全部 API 已完成（含 user lookup、my-submissions、metadata enums），參見 `openspec/frontend-reference/data-review-api.md`
