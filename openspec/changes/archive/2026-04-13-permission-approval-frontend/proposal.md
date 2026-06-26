## Why

後端權限審核 API（PERMISSION_GRANT）已完成，但前端尚無對應 UI。ORG_MANAGER 目前無法自行發起 HR_MANAGER 角色授予/移除申請，必須請 DB_MANAGER 透過帳號管理頁面直接操作。需要前端審核 UI 讓權限變更走審核流程。

## What Changes

- 在 UserManagement.vue 新增「申請權限變更」操作按鈕，讓 ORG_MANAGER 可對所屬機關使用者發起 HR_MANAGER 授予/移除申請，DB_MANAGER 可發起 ORG_MANAGER 授予/移除申請
- 新增權限變更申請表單 Modal：選擇動作（授予/移除）與目標角色，呼叫 `POST /api/approvals/submit` 送出 PERMISSION_GRANT 類型審核
- 擴充 PendingTasks.vue：正確渲染 PERMISSION_GRANT 類型的審核項目，顯示權限變更的 beforeData（當前角色列表）與 afterData（action + targetRole）差異
- 新增 PermissionDiffView 元件：專門展示權限變更的 before/after 差異（取代通用 DataDiffView）

## Capabilities

### New Capabilities
- `permission-approval-ui`: 權限審核申請與展示 UI——包含申請表單、審核列表中的權限變更項目渲染、權限差異展示元件

### Modified Capabilities

## Impact

- **Views**: UserManagement.vue（新增申請按鈕與 Modal）、PendingTasks.vue（PERMISSION_GRANT 渲染）
- **Components**: 新增 PermissionDiffView.vue
- **Types**: 擴充 approval.ts 類型定義（PERMISSION_GRANT 相關型別）
- **Stores/API**: 複用現有 approval store/api，無需新增
