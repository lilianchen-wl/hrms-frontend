# Tasks: certificate-file-frontend

- [x] 1. 建立 `src/types/certificate.ts` — Certificate, CertificateFile, CreateRequest, UpdateRequest, SearchParams 型別 + CERTIFICATE_TYPE_OPTIONS 常數
- [x] 2. 建立 `src/api/certificate.ts` — 封裝所有 CRUD + 檔案管理 API（含 mock 模式）
- [x] 3. 建立 `src/stores/certificate.ts` — Pinia store（CRUD + file actions + pagination）
- [x] 4. 修改 `src/components/common/StatusTag.vue` — 新增 DRAFT/SUBMITTED/REVIEWING/APPROVED 審核狀態
- [x] 5. 建立 `src/views/CertificateManagement.vue` — 證照管理頁面（列表 + Modal CRUD + 附件管理區塊）
- [x] 6. 修改 `src/router/index.ts` — 新增 /certificates 路由
- [x] 7. 修改 `src/components/layout/Sidebar.vue` — 新增「證照管理」選單項目
- [x] 8. 修正預覽按鈕樣式 — 改為 default 樣式（白底+邊框），避免與背景色混淆
- [x] 9. 修改 `vite.config.ts` — 新增 `/local-storage` proxy，本地開發可預覽 PDF
- [x] 10. 整合後端搜尋 API — SearchParams 新增 keyword/organizationId/certificateType，handleSearch 傳遞 keyword
