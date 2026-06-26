# 證照檔案管理 — 前端接續開發參考

## API Endpoints

Base URL: `/api/certificates`

### 查詢證照列表

```
GET /api/certificates
Authorization: Bearer {token}
```

**查詢參數：**

| 參數 | 類型 | 說明 | 搜尋範圍 |
|------|------|------|---------|
| `keyword` | string | 模糊搜尋 | 持有人姓名 + 員工編號 + 證照名稱 |
| `organization_id` | uuid | 篩選機關 | 持有人所屬機關 |
| `certificate_type` | string | 篩選證照類型 | CISSP、CEH、ISO_27001、PMP、CISA、CISM、AWS、GCP、AZURE、OTHER |
| `page` | int | 頁碼（從 0 開始） | 預設 0 |
| `size` | int | 每頁筆數 | 預設 20 |
| `sort` | string | 排序欄位 | 預設 createdAt,desc |

**範例：**
```
GET /api/certificates?keyword=許&certificate_type=CISSP&page=0&size=20
GET /api/certificates?organization_id=00000000-0000-0000-0000-000000000001
```

**回應 (200)：**
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "id": "uuid",
        "personnel_id": "uuid",
        "personnel_name": "許祐銘",
        "certificate_type": "CISSP",
        "certificate_type_description": "CISSP (Certified Information Systems Security Professional)",
        "certificate_name": "CISSP 認證",
        "issuing_authority": null,
        "certificate_number": null,
        "issue_date": null,
        "expiry_date": null,
        "status": "VALID",
        "status_description": "有效",
        "approval_status": "DRAFT",
        "created_at": "2026-03-29T13:44:03.088959",
        "updated_at": "2026-03-29T13:44:03.088959",
        "days_until_expiry": -1,
        "expiring_soon": false,
        "expired": false
      }
    ],
    "page": 0,
    "size": 20,
    "total_elements": 1,
    "total_pages": 1,
    "first": true,
    "last": true
  }
}
```

### 上傳檔案

```
POST /api/certificates/{id}/files
Content-Type: multipart/form-data
Authorization: Bearer {token}

Body: file (MultipartFile)
```

**限制：**
- 僅允許 PDF 格式（`application/pdf`）
- 單檔上限 10MB

**成功回應 (200)：**
```json
{
  "success": true,
  "message": "檔案上傳成功",
  "data": {
    "id": "uuid",
    "certificate_id": "uuid",
    "original_name": "certificate.pdf",
    "content_type": "application/pdf",
    "file_size": 123456,
    "download_url": "/api/certificates/{certId}/files/{fileId}/download",
    "uploaded_by": "admin",
    "created_at": "2026-03-29T13:44:23.073838"
  }
}
```

**錯誤回應：**
- `400 E1802` — 檔案格式無效（非 PDF）
- `400 E1802` — 檔案大小超過 10MB
- `404` — 證照 ID 不存在

### 列出附件

```
GET /api/certificates/{id}/files
Authorization: Bearer {token}
```

**回應 (200)：**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "certificate_id": "uuid",
      "original_name": "certificate.pdf",
      "content_type": "application/pdf",
      "file_size": 123456,
      "download_url": "/api/certificates/{certId}/files/{fileId}/download",
      "uploaded_by": "admin",
      "created_at": "2026-03-29T13:44:23.073838"
    }
  ]
}
```

### 下載/預覽附件

```
GET /api/certificates/{id}/files/{fileId}/download
Authorization: Bearer {token}
```

**回應 (200)：** 直接回傳 PDF 二進位串流（`Content-Type: application/pdf`）。

**用法：** 前端可直接用 `download_url` 作為 `<iframe src="">` 嵌入預覽，或 `window.open()` 開新分頁預覽/下載。每次請求都會驗證 JWT + 角色權限。

### 刪除附件

```
DELETE /api/certificates/{id}/files/{fileId}
Authorization: Bearer {token}
```

**回應 (200)：**
```json
{
  "success": true,
  "message": "檔案刪除成功"
}
```

**權限：** 需 HR_MANAGER / ORG_MANAGER / DB_MANAGER 角色。

## 前端實作建議

### 證照詳情頁 — 附件區塊

1. 進入證照詳情時呼叫 `GET /{id}/files` 取得附件列表
2. 顯示檔案名稱、大小、上傳者、上傳時間
3. 點擊檔案 → 用 `download_url` 開新分頁預覽 PDF（`window.open(download_url)`）
4. 刪除按鈕 → 呼叫 `DELETE /{id}/files/{fileId}`

### 上傳元件

1. 使用 `<input type="file" accept=".pdf">` 限制選擇 PDF
2. 前端也驗證檔案大小 <= 10MB（後端也會驗，雙重保障）
3. 上傳使用 `FormData` + `fetch`/`axios` POST multipart
4. 上傳成功後刷新附件列表

### 下載 URL 注意事項

- `download_url` 是後端 proxy endpoint（如 `/api/certificates/{id}/files/{fileId}/download`），非直連 GCS
- 每次請求都需帶 JWT token（Authorization header），用 `window.open()` 開新分頁時需注意 cookie-based auth 或用 blob URL
- 建議做法：用 `fetch` + `Authorization` header 取得 blob，再用 `URL.createObjectURL(blob)` 預覽或下載

## 待前端實作的需求規範項目

| 項目 | 需求來源 | 說明 |
|------|---------|------|
| 檔案總管選擇上傳 | 表1 項次5 | 基本 `<input type="file">` |
| QR-Code 掃描上傳 | 表1 項次5 | 行動裝置掃描螢幕 QR-Code，拍照或選照片上傳 |
| 上傳前畫面裁切 | 表1 項次5 | 上傳前提供裁切功能 |
