## ADDED Requirements

### Requirement: Dashboard panels by backend role

系統 SHALL 依登入者的後端角色於 `Dashboard.vue` 呈現下列面板組合。面板識別碼:
- `stats`:4 張統計卡(總人數、訓練完成率、待審核、證照逾期)
- `ictStaffByOrg`:機關 IT 人員人數表(三類別細分)
- `departmentDistribution`:部門人員分布(HR_MANAGER/HR_VIEWER/DB_MANAGER → 機關分布;ORG_MANAGER → 職稱分布)
- `trainingCompletionByOrg`:分機關訓練完成率(後端回傳已排序之 bottom 10)
- `trainingTrends`:近 6 個月訓練趨勢折/長條圖
- `pendingItemsCount`:待審核事項計數(突顯數字)
- `pendingItems`:待審核事項明細表
- `expiredCertificates`:證照逾期明細表

角色 × 面板對應:

| 面板 | HR_MANAGER | ORG_MANAGER | HR_VIEWER | DB_MANAGER |
| --- | --- | --- | --- | --- |
| `stats` | ✓ | ✓ | ✓ | ✓ |
| `ictStaffByOrg` | ✓ | ✓ | ✓ | ✓ |
| `departmentDistribution` | ✓ | ✓ | ✓ | ✓ |
| `trainingCompletionByOrg` | ✓ | ✓ | ✓ | ✓ |
| `expiredCertificates` | ✓ | ✓ | ✓ | ✗ |
| `trainingTrends` | ✓ | ✓ | ✗ | ✓ |
| `pendingItemsCount` | ✓ | ✓ | ✗ | ✓ |
| `pendingItems` | ✓ | ✓ | ✗ | ✓ |

#### Scenario: HR_MANAGER 看到全部 8 個面板

- **WHEN** `useUserStore().backendRole.value === 'HR_MANAGER'` 的使用者進入 `/` 路由
- **THEN** 頁面 MUST 依序呈現 8 個面板(stats → ictStaffByOrg → trainingCompletionByOrg → departmentDistribution → trainingTrends → pendingItemsCount → pendingItems → expiredCertificates)

#### Scenario: HR_VIEWER 不呈現 trainingTrends / pendingItems / pendingItemsCount

- **WHEN** `backendRole.value === 'HR_VIEWER'` 的使用者進入儀表板
- **THEN** 頁面 MUST 不渲染 `trainingTrends`、`pendingItemsCount`、`pendingItems` 三個面板,且 MUST 不對其對應後端端點發出 HTTP 請求

#### Scenario: DB_MANAGER 不呈現 expiredCertificates

- **WHEN** `backendRole.value === 'DB_MANAGER'` 的使用者進入儀表板
- **THEN** 頁面 MUST 不渲染 `expiredCertificates` 面板,且 MUST 不對 `/dashboard/expired-certificates` 發出請求

#### Scenario: GENERAL_USER 看不到儀表板內容

- **WHEN** `backendRole.value === 'GENERAL_USER'` 的使用者進入儀表板
- **THEN** 頁面 MUST 顯示提示文字(例如「您目前的角色無法檢視儀表板」),且 MUST 不對任何儀表板端點發出請求

### Requirement: backendRole computed is derived with backend priority

`useUserStore` MUST 提供 `backendRole: ComputedRef<BackendUserRole>`,依下列優先序從 `user.roles` 取第一個匹配角色:`DB_MANAGER` → `HR_MANAGER` → `ORG_MANAGER` → `HR_VIEWER` → `GENERAL_USER`。與後端 `CustomUserDetails.getCurrentRole()` 邏輯一致。

#### Scenario: 多重角色時以優先序選 DB_MANAGER

- **WHEN** `user.roles = ['HR_MANAGER', 'DB_MANAGER']`
- **THEN** `backendRole.value` MUST 為 `'DB_MANAGER'`

#### Scenario: 無匹配角色時回 GENERAL_USER

- **WHEN** `user` 為 `null` 或 `user.roles = []`
- **THEN** `backendRole.value` MUST 為 `'GENERAL_USER'`

### Requirement: API wrappers for new dashboard endpoints

`src/api/dashboard.ts` MUST 提供下列方法,全部 honor `USE_MOCK` 切換並回傳後端 `ApiResponse<T>.data`:

- `getIctStaffByOrganization(): Promise<IctStaffCountByOrganization[]>`
- `getTrainingCompletionByOrganization(params?: { year?: number; sort?: 'ASC' | 'DESC'; limit?: number }): Promise<TrainingCompletionByOrganization[]>`
- `getExpiredCertificates(): Promise<ExpiredCertificateDetail[]>`
- `getPendingItemsCount(): Promise<PendingItemsCount>`

#### Scenario: getTrainingCompletionByOrganization 正確組 query string

- **WHEN** 呼叫 `getTrainingCompletionByOrganization({ year: 2026, sort: 'ASC', limit: 5 })`
- **THEN** 送出的 HTTP 請求 URL MUST 包含 `year=2026`、`sort=ASC`、`limit=5` 三個 query params

#### Scenario: USE_MOCK 啟用時不呼叫 axios

- **WHEN** `USE_MOCK === true`,呼叫 `getIctStaffByOrganization()`
- **THEN** 回傳 MUST 來自 `mock/dashboard.ts` 之 getter,不發出 HTTP 請求

### Requirement: TrainingCompletionBarChart defaults to bottom 10 sort ASC

`<TrainingCompletionBarChart>` 元件 MUST 預設呼叫 API 時 `sort='ASC'`、`limit=10`,並以橫條圖(`Bar` 橫向)呈現每機關的 `completionRate`。

#### Scenario: 預設呈現後 10 名

- **WHEN** 元件掛載,無傳入 `sort`/`limit` props
- **THEN** 元件 MUST 以 `sort='ASC'`、`limit=10` 呼叫 `getTrainingCompletionByOrganization`,並依回傳順序顯示 bar

### Requirement: ExpiredCertificatesTable shows daysOverdue and respects backend order

`<ExpiredCertificatesTable>` 元件 MUST 以表格顯示欄位:`personnelName`、`organizationName`、`certificateType`、`expiryDate`(YYYY-MM-DD)、`daysOverdue`(整數,顯示為「X 天」)。表格 MUST 保留後端回傳順序(依 `daysOverdue` 降冪),不得在前端重排。

#### Scenario: 顯示逾期天數

- **WHEN** API 回傳 `{ expiryDate: '2026-03-15', daysOverdue: 37, ... }`
- **THEN** 對應 cell 顯示 `37 天`(或等效本地化字串)

### Requirement: IctStaffByOrgTable breaks down three ICT categories

`<IctStaffByOrgTable>` 元件 MUST 以表格顯示欄位:`organizationName`、`ictSupervisorCount`、`ictBusinessStaffCount`、`securitySpecialistCount`、`totalCount`,欄位表頭使用中文(資訊主管、資訊業務、資通安全專職、合計)。

#### Scenario: ORG_MANAGER 呈現單列

- **WHEN** `backendRole === 'ORG_MANAGER'`,API 回傳僅含自身機關一筆
- **THEN** 表格 MUST 僅顯示該筆資料且不呈現「合計/總計」彙總列
