## 1. UserManagement.vue — 動態 targetRole

- [x] 1.1 新增 computed `manageableRoles`：根據 `userStore.user.roles` 計算可管理的角色列表（ORG_MANAGER→HR_MANAGER, DB_MANAGER→ORG_MANAGER, 兩者皆有→兩個都可選）
- [x] 1.2 新增 `permissionTargetRole` ref，取代硬編碼的 `'HR_MANAGER'`；Modal 開啟時預設為 `manageableRoles[0]`
- [x] 1.3 修改 `handlePermissionSubmit()`：使用 `permissionTargetRole` 取代硬編碼 `targetRole: 'HR_MANAGER'`
- [x] 1.4 修改 Modal template：當 `manageableRoles` 長度 > 1 時顯示 targetRole 下拉選單（NSelect），否則顯示文字標籤

## 2. UserManagement.vue — 操作欄按鈕整合

- [x] 2.1 DB_MANAGER 操作欄只留「編輯」按鈕，角色指派與啟用/停用整合進編輯 Modal
- [x] 2.2 ORG_MANAGER 操作欄只留「申請角色變更」按鈕
- [x] 2.3 ORG_MANAGER 對 DB_MANAGER 帳號不顯示任何操作按鈕
- [x] 2.4 移除獨立的角色指派 Modal 和停用按鈕

## 3. 放寬目標角色範圍（前後端）

- [x] 3.1 前端：`manageableRoles` 改為除 DB_MANAGER 外的四種角色（ORG_MANAGER、HR_MANAGER、HR_VIEWER、GENERAL_USER），目標角色永遠顯示下拉選單
- [x] 3.2 後端：`ApprovalService.validatePermissionGrantAuthorization()` 簡化為只擋 DB_MANAGER，其他四種都放行
- [x] 3.3 後端：更新測試 `orgManagerGrantOrgManager_shouldThrow` → `orgManagerGrantDbManager_shouldThrow`

## 4. REVOKE 保底機制（後端）

- [x] 4.1 `PermissionApplyService.revokeRole()` 移除角色後若無剩餘角色，自動補上 GENERAL_USER
- [x] 4.2 更新測試：`revokeDbManagerWithOthersRemaining` 加入保底角色的 mock 和驗證

## 5. 驗證

- [x] 5.1 驗證 PendingTasks.vue 現有 PERMISSION entityType 展示邏輯正確
- [x] 5.2 前端 `npm run build` 無 TypeScript 編譯錯誤
- [x] 5.3 後端 `mvn test` 全部通過
