## Context

現有前端架構：
- `stores/user.ts`：`user.value.roles` 為 `BackendRole[]`（`DB_MANAGER`/`HR_MANAGER`/`ORG_MANAGER`/`HR_VIEWER`/`GENERAL_USER`）
- `stores/field.ts`：`visibleFields` 只看 `isVisible && status === 'ACTIVE'`，不看 viewRoles
- `types/field.ts`：`FieldDefinition` 已有 `viewRoles?: string` 和 `editRoles?: string`（逗號分隔）
- `DynamicFormItem.vue`：`isFieldDisabled` 只看 `isEditable`，不看 editRoles
- `ExportFieldSelector.vue`：接收 `fields` prop，未做角色過濾
- 後端 API 已依角色過濾 `extraData`，但固定欄位仍會回傳——前端需隱藏

## Goals / Non-Goals

**Goals:**
- 前端依 viewRoles 隱藏無權檢視的欄位（固定欄位 + 動態欄位）
- 前端依 editRoles 將無權編輯的欄位設為唯讀
- 匯出欄位選擇器過濾無 viewRole 的欄位
- 向後相容：viewRoles/editRoles 為空 → 所有人可存取

**Non-Goals:**
- 前端做資料層過濾（後端已處理 extraData）
- 角色管理 UI（屬獨立模組）
- 固定欄位的資料隱藏（後端不移除固定 Java field，前端僅 UI 隱藏）

## Decisions

### Decision 1：用 composable 封裝角色比對邏輯

**選擇：** 新增 `useFieldPermission()` composable，提供 `canView(field)` 和 `canEdit(field)` 方法。
**替代方案：** 直接在 field store 內寫邏輯。
**理由：** Composable 可在 store、component、ExportFieldSelector 各處複用，且保持 field store 職責單一。composable 內部取 `useUserStore()` 的 `user.roles`，不需外部傳入。

### Decision 2：在 field store 的 computed 中統一過濾

**選擇：** `visibleFields` 加入 `canView` 過濾，所有依賴 `visibleFields` 的下游（fieldsByCategory、staticFields、dynamicFields、requiredFields、buildValidationRules、buildInitialFormData）自動生效。
**理由：** 改一處，全局生效。不需逐一修改每個使用 visibleFields 的 component。

### Decision 3：editRoles 判斷放在 DynamicFormItem

**選擇：** 在 `DynamicFormItem.vue` 的 `isFieldDisabled` 加入 `!canEdit(field)` 條件。
**替代方案：** 在 field store 新增 `editableFields` 讓外部判斷。
**理由：** DynamicFormItem 已是欄位可編輯性的唯一控制點，在此加判斷最自然。同時在 store 新增 `editableFields` computed 供其他需要的地方使用。

## Risks / Trade-offs

- **[store 內取 user store]** → field store 依賴 user store，有 Pinia store 交叉依賴。Mitigation：Pinia 支援 store 間互相引用，且是同一 app context 內；用 composable 包裝降低直接耦合。
- **[viewRoles 為空欄位無法區分「全員可見」vs「尚未設定」]** → 與後端一致，空值 = 全員可見。若未來需要「僅管理員可見」，需在 field_ui_config 明確設定 viewRoles。
