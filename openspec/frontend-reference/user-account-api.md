# 帳號管理模組 — 前端開發參考

## 概述

帳號管理提供使用者帳號 CRUD，僅 `DB_MANAGER` 角色可操作。

Base URL: `/api/users`

所有 API 採 snake_case（Jackson 全域設定）。

---

## 一、API Endpoints

### 建立使用者帳號

```
POST /api/users
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "username": "hr_manager_01",
  "password": "password123",
  "organization_id": "00000000-0000-0000-0000-000000000001",
  "personnel_id": "c33375aa-c12b-4a9b-a934-dee00b9ef777",
  "role_codes": ["HR_MANAGER", "GENERAL_USER"]
}
```

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `username` | string | 是 | 帳號（唯一，最長 100 字元） |
| `password` | string | 是 | 密碼（6-100 字元，後端 BCrypt 儲存） |
| `organization_id` | uuid | 是 | 所屬機關 |
| `personnel_id` | uuid | 否 | 關聯人員（系統管理帳號可不關聯） |
| `role_codes` | string[] | 是 | 角色代碼列表（至少一個） |

**可用角色代碼：**

| role_code | 說明 |
|-----------|------|
| `GENERAL_USER` | 一般使用者 |
| `HR_MANAGER` | 資通人力作業管理者 |
| `ORG_MANAGER` | 機關管理者 |
| `HR_VIEWER` | 資通人力作業檢視者 |
| `DB_MANAGER` | 資料庫管理者 |

**成功回應 (201):**

```json
{
  "success": true,
  "message": "使用者帳號建立成功",
  "data": {
    "id": "a1b2c3d4-...",
    "username": "hr_manager_01",
    "organization_id": "00000000-...",
    "organization_name": "臺北市政府資訊局",
    "personnel_id": "c33375aa-...",
    "personnel_name": "許祐銘",
    "roles": ["GENERAL_USER", "HR_MANAGER"],
    "role_details": [
      { "code": "GENERAL_USER", "name": "一般使用者", "description": "一般使用者" },
      { "code": "HR_MANAGER", "name": "資通人力作業管理者", "description": "資通人力作業管理者" }
    ],
    "status": "ACTIVE",
    "last_login_at": null,
    "created_at": "2026-03-30T00:15:00",
    "updated_at": "2026-03-30T00:15:00"
  }
}
```

**錯誤情境：**

| HTTP | error_code | 說明 |
|------|-----------|------|
| 409 | E1901 | 使用者帳號已存在 |
| 404 | E1300 | 機關不存在 |
| 400 | E1902 | 無效的角色代碼 |

### 查詢使用者帳號列表

```
GET /api/users?keyword=hr&organization_id={orgId}&role=HR_MANAGER&page=0&size=20
Authorization: Bearer {token}
```

| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| `keyword` | string | 否 | 模糊比對 username |
| `organization_id` | uuid | 否 | 篩選機關 |
| `role` | string | 否 | 篩選角色 |
| `page` | int | 否 | 頁碼（預設 0） |
| `size` | int | 否 | 每頁筆數（預設 20） |

**回應：** 分頁的 `UserResponse` 列表。

### 查詢使用者帳號詳情

```
GET /api/users/{id}
Authorization: Bearer {token}
```

### 更新使用者帳號

```
PUT /api/users/{id}
Authorization: Bearer {token}
Content-Type: application/json
```

```json
{
  "password": "newpassword123",
  "organization_id": "00000000-0000-0000-0000-000000000002",
  "personnel_id": "f5c1339a-...",
  "status": "ACTIVE"
}
```

所有欄位選填，不傳則不改。`password` 不傳時保留原密碼。

### 更新使用者角色

```
PUT /api/users/{id}/roles
Authorization: Bearer {token}
Content-Type: application/json
```

```json
{
  "role_codes": ["DB_MANAGER", "ORG_MANAGER"]
}
```

**替換策略：** 傳入完整角色列表，後端清除舊的再插入新的。至少須有一個角色。

### 停用使用者帳號

```
DELETE /api/users/{id}
Authorization: Bearer {token}
```

軟停用（status = INACTIVE），不物理刪除。已停用帳號無法登入。

**錯誤情境：**

| HTTP | error_code | 說明 |
|------|-----------|------|
| 400 | E1005 | 不可停用自己的帳號 |
| 404 | E1900 | 使用者不存在 |

---

## 二、前端開發建議

### 頁面結構

帳號管理頁面（僅 DB_MANAGER 可見的選單項目）：
1. **帳號列表頁** — DataTable + 篩選（keyword、機關下拉、角色下拉）
2. **新增帳號對話框** — 表單：帳號、密碼、機關選擇、人員關聯（選填）、角色多選
3. **編輯帳號對話框** — 表單：密碼（選填）、機關、人員關聯、狀態
4. **角色指派對話框** — 角色多選 checkbox

### 列表欄位建議

| 欄位 | 來源 |
|------|------|
| 帳號 | `username` |
| 姓名 | `personnel_name`（可能為 null） |
| 機關 | `organization_name` |
| 角色 | `roles` 陣列，用 Tag 元件顯示 |
| 狀態 | `status`（ACTIVE/INACTIVE） |
| 最後登入 | `last_login_at` |
| 操作 | 編輯 / 角色指派 / 停用 |

### 角色選項

角色列表可從 metadata API 取得，或硬編碼（角色是固定的 5 種）：
```
GET /api/metadata/enums/user-role
```

### 機關選擇

使用既有的機關搜尋元件或下拉：
```
GET /api/organizations/search?keyword=資訊
```

### 人員關聯

使用人員搜尋下拉（選填）：
```
GET /api/personnel?keyword=許&size=20
```

### 權限控制

```typescript
// 僅 DB_MANAGER 可見此頁面
const canManageUsers = userRoles.includes('DB_MANAGER')
```

路由層加 `meta: { roles: ['DB_MANAGER'] }` 守衛。

---

## 三、API 狀態

| 前端功能 | 依賴的後端 API | 狀態 |
|----------|---------------|------|
| 建立帳號 | `POST /api/users` | ✅ 已完成 |
| 帳號列表 | `GET /api/users` | ✅ 已完成 |
| 帳號詳情 | `GET /api/users/{id}` | ✅ 已完成 |
| 更新帳號 | `PUT /api/users/{id}` | ✅ 已完成 |
| 更新角色 | `PUT /api/users/{id}/roles` | ✅ 已完成 |
| 停用帳號 | `DELETE /api/users/{id}` | ✅ 已完成 |

**所有後端 API 已完成，前端可全面啟動帳號管理模組開發。**
