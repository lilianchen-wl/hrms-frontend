## ADDED Requirements

### Requirement: 欄位管理人員 tab 顯示「是否需審核」toggle

當 `FieldManagement.vue` 的 `tableName` 為 `personnel` 時，新增/編輯欄位的表單 SHALL 顯示「是否需審核」NSwitch，位於「可編輯」之後。

#### Scenario: 新增人員欄位時預設 checked
- **WHEN** 使用者在人員欄位管理點擊「新增欄位」
- **THEN** 表單中「是否需審核」NSwitch SHALL 預設為 checked (true)

#### Scenario: 編輯人員欄位時讀入現值
- **WHEN** 使用者點擊表格中某人員欄位的「編輯」按鈕
- **THEN** 「是否需審核」NSwitch SHALL 反映該 FieldDefinition 目前的 `requiresApproval` 值

#### Scenario: 儲存時送至後端
- **WHEN** 使用者送出新增或編輯表單
- **THEN** 呼叫後端 `POST /api/fields` 或 `PUT /api/fields/{id}` 時 SHALL 攜帶 `requiresApproval` 欄位

#### Scenario: 機關 tab 不顯示此 toggle
- **WHEN** `FieldManagement.vue` 的 `tableName` 為 `organizations`
- **THEN** 新增/編輯表單 SHALL 不顯示「是否需審核」欄位
- **THEN** 表格也 SHALL 不顯示相對應的欄位

#### Scenario: 人員 tab 表格顯示欄位
- **WHEN** 使用者進入人員欄位管理
- **THEN** 欄位清單的 DataTable SHALL 顯示「是否需審核」欄（以 Tag 標示 是/否）

---

### Requirement: Personnel 編輯依 requiresApproval 分流送出

`Personnel.vue` 的編輯儲存 SHALL 依變更欄位的 `requiresApproval` 屬性決定走直接 PUT 或送審流程。

#### Scenario: DB_MANAGER 一律直接儲存
- **WHEN** 具備 DB_MANAGER 角色的使用者送出人員編輯
- **THEN** 系統 SHALL 呼叫 `PUT /api/personnel/{id}`，不論變更欄位的 requiresApproval 設定

#### Scenario: 非 DB_MANAGER 變更全為免審欄位 → 直接儲存
- **GIVEN** 使用者為非 DB_MANAGER，且本次 diff 中所有欄位的 `requiresApproval=false`
- **WHEN** 使用者點擊儲存
- **THEN** 系統 SHALL 呼叫 `PUT /api/personnel/{id}` 直接儲存
- **THEN** SHALL 不呼叫 `POST /api/approvals/submit`

#### Scenario: 非 DB_MANAGER 變更含需審核欄位 → 整包送審
- **GIVEN** 使用者為非 DB_MANAGER，且 diff 中至少一個欄位 `requiresApproval=true`
- **WHEN** 使用者點擊儲存
- **THEN** 系統 SHALL 呼叫 `POST /api/approvals/submit` 送出整個 diff
- **THEN** SHALL 不拆分為兩段式儲存

#### Scenario: extraData 內欄位依 key 獨立判斷
- **GIVEN** `extraData.nickname` 為免審、`extraData.emergencyContact` 為需審核
- **WHEN** 使用者同時改這兩個 extraData key
- **THEN** 系統 SHALL 整包送審（因為混合 case 依前一 scenario）

#### Scenario: 未註冊欄位保守視為需審核
- **GIVEN** 某變更 key 在 `fieldStore.requiresApprovalMap` 查無對應
- **WHEN** 判斷是否需送審
- **THEN** 系統 SHALL 視該 key 為 `requiresApproval=true`（保守）

#### Scenario: 後端拒絕直接儲存時顯示錯誤
- **GIVEN** 前端判斷可以直接儲存並送出 PUT
- **WHEN** 後端回 `DIRECT_EDIT_NOT_ALLOWED` 錯誤
- **THEN** 系統 SHALL 顯示訊息「此次變更包含需審核欄位，請改由送審提交」
- **THEN** SHALL 不自動轉送審（使用者需自行重新送出）
