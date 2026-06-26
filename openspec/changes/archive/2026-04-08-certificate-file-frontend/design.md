# 設計：證照管理前端

## 架構

遵循現有專案模式（Personnel 模組為參考）：

```
types/certificate.ts  → 型別定義
api/certificate.ts    → API 層（apiClient + mock）
stores/certificate.ts → Pinia store（composition API）
views/CertificateManagement.vue → 頁面（SearchFilter + DataTable + Modal）
```

## 型別定義

依據後端 Java DTO：

- `Certificate` — 對應 `CertificateResponse.java`
- `CertificateFile` — 對應 `CertificateFileResponse.java`
- `CertificateCreateRequest` — personnelId (required), certificateType (required), certificateName (required), issuingAuthority?, certificateNumber?, issueDate?, expiryDate?
- `CertificateUpdateRequest` — 全部 optional
- `CertificateSearchParams` — keyword, organizationId, certificateType, page, size, sortBy, sortDir

## 頁面設計

### 列表
- SearchFilter + NCard + DataTable
- 欄位：證照名稱、類型、持有人、編號、到期日、狀態、審核狀態、操作

### Modal 表單
- 新增/編輯/檢視模式
- 人員選擇（NSelect filterable）
- 證照類型選擇（10 種 enum）
- 基本資訊欄位
- 附件管理區塊（僅 edit/view，NDivider 分隔）

### 附件管理
- 檔案列表：名稱、大小、上傳者、時間
- 上傳：NUpload accept=".pdf"，before-upload 驗證 10MB
- 預覽：downloadFile（fetch blob）→ URL.createObjectURL → window.open
- 刪除：dialog.warning 確認

## 權限

- 頁面存取：ADMIN, MANAGER
- 新增/編輯/上傳：所有登入使用者（後端允許 GENERAL_USER）
- 刪除證照/刪除檔案：ADMIN, MANAGER
- 送審：approvalStatus 為 DRAFT 或 REJECTED
