## 1. 型別與 API 層

- [x] 1.1 新增 `types/training.ts`：定義 TrainingRecord, TrainingFile, CreateRequest, UpdateRequest, SearchParams, ImportResult, TRAINING_TYPE_OPTIONS
- [x] 1.2 新增 `api/training.ts`：封裝 CRUD + 檔案 + Excel import/export endpoints，含 mock data

## 2. 狀態管理

- [x] 2.1 新增 `stores/training.ts`：Pinia store 管理列表/分頁/檔案狀態/年度清單

## 3. 頁面實作

- [x] 3.1 新增 `views/TrainingManagement.vue`：DataTable + 年度/類型/關鍵字 filter bar
- [x] 3.2 實作 CRUD modal（add/edit/view 三種模式）含表單驗證
- [x] 3.3 實作角色權限控制（DB_MANAGER 直接儲存 vs 其他角色走 TRAINING_CHANGE 審核）
- [x] 3.4 實作 PDF 附件管理區塊（上傳/預覽/刪除）
- [x] 3.5 實作 Excel 匯出功能（Blob 下載）
- [x] 3.6 實作 Excel 匯入 modal（上傳 + 結果顯示 + 錯誤明細）

## 4. 路由與導航

- [x] 4.1 修改 `router/index.ts`：新增 `/training` route（roles: ADMIN, MANAGER）
- [x] 4.2 修改 `Sidebar.vue`：新增「職能訓練」選單項（SchoolOutline icon）

## 5. 驗證

- [x] 5.1 `npm run build` 通過（vue-tsc + vite build）
