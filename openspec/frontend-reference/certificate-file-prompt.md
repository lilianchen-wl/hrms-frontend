# 證照檔案管理前端開發 — Session Prompt

將以下內容貼到前端專案的 Claude Code session 中：

---

## Prompt

請根據 `openspec/frontend-reference/certificate-file-api.md` 實作證照檔案管理的前端功能。

### 背景

後端已完成證照附件檔案管理 API：
- `POST /api/certificates/{id}/files` — 上傳 PDF（僅限 PDF，10MB 上限）
- `GET /api/certificates/{id}/files` — 列出附件
- `GET /api/certificates/{id}/files/{fileId}/download` — 下載/預覽附件（PDF binary stream）
- `DELETE /api/certificates/{id}/files/{fileId}` — 刪除附件

API 規格詳見 `openspec/frontend-reference/certificate-file-api.md`。

### 需要實作的項目

1. **`src/api/certificate.ts`** — 新增，封裝證照 CRUD + 檔案管理 API 呼叫（目前前端沒有證照 API 檔案）
2. **證照管理頁面** — 新增 `src/views/CertificateManagement.vue`，參考現有 `Personnel.vue` 的表格 + 詳情模式
3. **證照詳情中的附件區塊** — 在證照詳情表單中新增「附件管理」區塊：
   - 顯示已上傳附件列表（檔名、大小、上傳者、時間）
   - 上傳按鈕（`<input type="file" accept=".pdf">`，前端也驗證 10MB）
   - 點擊檔案 → fetch blob + Authorization header → URL.createObjectURL → 新分頁預覽 PDF
   - 刪除按鈕（確認後刪除）
4. **路由** — 在 `src/router/index.ts` 新增 `/certificates` 路由
5. **側邊欄** — 在導航選單中加入「證照管理」入口

### 設計參考

- 使用 Naive UI 元件（與現有專案一致）
- 上傳使用 `n-upload` 元件，限制 `.pdf`、10MB
- 附件列表使用 `n-data-table` 或簡單的 `n-list`
- 預覽 PDF：用 `fetch` + Authorization header 取 blob，`URL.createObjectURL(blob)` 開新分頁
- 刪除前顯示 `n-modal` 或 `dialog.warning` 確認
- 權限控制：上傳/刪除按鈕依使用者角色顯示（參考 `useUserStore` 的 `isAdmin`/`isManager`）

### 不需要做的

- QR-Code 掃描、行動裝置拍照、裁切功能（需求規範有要求但本次 skip）
- 後端 API 修改（已完成）

### 開發流程建議

使用 `/opsx:propose certificate-file-frontend` 建立 OpenSpec change，然後 `/opsx:apply` 實作。
