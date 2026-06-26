# 資料審核模組 — 前端接續開發參考

> 來源：後端 `/Users/william/Work/Dev/tpe-ict-hrms/tpe-doit-ict-hrms-backend`
> 同步日期：2026-03-29

## 概述

資料審核模組提供兩組 API：
1. **審核流程模板管理** (`/api/approval-templates`) — 機關管理者/資料庫管理者設定審核流程
2. **審核操作** (`/api/approvals`) — 發起審核、核准、退回、查詢

所有 API 採 snake_case（Jackson 全域設定），前端 Axios interceptor 自動轉 camelCase。

---

## 一、列舉值與常數

### ApprovalStatus（審核狀態）

| 值 | 描述 | 用途 |
|---|------|------|
| `DRAFT` | 草稿 | 目前 submit 時直接進 SUBMITTED，保留未來擴充 |
| `SUBMITTED` | 已送出 | 初始狀態，第一位審核人待處理 |
| `REVIEWING` | 審核中 | 多級審核已通過至少一級 |
| `APPROVED` | 已核准 | 所有步驟核准完畢，after_data 已自動回寫 |
| `REJECTED` | 退回 | 任一步驟退回即終止 |

**狀態機：**
```
SUBMITTED ──approve(非最終)──▶ REVIEWING ──approve(最終)──▶ APPROVED
    │                              │                         ↓
    │                              │                  (auto apply data)
    └──reject──▶ REJECTED          └──reject──▶ REJECTED
```

### RequestType（申請類型）

| 值 | 描述 | entity_type |
|---|------|-------------|
| `PERSONNEL_CHANGE` | 人員資料異動 | `PERSONNEL` |
| `CERTIFICATE_CHANGE` | 證照異動 | `CERTIFICATE` |
| `TRAINING_CHANGE` | 訓練紀錄異動 | `TRAINING` |
| `PERMISSION_GRANT` | 權限授予 | — (模組 5 使用) |

### ApproverType（審核人類型）

| 值 | 描述 | 說明 |
|---|------|------|
| `DESIGNATED_USER` | 指定人員 | 模板中寫死 approver_id（搭配 `/api/users/lookup` 選擇候選人） |
| `UNIT_SUPERVISOR` | 單位主管 | 發起審核時 runtime 從**本機關**解析主管，模板不寫 approver_id |
| `COORDINATOR_SUPERVISOR` | 統籌機關主管 | 發起審核時 runtime 從**統籌上級機關**解析主管，模板不寫 approver_id。若該機關無統籌上級則拒絕建立 |

**單位主管解析邏輯：**
- 查詢該機關 ACTIVE 人員中有 `ictSupervisorType` 欄位者
- 優先順序：`TASK_FORCE_SUPERVISOR`（資科推動任務編組主管）> `IT_BUSINESS_UNIT_SUPERVISOR`（資訊業務主辦單位主管）
- 若找不到任何主管 → 錯誤 E1608

### IctSupervisorType（單位主管類型）

| 值 | 描述 |
|---|------|
| `TASK_FORCE_SUPERVISOR` | 資科推動任務編組主管 |
| `IT_BUSINESS_UNIT_SUPERVISOR` | 資訊業務主辦單位主管 |

---

## 二、審核流程模板 API

Base URL: `/api/approval-templates`

權限要求: `ORG_MANAGER` 或 `DB_MANAGER`（Controller 層 `@PreAuthorize`）

### 建立審核流程模板

```
POST /api/approval-templates
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000001",
  "request_type": "PERSONNEL_CHANGE",
  "steps": [
    {
      "step_order": 1,
      "approver_type": "DESIGNATED_USER",
      "approver_id": "00000000-0000-0000-0000-000000000001"
    },
    {
      "step_order": 2,
      "approver_type": "UNIT_SUPERVISOR"
    }
  ]
}
```

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `organization_id` | uuid | 否 | 機關 ID（null = 系統級模板，但前端建立時應帶機關 ID） |
| `request_type` | string | 是 | 見 RequestType 列舉 |
| `steps` | array | 是 | 審核步驟列表（至少一筆） |
| `steps[].step_order` | int | 是 | 步驟順序（從 1 開始） |
| `steps[].approver_type` | string | 是 | `DESIGNATED_USER` 或 `UNIT_SUPERVISOR` |
| `steps[].approver_id` | uuid | 條件 | `DESIGNATED_USER` 時必填，`UNIT_SUPERVISOR` 時不填 |

**成功回應 (201):**

```json
{
  "success": true,
  "message": "審核流程模板建立成功",
  "data": {
    "id": "3c646555-...",
    "organization_id": "00000000-...",
    "organization_name": "臺北市政府資訊局",
    "request_type": "PERSONNEL_CHANGE",
    "request_type_description": "人員資料異動",
    "is_default": false,
    "steps": [
      {
        "id": "ae5c63f1-...",
        "step_order": 1,
        "approver_type": "DESIGNATED_USER",
        "approver_type_description": "指定人員",
        "approver_id": "00000000-...",
        "approver_name": null
      },
      {
        "id": "e1120881-...",
        "step_order": 2,
        "approver_type": "UNIT_SUPERVISOR",
        "approver_type_description": "單位主管",
        "approver_id": null,
        "approver_name": null
      }
    ],
    "created_at": "2026-03-29T19:01:47.820518",
    "updated_at": "2026-03-29T19:01:47.820529"
  }
}
```

**錯誤情境:**

| HTTP | error_code | 說明 |
|------|-----------|------|
| 409 | E1605 | 該機關已有相同類型的審核流程模板 |
| 400 | E1609 | 指定人員類型的步驟必須提供審核人ID |
| 404 | E1300 | 機關不存在 |

### 更新審核流程模板

```
PUT /api/approval-templates/{templateId}
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "steps": [
    { "step_order": 1, "approver_type": "UNIT_SUPERVISOR" }
  ]
}
```

更新僅替換步驟列表，不影響已建立的審核流程實例。不可修改 organization_id 或 request_type。

### 刪除審核流程模板

```
DELETE /api/approval-templates/{templateId}
Authorization: Bearer {token}
```

**錯誤情境:**

| HTTP | error_code | 說明 |
|------|-----------|------|
| 400 | E1606 | 不可刪除系統預設模板 |
| 404 | E1604 | 審核流程模板不存在 |

刪除後，該機關 + request_type 會自動 fallback 使用系統預設模板。

### 查詢審核流程模板清單

```
GET /api/approval-templates
GET /api/approval-templates?organization_id={orgId}
GET /api/approval-templates?organization_id={orgId}&request_type=PERSONNEL_CHANGE
Authorization: Bearer {token}
```

| 參數 | 類型 | 說明 |
|------|------|------|
| `organization_id` | uuid | 篩選機關（選填） |
| `request_type` | string | 篩選類型（選填） |

**回傳格式：** `ApiResponse<List<TemplateResponse>>`（非分頁，直接陣列）

### 查詢生效中的審核流程

```
GET /api/approval-templates/resolved?organization_id={orgId}&request_type={type}
Authorization: Bearer {token}
```

| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `organization_id` | uuid | 是 | 機關 ID |
| `request_type` | string | 是 | 申請類型 |

**回傳格式：** `ApiResponse<TemplateResponse>`

**解析邏輯（重要）：**
1. 先找該機關自訂模板：`findByOrganizationIdAndRequestType(orgId, type)`
2. 找不到則 fallback 系統預設：`findByIsDefaultTrueAndRequestType(type)`
3. 都找不到 → 錯誤 E1604
4. 前端可用 `is_default` 欄位判斷目前是自訂還是預設

---

## 三、審核操作 API

Base URL: `/api/approvals`

權限要求: 已登入使用者（各操作內部驗證身分）

### 發起資料修改審核

```
POST /api/approvals/submit
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000001",
  "request_type": "PERSONNEL_CHANGE",
  "entity_type": "PERSONNEL",
  "entity_id": "c33375aa-c12b-4a9b-a934-dee00b9ef777",
  "after_data": {
    "name": "許祐銘_修改",
    "phone": "0912345678"
  }
}
```

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `organization_id` | uuid | 是 | 機關 ID |
| `request_type` | string | 是 | 見 RequestType 列舉 |
| `entity_type` | string | 是 | `PERSONNEL` / `CERTIFICATE` / `TRAINING` |
| `entity_id` | uuid | 是 | 被修改的實體 ID |
| `after_data` | object | 是 | 修改後的欄位值（僅包含變更欄位） |

**成功回應 (201):** `ApiResponse<FlowDetailResponse>`

**後端內部行為：**
- 自動從 SecurityContext 取得 applicantId（即當前登入使用者）
- 自動擷取 `before_data`：透過 `DataApplyService.getCurrentEntityData()` 取得實體當前所有純量欄位
- 自動解析模板（resolveTemplate）建立審核流程
- 同一實體只允許一個進行中的審核流程（status 為 SUBMITTED 或 REVIEWING）

**前端操作流程建議:**
1. 使用者在資料編輯畫面修改欄位
2. 點擊「送出審核」時，前端計算 diff（只送有異動的欄位作為 `after_data`）
3. 呼叫此 API
4. 後端自動擷取 `before_data` 快照、建立審核流程

**錯誤情境:**

| HTTP | error_code | 說明 |
|------|-----------|------|
| 409 | E1607 | 該筆資料已有進行中的審核流程 |
| 400 | E1608 | 無法解析單位主管（機關未設定主管人員） |
| 404 | E1604 | 無法找到審核流程模板 |

### 核准審核步驟

```
POST /api/approvals/{flowId}/approve
Authorization: Bearer {token}
```

無 Request Body。

**行為:**
- 驗證：流程狀態必須為 SUBMITTED 或 REVIEWING
- 驗證：當前登入使用者必須是 current_step 的 approver
- 非最終步驟：標記該步驟 APPROVED + action_at，流程 current_step +1，狀態變 `REVIEWING`
- 最終步驟：標記 APPROVED，流程狀態變 `APPROVED` + completed_at，**自動將 after_data 回寫到實體資料**

**回傳：** `ApiResponse<FlowDetailResponse>`

**錯誤情境:**

| HTTP | error_code | 說明 |
|------|-----------|------|
| 403 | E1602 | 無權審核（不是當前步驟的審核人） |
| 400 | E1603 | 審核狀態無效（流程已結束） |

### 退回審核步驟

```
POST /api/approvals/{flowId}/reject
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "comment": "姓名格式不正確，請重新確認"
}
```

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `comment` | string | 是 | 退回原因（@NotBlank） |

退回任何步驟即終止整個流程，狀態變 `REJECTED` + completed_at。

**回傳：** `ApiResponse<FlowDetailResponse>`

### 查詢待審案件

```
GET /api/approvals/pending
Authorization: Bearer {token}
```

**回傳格式：** `ApiResponse<List<FlowDetailResponse>>`（非分頁，直接陣列）

回傳當前登入使用者待審的所有案件。查詢邏輯：
- 從 approval_steps 找 approver_id = 當前使用者
- 該 step 的 status = SUBMITTED
- 且 step 是 flow 的 current_step

### 查詢我送出的審核案件

```
GET /api/approvals/my-submissions
Authorization: Bearer {token}
```

**回傳格式：** `ApiResponse<List<FlowDetailResponse>>`（非分頁，直接陣列）

回傳當前登入使用者**自己送出**的所有審核案件（含進行中、已核准、已退回）。

**前端用途：** 編輯者查看自己送出哪些待審核，以及歷史審核結果。

### 查詢審核流程詳情

```
GET /api/approvals/{flowId}
Authorization: Bearer {token}
```

**回傳格式：** `ApiResponse<FlowDetailResponse>`

**權限：** 以下任一角色可查看：
- 申請人（applicantId）
- 任一步驟的審核人（approverId）
- `ORG_MANAGER` 角色
- `DB_MANAGER` 角色
- 其他人 → 錯誤 E1104 (ACCESS_DENIED)

---

## 四、使用者查詢 API（審核人候選人）

Base URL: `/api/users`

權限要求: `ORG_MANAGER` 或 `DB_MANAGER`

### 查詢可指定為審核人的使用者

```
GET /api/users/lookup
Authorization: Bearer {token}
```

| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `role` | string | 否 | 篩選角色，可多個逗號分隔：`HR_MANAGER,ORG_MANAGER,DB_MANAGER` |
| `organization_id` | uuid | 條件 | 機關 ID（`HR_MANAGER`/`ORG_MANAGER` 時必須搭配） |
| `scope` | string | 否 | `local`（本機關）或 `coordinator`（統籌機關）。不帶時依角色預設行為 |
| `keyword` | string | 否 | 比對 username 或人員姓名 |

**角色、機關、scope 的複合篩選規則：**

| 查詢 | 行為 |
|------|------|
| `role=ORG_MANAGER&organization_id=B` | 機關 B 的 ORG_MANAGER |
| `role=ORG_MANAGER&organization_id=B&scope=local` | 同上（明確指定本機關） |
| `role=ORG_MANAGER&organization_id=B&scope=coordinator` | 統籌機關 A 的 ORG_MANAGER（若 B 無統籌機關則空） |
| `role=HR_MANAGER`（無 organization_id） | 跳過不回傳（機關級角色必須限定機關） |
| `role=DB_MANAGER` | 回傳所有 DB_MANAGER（跨機關角色，不受 scope 限制） |
| `role=HR_MANAGER,DB_MANAGER&organization_id=xxx` | 該機關 HR_MANAGER + 所有 DB_MANAGER |

**前端分組呼叫建議：**

| 分組 | 呼叫 |
|------|------|
| 本機關管理員 | `?role=ORG_MANAGER,HR_MANAGER&organization_id={orgId}&scope=local` |
| 統籌機關管理員 | `?role=ORG_MANAGER&organization_id={orgId}&scope=coordinator` |
| 資料庫管理者 | `?role=DB_MANAGER`（不帶 scope） |

**回傳格式：** `ApiResponse<List<UserLookupResponse>>`

```json
{
  "id": "00000000-...",
  "username": "admin",
  "display_name": "系統管理員",
  "organization_id": "00000000-...",
  "organization_name": "臺北市政府資訊局",
  "roles": ["DB_MANAGER", "ORG_MANAGER", "HR_MANAGER"]
}
```

**前端用途：** 審核流程設定中，選擇「指定人員」時的候選人下拉選單。
建議呼叫：`GET /api/users/lookup?role=HR_MANAGER,ORG_MANAGER,DB_MANAGER&organization_id={orgId}&keyword={搜尋文字}`

---

## 五、資料結構

### FlowDetailResponse（審核流程詳情）

```json
{
  "id": "50f73566-...",
  "request_id": "c33375aa-...",
  "request_type": "PERSONNEL_CHANGE",
  "request_type_description": "人員資料異動",
  "organization_id": "00000000-...",
  "organization_name": "臺北市政府資訊局",
  "applicant_id": "00000000-...",
  "applicant_name": null,
  "current_step": 1,
  "total_steps": 2,
  "status": "SUBMITTED",
  "status_description": "已送出",
  "submitted_at": "2026-03-29T19:41:52.712061",
  "completed_at": null,
  "steps": [
    {
      "id": "4fe245f0-...",
      "step_order": 1,
      "approver_id": "00000000-...",
      "approver_name": null,
      "approver_role": null,
      "status": "SUBMITTED",
      "status_description": "已送出",
      "comment": null,
      "action_at": null
    }
  ],
  "snapshot": {
    "entity_type": "PERSONNEL",
    "entity_id": "c33375aa-...",
    "before_data": {
      "name": "許祐銘",
      "phone": "",
      "email": "",
      "position": "分析師",
      "employeeId": "12369"
    },
    "after_data": {
      "name": "許祐銘_修改測試",
      "phone": "0912345678"
    }
  }
}
```

### 欄位說明

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | UUID | 審核流程 ID |
| `request_id` | UUID | 被審核的實體 ID（同 entity_id） |
| `request_type` | string | 申請類型（enum name） |
| `request_type_description` | string | 申請類型描述（中文） |
| `organization_id` | UUID | 機關 ID |
| `organization_name` | string | 機關名稱 |
| `applicant_id` | UUID | 申請人 ID |
| `applicant_name` | string | 申請人名稱 |
| `current_step` | int | 當前待處理步驟序號（1-based，核准後 +1） |
| `total_steps` | int | 總步驟數 |
| `status` | string | 流程狀態 |
| `status_description` | string | 狀態描述（中文） |
| `submitted_at` | datetime | 提交時間 |
| `completed_at` | datetime | 完成時間（進行中為 null） |
| `steps[].status` | string | 個別步驟狀態（使用 ApprovalStatus enum） |
| `steps[].approver_role` | string | 審核人角色（UserRole enum 或 null） |
| `steps[].comment` | string | 退回原因（僅 REJECTED 時有值） |
| `steps[].action_at` | datetime | 審核人操作時間 |
| `snapshot.before_data` | object | 送審當下的實體純量欄位快照（僅含非 null 欄位） |
| `snapshot.after_data` | object | 申請修改的欄位（僅含變更部分，由前端提供） |

### TemplateResponse（模板回應）

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | UUID | 模板 ID |
| `organization_id` | UUID | 機關 ID（null = 系統預設） |
| `organization_name` | string | 機關名稱 |
| `request_type` | string | 申請類型 |
| `request_type_description` | string | 申請類型描述 |
| `is_default` | boolean | 是否系統預設模板 |
| `steps[].approver_type` | string | 審核人類型（enum name） |
| `steps[].approver_type_description` | string | 審核人類型描述 |
| `steps[].approver_id` | UUID | 審核人 ID（UNIT_SUPERVISOR 時為 null） |
| `steps[].approver_name` | string | 審核人名稱 |

---

## 六、錯誤碼總表

| Code | 訊息 | HTTP | 觸發情境 |
|------|------|------|----------|
| E1600 | 審核流程不存在 | 404 | flowId 找不到 |
| E1602 | 無權審核 | 403 | 使用者不是 current_step 的 approver |
| E1603 | 審核狀態無效 | 400 | flow 已結束（APPROVED/REJECTED）時嘗試操作 |
| E1604 | 審核流程模板不存在 | 404 | 模板找不到且無系統預設 |
| E1605 | 該機關已有相同類型的審核流程模板 | 409 | 重複建立 (orgId + requestType) |
| E1606 | 不可刪除系統預設模板 | 400 | 嘗試刪除 is_default=true 的模板 |
| E1607 | 該筆資料已有進行中的審核流程 | 409 | 同一實體已有 SUBMITTED/REVIEWING 的流程 |
| E1608 | 無法解析單位主管 | 400 | 機關無 ictSupervisorType 人員 |
| E1609 | 審核步驟驗證失敗 | 400 | DESIGNATED_USER 未提供 approver_id |

---

## 七、前端開發建議

### 流程設定頁面（機關管理者）

1. 先呼叫 `GET /api/metadata/enums/request-type` 動態取得申請類型清單，再依清單建立卡片，各顯示目前生效的流程
2. 每種類型呼叫 `GET /api/approval-templates/resolved` 取得生效模板
3. 用 `is_default` 判斷：預設流程顯示「系統預設」標記；自訂流程顯示「編輯」「刪除」按鈕
4. 「自訂流程」：呼叫 `POST /api/approval-templates`，步驟可動態新增/移除
5. 「恢復預設」：呼叫 `DELETE /api/approval-templates/{id}` 刪除自訂模板
6. 步驟設定 UI：每步選擇「指定人員」或「單位主管」
7. 選擇「指定人員」時，並行呼叫 3 組 lookup API 載入分組候選人下拉：
   - 本機關管理員：`?role=ORG_MANAGER,HR_MANAGER&organization_id={orgId}&scope=local`
   - 統籌機關管理員：`?role=ORG_MANAGER&organization_id={orgId}&scope=coordinator`
   - 資料庫管理者：`?role=DB_MANAGER`
8. NSelect 以 group option 分組顯示，支援 keyword 即時搜尋（debounce 300ms）
9. 顯示格式：`display_name (organization_name)`
7. **PERMISSION_GRANT** 類型暫不在此模組設定（屬模組 5 範圍）

### 審核操作介面

1. 「待審案件」頁面：呼叫 `GET /api/approvals/pending` 列出待審清單
2. 注意回傳是 **List 非分頁**，前端可自行做前端分頁/篩選
3. 點擊案件進入詳情（modal 或獨立頁面）：呼叫 `GET /api/approvals/{flowId}`
4. 詳情顯示：
   - 修改 diff（比對 `before_data` 和 `after_data`，高亮變更欄位）
   - 審核歷程 timeline（依 steps 繪製）
   - 核准/退回按鈕（僅當前步驟審核人可見）
5. 退回時彈出對話框要求填寫原因

### Diff 顯示注意事項

- `before_data` 為送審當下的實體完整純量欄位快照（僅含非 null 值）
- `after_data` 僅含變更欄位
- 前端遍歷 `after_data` 的 key，從 `before_data` 取對應原始值做比對
- 欄位名為 camelCase（經 Axios interceptor 轉換）

### 審核歷程 Timeline

依 `steps` 陣列繪製，根據 `status` 決定圖示：
- `SUBMITTED`（current step）→ 待處理（藍色 ⏳）
- `SUBMITTED`（future step）→ 待處理（灰色）
- `APPROVED` → 已核准（綠色 ✅）+ 顯示 `action_at`
- `REJECTED` → 已退回（紅色 ✗）+ 顯示 `comment` + `action_at`

---

## 八、API 狀態對照表

| 前端功能 | API | HTTP | 回傳格式 | 狀態 |
|----------|-----|------|----------|------|
| 流程設定 CRUD | `/api/approval-templates` | POST/PUT/DELETE/GET | `ApiResponse<TemplateResponse>` | ✅ 前後端完成 |
| 查詢生效流程 | `/api/approval-templates/resolved` | GET | `ApiResponse<TemplateResponse>` | ✅ 前後端完成 |
| 發起修改申請 | `/api/approvals/submit` | POST | `ApiResponse<FlowDetailResponse>` | ✅ 前後端完成 |
| 核准/退回 | `/api/approvals/{id}/approve` / `reject` | POST | `ApiResponse<FlowDetailResponse>` | ✅ 前後端完成 |
| 待審案件查詢 | `/api/approvals/pending` | GET | `ApiResponse<List<FlowDetailResponse>>` | ✅ 前後端完成 |
| 我的送審查詢 | `/api/approvals/my-submissions` | GET | `ApiResponse<List<FlowDetailResponse>>` | ✅ 前後端完成 |
| 審核詳情查詢 | `/api/approvals/{id}` | GET | `ApiResponse<FlowDetailResponse>` | ✅ 前後端完成 |
| 審核人候選人查詢 | `/api/users/lookup` | GET | `ApiResponse<List<UserLookupResponse>>` | ✅ 前後端完成 |
| 申請類型列舉 | `/api/metadata/enums/request-type` | GET | `ApiResponse<List<EnumOption>>` | ✅ 前後端完成 |
| 審核人類型列舉 | `/api/metadata/enums/approver-type` | GET | `ApiResponse<List<EnumOption>>` | ✅ 前後端完成 |

**所有後端 API 已完成，前端模組 4 已全面完成（2026-03-30）。**
