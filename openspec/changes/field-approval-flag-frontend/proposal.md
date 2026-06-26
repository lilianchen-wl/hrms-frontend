## Why

後端 `field_definitions` 即將新增 `requiresApproval` 屬性（見後端 change `field-approval-flag`）。前端需要：
1. 在人員欄位管理頁面提供「是否需審核」的 toggle
2. 在人員編輯頁面依 `requiresApproval` 動態判斷：若變更欄位全為免審，改呼叫 PUT 直接儲存；否則維持送審行為

目的是讓非 DB_MANAGER 修改「不需審核」欄位時能直接存檔，免去不必要的審核負擔。

## What Changes

- 欄位管理頁面（人員 tab）：新增「是否需審核」NSwitch，位於「可編輯」之後；新增模式下預設 checked（true）
- 欄位管理頁面（機關 tab）：**不顯示**此 toggle（機關編輯目前無審核流程，避免使用者誤設）
- `FieldDefinition` type 新增 `requiresApproval: boolean`
- `field` Pinia store / API 模組：create / update 請求攜帶 `requiresApproval`
- `Personnel.vue` 送出邏輯調整：
  - DB_MANAGER：維持直接 PUT
  - 其他角色：計算 diff → 根據欄位層 `requiresApproval` 判斷
    - diff 中任一欄位 `requiresApproval=true` → 整包送審（現行行為）
    - diff 中所有欄位 `requiresApproval=false` → 直接 PUT
- Personnel 編輯畫面載入時預取 `GET /api/fields/table/personnel` 以取得每個欄位的 `requiresApproval`

## Capabilities

### New Capabilities
- `field-approval-flag-ui`: 欄位管理支援 requiresApproval toggle（僅人員 tab），Personnel 編輯分流依欄位屬性決定

### Modified Capabilities
- `field-management`: 新增 requiresApproval 表單欄位
- `role-based-edit`（data-review-frontend 所建立）: Personnel 送出時改為 per-field 判斷直存 vs 送審

## Impact

- **修改檔案**：
  - `src/types/field.ts`：FieldDefinition 新增 `requiresApproval`
  - `src/views/FieldManagement.vue`：新增表單欄位 + 表格欄位，限定 personnel tab
  - `src/stores/field.ts`：state/CRUD 攜帶 `requiresApproval`
  - `src/api/field.ts`：DTO 型別調整
  - `src/views/Personnel.vue`：送出邏輯改為 per-field 判斷
- **預期後端相容性**：後端會先在 `field-approval-flag` change 上線，遷移後現有欄位皆為 true → 前端預設行為和現在相同
- **邊界情況**：若送出時某欄位查不到對應 FieldDefinition，前端保守視為 `requiresApproval=true`（與後端一致）
