## ADDED Requirements

### Requirement: 審核管理頁面存取控制
系統 SHALL 允許 ADMIN 和 MANAGER 角色存取審核管理頁面。

#### Scenario: 具權限使用者存取
- **WHEN** 具有 ADMIN 或 MANAGER 角色的使用者導航至 `/approvals`
- **THEN** 系統顯示審核管理頁面

#### Scenario: 一般使用者被拒絕存取
- **WHEN** 一般使用者（USER 角色）嘗試導航至 `/approvals`
- **THEN** 系統將使用者導向儀表板頁面

---

### Requirement: 待審案件清單
頁面 SHALL 顯示當前登入使用者的待審案件清單。

#### Scenario: 載入待審清單
- **WHEN** 頁面載入完成
- **THEN** DataTable 顯示 loading 狀態
- **THEN** 系統呼叫 `GET /api/approvals/pending` 取得待審案件
- **THEN** DataTable 顯示欄位：申請類型、申請人、機關、提交時間、狀態（StatusTag，使用後端 statusDescription 作為 text prop）、步驟進度（current/total）、操作按鈕

#### Scenario: 無待審案件
- **WHEN** 後端回傳空陣列
- **THEN** DataTable 顯示空狀態圖示與「暫無待審案件」文字

#### Scenario: 前端分頁
- **WHEN** 待審案件超過每頁顯示數量
- **THEN** 系統在前端進行分頁，提供頁碼切換

#### Scenario: 篩選待審案件
- **WHEN** 使用者輸入關鍵字或選擇申請類型篩選
- **THEN** 系統在前端過濾待審清單，即時更新顯示結果

---

### Requirement: 審核流程詳情
使用者 SHALL 能查看審核流程的完整詳情。

#### Scenario: 開啟詳情 Modal
- **WHEN** 使用者點擊待審清單中的「查看」按鈕
- **THEN** 系統開啟 900px Modal 並顯示 NSpin loading
- **THEN** 系統呼叫 `GET /api/approvals/{flowId}` 取得詳情
- **THEN** Modal 分區顯示：流程 metadata（NDescriptions）、修改內容（diff table）、審核歷程（NTimeline）、操作列

#### Scenario: 顯示流程 metadata
- **WHEN** 詳情 Modal 載入完成
- **THEN** 頂部以 NDescriptions compact 顯示：申請人名稱、機關名稱、申請類型、提交時間、當前狀態（StatusTag，使用 statusDescription）

---

### Requirement: 資料差異比對顯示
詳情 Modal SHALL 顯示修改前後的資料差異比對。

#### Scenario: 顯示變更欄位 diff
- **WHEN** 詳情 Modal 載入 snapshot 資料
- **THEN** 系統以 HTML table 遍歷 `afterData` 的欄位，從 `beforeData` 取得對應原始值
- **THEN** 變更欄位行使用 amber 背景（`bg-amber-50`），原始值灰字刪除線，修改後值粗體
- **THEN** 欄位名稱優先使用 `fieldLabels` 中文對照，無對照時顯示 camelCase key

#### Scenario: beforeData 中無對應欄位（新增值）
- **WHEN** `afterData` 的某欄位在 `beforeData` 中不存在或為 null
- **THEN** 該行使用 green 背景（`bg-green-50`），原始值欄位顯示「—」

---

### Requirement: 審核歷程 Timeline 顯示
詳情 Modal SHALL 以 Timeline 呈現審核步驟的完整歷程。

#### Scenario: 顯示審核進度摘要
- **WHEN** 詳情 Modal 載入 steps 資料
- **THEN** Timeline 上方顯示進度文字：「審核進度: N/M 步驟完成」

#### Scenario: 顯示所有步驟
- **WHEN** 詳情 Modal 載入 steps 資料
- **THEN** 系統以 NTimeline 繪製所有步驟，每步驟同時顯示圖示、文字標籤與顏色（不僅用顏色區分）

#### Scenario: 已核准步驟
- **WHEN** 步驟 status 為 `APPROVED`
- **THEN** 該步驟顯示綠色 success 圖示 + 「已核准」文字標籤、審核人名稱、操作時間

#### Scenario: 當前待審步驟
- **WHEN** 步驟為 current_step 且 status 為 `SUBMITTED`
- **THEN** 該步驟顯示藍色 info 圖示 + 「待審核」文字標籤、審核人名稱

#### Scenario: 已退回步驟
- **WHEN** 步驟 status 為 `REJECTED`
- **THEN** 該步驟顯示紅色 error 圖示 + 「已退回」文字標籤、審核人名稱、操作時間
- **THEN** 退回原因以 NAlert(type="error", 不可關閉) 顯示於該步驟下方

#### Scenario: 未到步驟
- **WHEN** 步驟 stepOrder > currentStep 且 status 為 `SUBMITTED`
- **THEN** 該步驟顯示灰色 default 圖示 + 「等待中」文字標籤、審核人名稱

---

### Requirement: 核准審核
當前步驟的審核人 SHALL 能核准案件。

#### Scenario: 顯示核准按鈕
- **WHEN** 當前登入使用者為 current step 的 approver
- **THEN** 詳情 Modal 底部操作列右側顯示「核准」按鈕（type="success"）

#### Scenario: 執行核准
- **WHEN** 使用者點擊「核准」並在 `useDialog().info()` 確認對話框點擊「確定」
- **THEN** 按鈕顯示 loading 狀態防止重複點擊
- **THEN** 系統呼叫 `POST /api/approvals/{flowId}/approve`
- **THEN** 成功後顯示 `useMessage().success('已核准')` toast
- **THEN** 關閉 Modal 並重新載入待審清單

#### Scenario: 核准失敗（無權限）
- **WHEN** 後端回傳錯誤 E1602
- **THEN** 系統顯示「無權審核」錯誤訊息

#### Scenario: 核准失敗（狀態無效）
- **WHEN** 後端回傳錯誤 E1603
- **THEN** 系統顯示「審核狀態無效」錯誤訊息

---

### Requirement: 退回審核
當前步驟的審核人 SHALL 能退回案件並填寫退回原因。

#### Scenario: 顯示退回按鈕
- **WHEN** 當前登入使用者為 current step 的 approver
- **THEN** 詳情 Modal 底部操作列左側顯示「退回」按鈕（ghost/default 樣式）

#### Scenario: 開啟退回原因輸入
- **WHEN** 使用者點擊「退回」按鈕
- **THEN** 系統開啟退回原因 Modal，包含必填的文字輸入區

#### Scenario: 執行退回
- **WHEN** 使用者填寫退回原因後點擊「確定」
- **THEN** 按鈕顯示 loading 狀態防止重複點擊
- **THEN** 系統呼叫 `POST /api/approvals/{flowId}/reject`，body 包含 comment
- **THEN** 成功後顯示 `useMessage().success('已退回')` toast
- **THEN** 關閉所有 Modal 並重新載入待審清單

#### Scenario: 退回原因為空
- **WHEN** 使用者未填寫退回原因即點擊「確定」
- **THEN** 系統顯示驗證錯誤，阻止送出

---

### Requirement: 側邊欄導航
系統 SHALL 在側邊欄新增「審核管理」選單群組。

#### Scenario: ADMIN 角色看到完整選單
- **WHEN** 具有 ADMIN 角色的使用者登入
- **THEN** 側邊欄顯示「審核管理」群組，包含「審核流程設定」和「待審核案件」兩個子項

#### Scenario: MANAGER 角色看到部分選單
- **WHEN** 具有 MANAGER 角色的使用者登入
- **THEN** 側邊欄顯示「審核管理」群組，僅包含「待審核案件」子項

#### Scenario: USER 角色不看到選單
- **WHEN** 一般使用者（USER 角色）登入
- **THEN** 側邊欄不顯示「審核管理」群組
