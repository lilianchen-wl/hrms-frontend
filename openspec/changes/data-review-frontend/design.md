## Context

前端為 Vue 3 + Naive UI + Pinia + TypeScript 架構。現有模組（人員、證照、機關）已建立成熟的分層模式：types → api → store → view。後端審核 API 已全數完成（6 支），回傳格式為 `ApiResponse<T>`，snake_case 由 Axios interceptor 自動轉 camelCase。

現有可複用資源：
- **StatusTag.vue**：已有 SUBMITTED/REVIEWING/APPROVED/REJECTED 狀態映射
- **DataTable.vue**：分頁、toolbar、column config
- **SearchFilter.vue**：關鍵字 + 篩選下拉
- **useDialog / useMessage**：確認對話框與 toast 通知

後端 API 參考：`openspec/frontend-reference/data-review-api.md`

## Goals / Non-Goals

**Goals:**
- 實作審核流程模板設定頁面（機關管理者 CRUD）
- 實作審核管理頁面（待審清單 + 詳情 + 核准/退回）
- 建立可複用的 ApprovalTimeline 和 DataDiffView 元件（供模組 5 使用）
- 遵循現有 types → api → store → view 分層模式

**Non-Goals:**
- 不實作 PERMISSION_GRANT 類型設定（屬模組 5 範圍）
- 不做 WebSocket/即時通知（屬模組 6 待辦中心範圍）
- 不做 composable 抽象（現有慣例為 page-specific 邏輯放在 View 內）

**Note:** submit 整合（從人員/證照頁面發起審核）已在此模組中完成，包含角色分流與 diff 計算。

## Decisions

### Decision 1：模板 API 與審核 API 分開兩組檔案

- **選擇**：`api/approval-template.ts` + `api/approval.ts`，對應 `stores/approval-template.ts` + `stores/approval.ts`
- **替代方案**：合併為單一 `api/approval.ts` + `stores/approval.ts`
- **理由**：兩者職責不同（管理設定 vs 操作審核）、存取角色不同（ADMIN vs 所有登入者）、資料模式不同（少量模板 vs 大量流程），分離更清晰且符合 1-file-per-domain 慣例

### Decision 2：模板設定頁使用 3 卡片佈局，非 DataTable

- **選擇**：從 `GET /api/metadata/enums/request-type` 動態取得申請類型，每個 RequestType 一張 NCard，顯示當前生效流程與操作按鈕
- **替代方案**：硬編碼 3 種 RequestType + DataTable 列出所有模板
- **理由**：後端可能新增/修改申請類型（如 PERMISSION_GRANT），前端不需改 code 即可適應。卡片佈局自適應數量（`md:grid-cols-2 xl:grid-cols-4`）

### Decision 3：前端分頁處理 pending list

- **選擇**：後端 `GET /api/approvals/pending` 回傳完整 `List<FlowDetailResponse>`，前端自行分頁/篩選
- **替代方案**：要求後端加分頁參數
- **理由**：後端已完成且待審案件數量有限（通常 < 100），前端分頁足夠，避免後端改動

### Decision 4：DataDiffView 使用 generic Record<string, any>

- **選擇**：接收 `beforeData` / `afterData` 為任意 JSON object，搭配 optional `fieldLabels` 做中文欄位名映射
- **替代方案**：為每種 entity 寫專用 diff 元件
- **理由**：後端 snapshot 儲存任意 JSON，且需跨 personnel/certificate/training 通用，generic 設計確保模組 5 也能直接複用

### Decision 5：審核詳情使用 Modal，非獨立頁面

- **選擇**：NModal（寬度 900px）顯示詳情 + diff + timeline + 操作
- **替代方案**：獨立路由頁面
- **理由**：符合現有 CertificateManagement 的 modal 模式，減少路由複雜度，審核人可快速切換案件

### Decision 6：Diff 欄位顏色語義

- **選擇**：變更欄位使用 amber/黃底（`bg-amber-50 text-amber-900`），新增欄位使用綠底（`bg-green-50 text-green-800`），原始值灰字刪除線，空值顯示「—」
- **替代方案**：統一綠底表示所有變更
- **理由**：amber 語義為「變更」（中性），green 語義為「新增」（正向），對政府使用者更直觀。避免單純用顏色區分，搭配刪除線與粗體確保無障礙

### Decision 7：使用後端 statusDescription 而非前端硬編碼

- **選擇**：StatusTag 使用 `flow.statusDescription`（後端回傳）作為 `text` prop，而非依賴前端 StatusTag 內建的 label 映射
- **替代方案**：僅使用 StatusTag 內建映射
- **理由**：後端 REJECTED 描述為「退回」，前端 StatusTag 內建為「已拒絕」，用語不一致。直接用後端描述確保一致性

### Decision 8：核准/退回按鈕配置

- **選擇**：「退回」按鈕放左側（ghost/default 樣式），「核准」按鈕放右側（primary/success 樣式）。核准用 `useDialog().info()` 確認，退回開啟子 Modal 填寫原因
- **替代方案**：兩個按鈕都用 primary 樣式
- **理由**：正向操作（核准）放右側符合使用者預期，退回為一般流程動作不應用 error 紅色（避免暗示錯誤）

### Decision 9：指定人員使用 user lookup API + 每步驟獨立 scope

- **選擇**：使用 `GET /api/users/lookup`（非 personnel API），每個步驟獨立配置 `lookupScope`（全部 / 本機關管理員 / 統籌機關管理員 / 資料庫管理者），各步驟獨立維護候選人選項與 loading 狀態
- **替代方案**：共用一組全域候選人清單（NSelect group 分組）
- **理由**：不同步驟可能需要不同範圍的審核人（如步驟 1 指定本機關管理員、步驟 2 指定資料庫管理者），每步驟獨立 scope 更精確。且 user lookup API 支援 `scope=local|coordinator` 參數，可減少回傳資料量

### Decision 10：步驟編輯器拖拉排序 + 卡片式佈局

- **選擇**：使用 `vuedraggable@next` 搭配 handle 模式（僅拖拉手柄觸發），步驟卡片式佈局（標題行 + 指定人員展開設定區 grid 兩行），機關/人員下拉均用 `filterable` + `remote` + `debounce(300ms)`
- **替代方案**：上下箭頭按鈕手動排序
- **理由**：拖拉更直覺，handle 模式避免誤觸表單元件

## UI/UX 設計規範

### 模板設定頁 — 卡片佈局

- 3 張 NCard，`grid grid-cols-1 lg:grid-cols-3 gap-4`
- NCard `title` slot 放 RequestType 描述，`header-extra` slot 放 `is_default` NTag badge（「系統預設」）
- 步驟清單用簡潔有序列表（序號 + 審核人類型 + 名稱），不用 NSteps（太重）
- 操作按鈕放 NCard `action` slot，右對齊
- 載入中顯示 3 張 skeleton 卡片

### 模板步驟編輯器

- 每行水平排列：`[序號] [審核人類型 ▼] [人員搜尋 ▼] [🗑]`
- step_order 由陣列 index 自動計算，不需手動輸入
- 最少保留 1 步驟（最後一步不可刪除）
- 底部「+ 新增步驟」按鈕

### 審核詳情 Modal — 分區佈局（900px）

```
┌─ Metadata（NDescriptions compact）──────────────┐
│ 申請人 / 機關 / 類型 / 提交時間 / StatusTag      │
└─────────────────────────────────────────────────┘
┌─ 修改內容（HTML table + Tailwind）──────────────┐
│ 欄位 │ 原始值（灰字/刪除線） │ 修改後值（粗體）  │
│ 變更欄位 → amber 底 / 新增欄位 → green 底       │
└─────────────────────────────────────────────────┘
┌─ 審核歷程（NTimeline）──────────────────────────┐
│ 審核進度: 1/2 步驟完成                           │
│ ✅ 步驟 1（已核准）+ actionAt                    │
│ ⏳ 步驟 2（待審核）                              │
│ 退回步驟 → NAlert(error) 顯示 comment           │
└─────────────────────────────────────────────────┘
┌─ 操作列（sticky bottom, border-top）────────────┐
│         [退回 ghost]              [核准 success] │
└─────────────────────────────────────────────────┘
```

### 無障礙與狀態回饋

- Timeline 狀態不僅用顏色，同時搭配圖示 + 文字標籤（✅ 已核准 / ⏳ 待審核 / ✗ 已退回）
- Diff view 不僅用背景色，搭配刪除線（舊值）與粗體（新值）確保色盲使用者可辨識
- 所有非同步操作需顯示 loading 狀態：
  - 模板卡片載入 → skeleton
  - 待審清單載入 → DataTable loading prop
  - 詳情 Modal 載入 → NSpin
  - 核准/退回按鈕 → NButton loading 防重複點擊
- 操作完成後顯示 `useMessage().success()` toast

### Decision 11：角色分流 — DB_MANAGER 直接儲存 vs 其他角色送審

- **選擇**：在 Personnel.vue 和 CertificateManagement.vue 中，以 `canDirectEdit = userRoles.includes('DB_MANAGER')` 判斷，edit 模式下切換按鈕文字與 submit 行為。DB_MANAGER 呼叫 PUT 直接更新，其他角色計算 before/after diff 後呼叫 `POST /api/approvals/submit`
- **替代方案**：抽象為 composable 或 mixin
- **理由**：目前僅人員和證照兩頁需要，邏輯簡單（判斷角色 + diff + API 呼叫），不值得為此建立抽象層。後續若訓練頁面也需要，可考慮抽取 `useApprovalSubmit` composable

### Decision 12：審核管理頁面使用 NTabs 分流待審/我的送審

- **選擇**：一個頁面兩個 tab，共用詳情 Modal
- **替代方案**：兩個獨立路由頁面
- **理由**：兩個 tab 共用大量邏輯（詳情 Modal、核准/退回操作），分離會導致重複 code。一般使用者主要使用「我的送審」，審核人主要使用「待審核」，tab 切換比導航更便利

### Decision 13：ApproverType 改為動態載入

- **選擇**：從 `GET /api/metadata/enums/approver-type` 動態載入選項，移除硬編碼 `APPROVER_TYPE_OPTIONS`
- **替代方案**：直接在前端常數加上 COORDINATOR_SUPERVISOR
- **理由**：與 RequestType 保持一致的動態載入模式，後端新增/修改審核人類型時前端不需改 code

## Risks / Trade-offs

- **[beforeData 欄位名為 camelCase]** → 前端 fieldLabels 需自行維護欄位名 → 中文對照表，初期可先顯示 camelCase key，後續從 field store 動態取得 label
- **[pending list 無分頁]** → 若待審案件量大（>500）可能影響效能 → 目前實際使用量不會超過，未來可請後端加分頁
- **[模板步驟中的 approverName 可能為 null]** → 後端 TemplateResponse 的 approverName 可能未解析 → 前端需處理 null 顯示，可顯示「（未命名）」或呼叫人員 API 取名
- **[步驟拖曳排序]** → 暫不實作 vuedraggable，以陣列 index 自動排序，未來可加入拖曳 UX
