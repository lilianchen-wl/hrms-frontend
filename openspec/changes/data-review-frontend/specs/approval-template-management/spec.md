## ADDED Requirements

### Requirement: 審核流程模板設定頁面存取控制
系統 SHALL 僅允許 ADMIN 角色（DB_MANAGER、ORG_MANAGER）存取審核流程模板設定頁面。

#### Scenario: ADMIN 角色存取模板設定頁面
- **WHEN** 具有 ADMIN 角色的使用者導航至 `/approval-templates`
- **THEN** 系統顯示審核流程模板設定頁面

#### Scenario: 非 ADMIN 角色被拒絕存取
- **WHEN** 不具有 ADMIN 角色的使用者嘗試導航至 `/approval-templates`
- **THEN** 系統將使用者導向儀表板頁面

---

### Requirement: 顯示各類型生效中的審核流程
頁面 SHALL 顯示 3 種 RequestType（PERSONNEL_UPDATE、CERTIFICATE_ADD、TRAINING_ADD）各自生效中的審核流程模板，每種類型一張卡片。

#### Scenario: 載入中顯示 skeleton
- **WHEN** 頁面開始載入
- **THEN** 顯示 3 張 skeleton 卡片佔位

#### Scenario: 載入生效中的流程模板
- **WHEN** 頁面載入完成
- **THEN** 系統針對每種 RequestType 呼叫 `GET /api/approval-templates/resolved` 取得生效模板
- **THEN** 每張 NCard 以 `title` slot 顯示類型名稱，`header-extra` slot 顯示狀態 NTag badge
- **THEN** 卡片內容顯示步驟有序列表（序號 + 審核人類型 + 審核人名稱），操作按鈕放 `action` slot 右對齊
- **THEN** 3 張卡片以 `grid grid-cols-1 lg:grid-cols-3 gap-4` 排列

#### Scenario: 生效模板為系統預設
- **WHEN** 模板的 `isDefault` 為 `true`
- **THEN** 卡片 `header-extra` 顯示「系統預設」NTag badge（type="info"）
- **THEN** 不顯示「編輯」和「刪除」按鈕，僅顯示「自訂流程」按鈕

#### Scenario: 生效模板為自訂流程
- **WHEN** 模板的 `isDefault` 為 `false`
- **THEN** 卡片 `header-extra` 顯示「自訂」NTag badge（type="success"）
- **THEN** 卡片顯示「編輯」和「恢復預設」按鈕

---

### Requirement: 建立自訂審核流程模板
使用者 SHALL 能為指定類型建立自訂審核流程模板，包含動態步驟設定。

#### Scenario: 開啟建立模板表單
- **WHEN** 使用者點擊某類型卡片的「自訂流程」按鈕
- **THEN** 系統開啟 Modal 表單，預設一個空步驟

#### Scenario: 拖拉排序步驟
- **WHEN** 使用者拖拉步驟左側的拖拉手柄（≡）
- **THEN** 步驟可上下移動重新排序，序號自動依陣列 index 重新計算

#### Scenario: 新增審核步驟
- **WHEN** 使用者在 Modal 中點擊「+ 新增步驟」
- **THEN** 系統新增一個步驟卡片，預設類型為「單位主管」

#### Scenario: 刪除步驟（最少保留一步）
- **WHEN** 步驟列表僅剩 1 筆時
- **THEN** 該步驟的刪除按鈕 SHALL 被禁用

#### Scenario: 選擇指定人員類型
- **WHEN** 使用者將步驟的審核人類型選為「指定人員」
- **THEN** 步驟卡片展開設定區，顯示兩個欄位：
  - 「候選範圍」下拉：全部 / 本機關管理員 / 統籌機關管理員 / 資料庫管理者
  - 「審核人員」下拉：依候選範圍呼叫 `GET /api/users/lookup` 載入候選人，支援 keyword 即時搜尋（debounce 300ms）

#### Scenario: 切換候選範圍
- **WHEN** 使用者變更某步驟的「候選範圍」
- **THEN** 系統清空該步驟已選審核人，重新呼叫 lookup API 載入新範圍的候選人
- **THEN** 各步驟的候選範圍與候選人選項互相獨立

#### Scenario: 候選範圍對應的 API 呼叫
- **WHEN** 候選範圍為「本機關管理員」
- **THEN** 呼叫 `GET /api/users/lookup?role=ORG_MANAGER,HR_MANAGER&organization_id={orgId}&scope=local`
- **WHEN** 候選範圍為「統籌機關管理員」
- **THEN** 呼叫 `GET /api/users/lookup?role=ORG_MANAGER&organization_id={orgId}&scope=coordinator`
- **WHEN** 候選範圍為「資料庫管理者」
- **THEN** 呼叫 `GET /api/users/lookup?role=DB_MANAGER`
- **WHEN** 候選範圍為「全部」
- **THEN** 並行呼叫以上三組，合併去重後顯示

#### Scenario: 選擇單位主管類型
- **WHEN** 使用者將步驟的審核人類型選為「單位主管」
- **THEN** 設定區收起，顯示「系統自動解析單位主管」提示文字

#### Scenario: 儲存建立自訂模板
- **WHEN** 使用者填寫完步驟後點擊「儲存」
- **THEN** 系統呼叫 `POST /api/approval-templates` 建立模板
- **THEN** 成功後重新載入該類型的生效模板，卡片更新為自訂流程

#### Scenario: 建立模板失敗（重複）
- **WHEN** 後端回傳錯誤 E1605（該機關已有相同類型模板）
- **THEN** 系統顯示錯誤訊息

---

### Requirement: 編輯自訂審核流程模板
使用者 SHALL 能編輯既有自訂模板的步驟列表。

#### Scenario: 開啟編輯表單
- **WHEN** 使用者點擊自訂流程卡片的「編輯」按鈕
- **THEN** 系統開啟 Modal 表單，預填現有步驟資料

#### Scenario: 儲存編輯
- **WHEN** 使用者修改步驟後點擊「儲存」
- **THEN** 系統呼叫 `PUT /api/approval-templates/{id}` 更新步驟
- **THEN** 成功後重新載入該類型的生效模板

---

### Requirement: 刪除自訂模板（恢復預設）
使用者 SHALL 能刪除自訂模板，系統自動 fallback 至系統預設模板。

#### Scenario: 恢復系統預設
- **WHEN** 使用者點擊「恢復預設」按鈕並確認
- **THEN** 系統呼叫 `DELETE /api/approval-templates/{id}`
- **THEN** 成功後重新載入該類型的生效模板，卡片顯示系統預設流程

#### Scenario: 無法刪除系統預設模板
- **WHEN** 後端回傳錯誤 E1606
- **THEN** 系統顯示「不可刪除系統預設模板」錯誤訊息

---

### Requirement: 機關選擇（多機關管理者）
具有多機關管理權限的使用者 SHALL 能切換檢視不同機關的模板設定。

#### Scenario: 切換機關
- **WHEN** 使用者從機關選擇器切換至另一機關
- **THEN** 系統重新載入該機關的 3 種類型生效模板
