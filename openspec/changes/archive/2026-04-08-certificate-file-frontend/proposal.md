# 證照管理前端功能

## 問題

後端已完成證照 CRUD API 與檔案管理 API（上傳/預覽/刪除），但前端完全沒有證照管理頁面。目前僅有 Personnel 類型中的 `certificateCount` 欄位和 MyProfile 的空白 tab。

## 目標

實作完整的證照管理前端功能，包含：
- 證照 CRUD 頁面（列表 + 新增/編輯/檢視 Modal）
- 附件檔案管理（PDF 上傳、blob 下載預覽、刪除）
- 路由與側邊欄整合
- 權限控制

## 後端 API

### 證照 CRUD
- `GET /api/certificates` — 列表（分頁）
- `GET /api/certificates/{id}` — 單筆詳情
- `POST /api/certificates` — 新增
- `PUT /api/certificates/{id}` — 更新
- `DELETE /api/certificates/{id}` — 刪除
- `POST /api/certificates/{id}/submit` — 送出審核
- `GET /api/certificates/expiring?days=N` — 即將到期
- `GET /api/certificates/expired` — 已過期

### 檔案管理
- `POST /api/certificates/{id}/files` — 上傳 PDF（僅 PDF，10MB 上限）
- `GET /api/certificates/{id}/files` — 列出附件
- `GET /api/certificates/{id}/files/{fileId}/download` — 下載/預覽附件（PDF binary stream）
- `DELETE /api/certificates/{id}/files/{fileId}` — 刪除附件

## 範圍排除

- QR-Code 掃描上傳
- 行動裝置拍照上傳
- 上傳前圖片裁切
