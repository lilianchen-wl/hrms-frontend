## Why

後端訓練紀錄 API（CRUD + 檔案管理 + 列表篩選 + Excel 匯入匯出）已完成，但前端尚未有對應的訓練管理頁面。交接文件要求提供訓練紀錄 CRUD、檔案上傳、匯入匯出 Excel 的完整前端功能。

## What Changes

- 新增 `TrainingManagement.vue` 頁面：訓練紀錄列表（含年度/類型/關鍵字篩選）+ CRUD modal + PDF 附件管理 + Excel 匯出/匯入 modal
- 新增 `types/training.ts`：TrainingRecord / TrainingFile / SearchParams / ImportResult 型別定義
- 新增 `api/training.ts`：封裝 `/api/training-records` 所有 endpoints（CRUD + 檔案 + Excel）含 mock data
- 新增 `stores/training.ts`：Pinia store 管理列表/分頁/檔案狀態
- 修改 `router/index.ts`：新增 `/training` route
- 修改 `Sidebar.vue`：新增「職能訓練」選單項（SchoolOutline icon）
- DB_MANAGER 可直接編輯，其他角色走 TRAINING_CHANGE 審核

## Capabilities

### New Capabilities
- `training-management-ui`: 職能訓練前端管理頁面（CRUD + 檔案上傳 + Excel 匯入匯出 + 審核送出）

### Modified Capabilities

## Impact

- 新增：`TrainingManagement.vue`、`types/training.ts`、`api/training.ts`、`stores/training.ts`
- 修改：`router/index.ts`、`components/layout/Sidebar.vue`
- 依賴後端：`GET/POST/PUT/DELETE /api/training-records`、`GET/POST/DELETE /files`、`GET /export`、`POST /import`
