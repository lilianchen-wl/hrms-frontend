## Why

後端已在 Phase 2 實作欄位級權限（FieldAccessService），根據 `field_ui_config` 的 `viewRoles`/`editRoles` 在 API 層過濾動態欄位。但前端雖然 `FieldDefinition` 型別已定義 `viewRoles`/`editRoles`，卻完全沒有使用——所有使用者看到的欄位、可編輯的欄位完全一致，不符合需求規範中「各筆資料依角色設定不同檢視及修改權限」的要求。

前端需配合後端，在 UI 層隱藏無權欄位、禁用無權編輯的欄位，提供一致的使用者體驗。

## What Changes

- 新增 `composables/useFieldPermission.ts`：封裝 viewRoles/editRoles 比對邏輯，判斷當前使用者是否可看/可編輯特定欄位
- 修改 `stores/field.ts`：`visibleFields` 加入 viewRoles 過濾；新增 `editableFields` computed
- 修改 `components/common/DynamicFormItem.vue`：`isFieldDisabled` 加入 editRoles 判斷
- 修改 `components/common/ExportFieldSelector.vue`：欄位選擇清單依 viewRoles 過濾

## Capabilities

### New Capabilities
- `field-role-filter`: 根據使用者後端角色（BackendRole）與欄位的 viewRoles/editRoles 設定，在前端過濾欄位可見性與可編輯性

### Modified Capabilities

## Impact

- `stores/field.ts` — visibleFields 行為改變：無 viewRole 的欄位將被隱藏
- `components/common/DynamicFormItem.vue` — 部分欄位將因 editRoles 變為唯讀
- `components/common/ExportFieldSelector.vue` — 匯出欄位選擇器將過濾無權欄位
- 向後相容：viewRoles/editRoles 為空時行為不變（所有人可見/可編輯）
