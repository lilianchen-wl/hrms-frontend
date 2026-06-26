## ADDED Requirements

### Requirement: 權限申請 Modal 支援動態 targetRole
UserManagement.vue 的權限申請 Modal SHALL 根據當前使用者角色動態決定可選的 targetRole 選項。ORG_MANAGER 可選 HR_MANAGER，DB_MANAGER 可選 ORG_MANAGER，同時擁有兩者可選兩個角色。targetRole 不再硬編碼。

#### Scenario: ORG_MANAGER 申請 HR_MANAGER 授予
- **WHEN** 當前使用者為 ORG_MANAGER，點擊使用者列表中的「申請角色變更」按鈕
- **THEN** Modal 顯示目標角色為 HR_MANAGER，可選擇動作（授予/移除），送出後呼叫 `POST /api/approvals/submit` 並帶 `targetRole: "HR_MANAGER"`

#### Scenario: DB_MANAGER 申請 ORG_MANAGER 授予
- **WHEN** 當前使用者為 DB_MANAGER，點擊使用者列表中的「申請角色變更」按鈕
- **THEN** Modal 顯示目標角色為 ORG_MANAGER，可選擇動作（授予/移除），送出後呼叫 `POST /api/approvals/submit` 並帶 `targetRole: "ORG_MANAGER"`

#### Scenario: 同時擁有 DB_MANAGER 和 ORG_MANAGER
- **WHEN** 當前使用者同時擁有 DB_MANAGER 和 ORG_MANAGER 角色
- **THEN** Modal 顯示 targetRole 下拉選單，可選 HR_MANAGER 或 ORG_MANAGER

### Requirement: DB_MANAGER 可見「申請角色變更」按鈕
UserManagement.vue 的使用者列表操作欄 SHALL 在使用者為 ORG_MANAGER 或 DB_MANAGER 時顯示「申請角色變更」按鈕。DB_MANAGER 的直接「角色」指派按鈕維持不變。

#### Scenario: DB_MANAGER 看到兩個按鈕
- **WHEN** 當前使用者為 DB_MANAGER
- **THEN** 使用者列表操作欄同時顯示「角色」（直接指派）和「申請角色變更」（走審核）按鈕

#### Scenario: ORG_MANAGER 只看到申請按鈕
- **WHEN** 當前使用者為 ORG_MANAGER 且非 DB_MANAGER
- **THEN** 使用者列表操作欄僅顯示「申請角色變更」按鈕，不顯示直接「角色」指派按鈕

### Requirement: PendingTasks 正確展示 PERMISSION_GRANT 審核項目
PendingTasks.vue 的審核詳情 Modal SHALL 在 entityType 為 PERMISSION 時，以 NDescriptions 展示目標使用者、操作（授予/移除）、目標角色（中文標籤）、現有角色列表。

#### Scenario: 審核人查看權限變更詳情
- **WHEN** 審核人在待審核列表點擊「查看」一筆 PERMISSION_GRANT 審核案件
- **THEN** 詳情 Modal 顯示目標使用者名稱、操作類型（授予/移除）、目標角色中文標籤、使用者當前角色列表，而非通用的 DataDiffView
