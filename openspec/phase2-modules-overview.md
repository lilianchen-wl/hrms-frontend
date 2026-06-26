# 第二階段前端模組總覽

## 現有前端基礎

| 層級 | 已有內容 |
|------|----------|
| 頁面 | Dashboard、Login、MyProfile、Personnel、OrganizationManagement、CertificateManagement、PendingTasks、ApprovalTemplateManagement、FieldManagement、Settings、UserManagement |
| 通用元件 | DataTable、DynamicForm、DynamicFormItem、ExportFieldSelector、SearchFilter、StatsCard、StatusTag、ApprovalTimeline、DataDiffView |
| API 層 | auth、config、dashboard、field、metadata、organization、personnel、certificate、approval、approval-template、user-lookup、user-management |
| Store | field、metadata、organization、personnel、user、certificate、approval、approval-template、user-management |
| 權限 | field-role-filter spec 已完成並歸檔 |

---

## 模組清單

### 0. 通用基礎建設

**核心內容：** 跨模組共用的前端基礎元件與機制，不依賴特定後端模組 API，可立即啟動。

**工作項目：**

- 檔案上傳元件：封裝 Naive UI Upload + 圖片裁切（cropper.js）+ 拖放上傳，做成可複用元件
- QR-Code 行動裝置上傳元件：產生 QR-Code 供行動裝置掃描後拍照/選圖上傳
- Signed URL 預覽元件：接收後端回傳的 Signed URL 顯示圖片/PDF 預覽
- 審核狀態元件：狀態 badge（DRAFT/SUBMITTED/REVIEWING/APPROVED/REJECTED）、狀態流轉 timeline
- API Client 擴充：Axios 檔案上傳 progress callback、multipart 封裝

**後端相依：** 無，可立即開發

---

### 1. 角色與權限前端整合 ✅ 已完成 (2026-03-28)

**核心內容：** 欄位級顯示/隱藏、按鈕權限控制、匯出匯入依權限過濾。

**OpenSpec 規格文件：**

- `openspec/specs/field-role-filter/spec.md` — 欄位角色過濾
- `openspec/changes/archive/2026-03-28-field-role-permission/` — 完整變更記錄

---

### 2. 證照/證書管理頁面

**核心內容：** 證照 CRUD 頁面、檔案上傳/預覽介面、行動裝置 QR-Code 上傳流程。

**前端複雜度：** 中

**工作項目：**

- 證照列表頁（DataTable 複用 + 狀態篩選 + 到期提醒標示）
- 證照新增/編輯表單（DynamicForm 複用 + 檔案上傳區）
- 證照詳情頁（基本資料 + 附件檔案列表 + Signed URL 預覽）
- 檔案上傳整合（multipart upload + progress bar + 格式/大小驗證）
- QR-Code 行動裝置上傳流程（產生 QR → 行動裝置拍照 → 上傳）
- 圖片裁切功能（上傳前裁切預覽）
- API 層：`api/certificate.ts`
- Store：`stores/certificate.ts`
- Router：新增證照管理路由

**後端相依：** 模組 2 證照/證書管理

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 證照 CRUD | `GET/POST/PUT/DELETE /api/certificates` | ✅ 已存在 |
| 到期查詢 | `GET /api/certificates/expiring`, `/expired` | ✅ 已存在 |
| 送出審核 | `POST /api/certificates/{id}/submit` | ✅ 已存在 |
| 檔案上傳 | `POST /api/certificates/{id}/files` | ⏳ 待開發 |
| 檔案預覽 | `GET /api/certificates/{id}/files/{fileId}` | ⏳ 待開發 |
| 檔案刪除 | `DELETE /api/certificates/{id}/files/{fileId}` | ⏳ 待開發 |
| 檔案列表 | `GET /api/certificates/{id}/files` | ⏳ 待開發 |

**可提前啟動：** 證照 CRUD 頁面（API 已存在）、通用上傳元件（模組 0）

---

### 3. 職能訓練管理頁面

**核心內容：** 各年度訓練時數 CRUD 頁面、匯入功能介面。

**前端複雜度：** 低

**工作項目：**

- 訓練紀錄列表頁（DataTable + 年度篩選）
- 訓練紀錄新增/編輯表單
- 匯入功能頁面（檔案上傳 + 匯入結果預覽 + 錯誤報告）
- API 層：`api/training.ts`
- Store：`stores/training.ts`
- Router：新增訓練管理路由

**後端相依：** 模組 3 職能訓練管理

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 訓練 CRUD | TrainingRecord CRUD API | ⏳ 待開發 |
| 匯入功能 | 訓練資料匯入 API | ⏳ 待開發 |

**可提前啟動：** 頁面 UI 骨架（Mock 資料開發）

---

### 4. 資料審核流程 UI ✅ 已完成 (2026-03-30)

**核心內容：** 審核流程設定介面、資料修改申請操作、審核/退回操作、狀態流轉顯示。

**前端複雜度：** 高

**已完成項目：**

- ✅ 審核流程設定頁面（機關管理者設定各資料庫的審核流程：指定審核人/單位主管/統籌機關主管/預設流程）
- ✅ 資料修改申請介面（非 DB_MANAGER 角色在人員/證照編輯頁自動切換「送出審核」按鈕，計算 diff 呼叫 submit API）
- ✅ 審核操作介面（審核人檢視待審案件、核准/退回 + 退回原因）
- ✅ 我的送審案件（使用者查看自己送出的審核案件與歷史）
- ✅ 審核歷程 timeline（顯示案件從申請到結案的完整狀態流轉）
- ✅ 通用審核元件（ApprovalTimeline、DataDiffView，供模組 5 複用）
- ✅ 角色分流（DB_MANAGER 直接儲存，其他角色走審核流程）
- ✅ E1610/E1607 錯誤處理
- ✅ RequestType 枚舉改名（PERSONNEL_CHANGE/CERTIFICATE_CHANGE/TRAINING_CHANGE）
- ✅ ApproverType 新增 COORDINATOR_SUPERVISOR，選項改為動態載入
- ✅ 路由開放所有登入使用者存取審核管理

**後端相依：** 模組 4 資料審核模組

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 流程設定 CRUD | `POST/PUT/DELETE/GET /api/approval-templates` | ✅ 前後端完成 |
| 查詢生效流程 | `GET /api/approval-templates/resolved` | ✅ 前後端完成 |
| 發起修改申請 | `POST /api/approvals/submit` | ✅ 前後端完成 |
| 核准/退回操作 | `POST /api/approvals/{id}/approve` / `reject` | ✅ 前後端完成 |
| 待審案件查詢 | `GET /api/approvals/pending` | ✅ 前後端完成 |
| 我的送審查詢 | `GET /api/approvals/my-submissions` | ✅ 前後端完成 |
| 審核詳情查詢 | `GET /api/approvals/{id}` | ✅ 前後端完成 |
| Enum 選項查詢 | `GET /api/metadata/enums/request-type` / `approver-type` | ✅ 前後端完成 |
| 審核人候選人查詢 | `GET /api/users/lookup` | ✅ 前後端完成 |

**OpenSpec 變更記錄：** `openspec/changes/data-review-frontend/`

---

### 4.5 帳號管理 UI ✅ 已完成 (2026-03-30)

**核心內容：** 使用者帳號 CRUD、角色指派、帳號停用，僅 DB_MANAGER 可操作。

**已完成項目：**

- ✅ 帳號列表頁（DataTable + keyword 搜尋 + 機關篩選 + 角色篩選 + 分頁）
- ✅ 新增帳號 Modal（帳號、密碼、機關搜尋、人員關聯搜尋、角色多選 checkbox）
- ✅ 編輯帳號 Modal（密碼選填、機關、人員關聯、狀態）
- ✅ 角色指派 Modal（角色多選 checkbox，替換策略）
- ✅ 停用帳號（確認對話框 + 軟停用，不可停用自己）
- ✅ 路由 `/user-management`，meta: { roles: ['ADMIN'] }
- ✅ Sidebar 帳號管理選單項目（KeyOutline icon，僅 ADMIN 可見）

**後端相依：** 帳號管理模組

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 建立帳號 | `POST /api/users` | ✅ 前後端完成 |
| 帳號列表 | `GET /api/users` | ✅ 前後端完成 |
| 帳號詳情 | `GET /api/users/{id}` | ✅ 前後端完成 |
| 更新帳號 | `PUT /api/users/{id}` | ✅ 前後端完成 |
| 更新角色 | `PUT /api/users/{id}/roles` | ✅ 前後端完成 |
| 停用帳號 | `DELETE /api/users/{id}` | ✅ 前後端完成 |

**前端開發參考：** `openspec/frontend-reference/user-account-api.md`

---

### 5. 權限審核 UI

**核心內容：** 權限授予/移除申請介面、權限審核操作。

**前端複雜度：** 低

**工作項目：**

- 權限申請頁面（選擇角色 + 選擇目標人員 + 申請授予或移除）
- 權限審核操作介面（複用模組 4 審核元件）
- 權限審核歷程

**後端相依：** 模組 5 權限審核模組

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 權限申請 | 權限申請 API | ⏳ 待開發 |
| 權限審核操作 | 權限審核 API | ⏳ 待開發 |

**可提前啟動：** 無（完全依賴模組 4 審核元件 + 模組 5 後端 API）

---

### 6. 待處理工作（待辦中心）

**核心內容：** 各角色待辦案件聚合列表、分類過濾、點擊跳轉對應頁面。

**前端複雜度：** 中

**實作狀態：** 基礎功能已完成（原 ApprovalManagement.vue → PendingTasks.vue）

**工作項目：**

- ✅ 待審核案件列表（tab：待審核案件）
- ✅ 我的送審案件列表（tab：我的送審案件）
- ✅ 審核操作（核准、駁回含意見）
- ✅ 審核詳情 modal（變更差異、審核時間線）
- ⏳ 暫存草稿案件 tab（後端 DataApply DRAFT 已支援，前端待加）
- ⏳ 待審核授權案件 tab（依賴權限審核模組）
- ⏳ 分類數量 badge
- ⏳ 定期輪詢或 WebSocket 更新待辦數量

**後端相依：** 模組 4 資料審核模組（✅ 已完成）、模組 6 待辦中心模組

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 待審核案件 | `GET /api/approvals/pending` | ✅ 前後端完成 |
| 我的送審案件 | `GET /api/approvals/my-submissions` | ✅ 前後端完成 |
| 審核操作 | `POST /api/approvals/{id}/approve\|reject` | ✅ 前後端完成 |
| 暫存草稿列表 | DataApply DRAFT 查詢 | ⏳ 前端待加 tab |
| 待辦數量 badge | 待辦計數 API | ⏳ 待開發 |

---

### 7. 儀表板增強

**核心內容：** 依角色顯示統計資料、圖表視覺化、資料範圍切換。

**前端複雜度：** 中

**工作項目：**

- 擴充現有 Dashboard.vue，依角色顯示不同資料範圍
- 統計圖表（Chart.js 已引入：證照統計、訓練完成率、審核案件趨勢）
- 資料範圍切換（本機關/統籌二級機關/所有機關，依角色決定）
- StatsCard 元件複用與擴充

**後端相依：** 模組 7 儀表板模組

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 儀表板資料 | Dashboard 統計 API | 部分已存在（`api/dashboard.ts`） |
| 角色資料範圍 | 依角色過濾的統計 API | ⏳ 待開發 |

**可提前啟動：** 圖表元件封裝、Dashboard 佈局重構（Mock 資料）

---

## 開發順序規劃

### 前後端協作時序

```
後端                                前端
────                                ────
                                    模組 0 通用基礎建設 ◀── 立即啟動
模組 2 證照 API 開發中 ──────────▶  模組 2 證照 CRUD 頁面（既有 API 先行）
模組 2 檔案 API 完成 ────────────▶  模組 2 檔案上傳整合
模組 3 訓練 API 開發中 ──────────▶  模組 3 頁面骨架（Mock）
模組 3 訓練 API 完成 ────────────▶  模組 3 聯調收尾
模組 4 審核 API ✅ 已完成 ────────▶  模組 4 可立即全面開發（不需 Mock）
模組 5 權限審核 API 完成 ────────▶  模組 5 UI（複用模組 4 元件，快速完成）
模組 6+7 API 完成 ──────────────▶  模組 6+7 聚合頁面聯調
```

### 建議順序

| 順序 | 前端模組 | 後端相依 | 狀態 |
|------|----------|----------|------|
| 0 | 通用基礎建設 | 無 | 部分完成（審核元件已有） |
| 1 | 角色與權限前端整合 | 後端模組 1 | ✅ 已完成 (2026-03-28) |
| 2 | 證照管理頁面 | 後端模組 2 | ✅ CRUD + 檔案已完成 |
| 3 | 資料審核 UI | 後端模組 4 | ✅ 已完成 (2026-03-30) |
| 4 | 職能訓練頁面 | 後端模組 3 | ⚠️ UI 骨架可先行 |
| 5 | 權限審核 UI | 後端模組 5 + 前端模組 3 審核元件 | ⚠️ 審核元件已就緒，需等後端 API |
| 6 | 待辦中心 + 儀表板 | 後端模組 6+7 | ⚠️ 圖表元件可先行 |

### 備註

- **模組 0 是最大加速器**：通用元件提前完成，後續每個模組都能直接複用，大幅縮短整合時間
- **模組 2 前端可最早交付**：證照 CRUD API 已存在，僅檔案上傳需等後端；建議前端先完成 CRUD 頁面，檔案功能後補
- **模組 4 需預留最多前後端聯調時間**：審核流程是全新 UX 模式，設定介面複雜，建議後端 API 設計階段就拉前端參與 API 規格討論
- **Mock 先行策略**：每個模組前端可在後端 API 開發到 entity + service 階段時，依 Swagger 文件 mock 開發 UI 骨架，API 完成後切換聯調
