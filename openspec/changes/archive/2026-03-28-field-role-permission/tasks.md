## 1. 核心 — useFieldPermission composable

- [x] 1.1 新增 `src/composables/useFieldPermission.ts`，實作 `canView(field)` 和 `canEdit(field)` 方法：從 `useUserStore()` 取得 `user.roles`（`BackendRole[]`），將欄位的 `viewRoles`/`editRoles`（逗號分隔字串）拆分比對，空值 = 全員可存取
- [x] 1.2 導出 `parseRoles(rolesStr)` 工具函式至 `types/field.ts`，將逗號分隔字串解析為 `BackendRole[]`，供 composable 和其他需要的地方使用

## 2. Field Store 整合

- [x] 2.1 修改 `stores/field.ts` 的 `visibleFields` computed：加入 `canView(field)` 過濾條件，確保 `fieldsByCategory`、`staticFields`、`dynamicFields`、`requiredFields` 等下游 computed 自動生效
- [x] 2.2 在 `stores/field.ts` 新增 `editableFields` computed（`visibleFields` 中 `canEdit` 為 true 的欄位），供需要判斷可編輯欄位清單的場景使用

## 3. DynamicFormItem 整合

- [x] 3.1 修改 `components/common/DynamicFormItem.vue` 的 `isFieldDisabled` computed：加入 `!canEdit(field)` 條件，使無 editRole 的欄位自動變為唯讀

## 4. ExportFieldSelector 整合

- [x] 4.1 修改 `components/common/ExportFieldSelector.vue`：在 `fieldsByCategory` computed 中加入 `canView` 過濾，或由呼叫端（Personnel.vue / OrganizationManagement.vue）傳入已過濾的 fields — 因為 field store 的 `visibleFields` 已過濾，確認呼叫端傳入的是 `visibleFields` 即可
