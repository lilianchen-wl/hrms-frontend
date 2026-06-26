## 1. 型別定義

- [x] 1.1 新增 `src/types/approval.ts`：定義 ApprovalStatus、ApproverType type aliases，RequestType 改為 string（由後端 metadata API 動態取得），ApprovalTemplate / TemplateStep / ApprovalFlow / ApprovalStep / ApprovalSnapshot 介面，TemplateCreateRequest / TemplateUpdateRequest / ApprovalSubmitRequest / RejectRequest 介面
- [x] 1.2 移除硬編碼 `APPROVER_TYPE_OPTIONS`，改由 `GET /api/metadata/enums/approver-type` 動態取得
- [x] 1.3 ApproverType 新增 `COORDINATOR_SUPERVISOR`（統籌機關主管）

## 2. API 層

- [x] 2.1 新增 `src/api/approval-template.ts`：getList / getResolved / create / update / remove 方法，含 mock 資料（回傳 List 非分頁）
- [x] 2.2 新增 `src/api/approval.ts`：getPendingList / getMySubmissions / getById / submit / approve / reject 方法，含 mock 資料（pending 回傳 List 非分頁）
- [x] 2.3 新增 `src/api/user-lookup.ts`：lookup 方法（params: role, organizationId, keyword, scope），回傳 UserLookupItem[]，供指定人員下拉使用
- [x] 2.4 修正 mock 資料 RequestType 枚舉值：PERSONNEL_UPDATE → PERSONNEL_CHANGE、CERTIFICATE_ADD → CERTIFICATE_CHANGE、TRAINING_ADD → TRAINING_CHANGE

## 3. Store

- [x] 3.1 新增 `src/stores/approval-template.ts`：templateList state、fetchTemplates / fetchResolvedTemplate / createTemplate / updateTemplate / deleteTemplate actions
- [x] 3.2 新增 `src/stores/approval.ts`：pendingList / mySubmissions / currentFlow state、fetchPendingList / fetchMySubmissions / fetchFlowById / approveFlow / rejectFlow / submitForApproval actions，前端分頁支援

## 4. 通用元件

- [x] 4.1 新增 `src/components/common/ApprovalTimeline.vue`：接收 steps / currentStep / status props，使用 NTimeline 繪製步驟歷程，每步驟同時顯示圖示+文字標籤+顏色（已核准綠色「已核准」、當前藍色「待審核」、退回紅色「已退回」+NAlert 顯示 comment、未到灰色「等待中」），上方顯示審核進度摘要文字
- [x] 4.2 新增 `src/components/common/DataDiffView.vue`：接收 beforeData / afterData / fieldLabels props，HTML table 遍歷 afterData 比對 beforeData，變更欄位 amber 底（`bg-amber-50`）舊值灰字刪除線+新值粗體，新增欄位 green 底（`bg-green-50`）原值顯示「—」

## 5. 審核流程模板設定頁面

- [x] 5.1 新增 `src/views/ApprovalTemplateManagement.vue`：從 `GET /api/metadata/enums/request-type` 動態取得申請類型，grid NCard 佈局（title slot 類型名稱、header-extra slot NTag badge「系統預設/自訂/尚未設定」、action slot 操作按鈕右對齊），載入中顯示 skeleton 卡片
- [x] 5.2 實作模板建立/編輯 Modal：vuedraggable 拖拉排序步驟，每步驟卡片式佈局（標題行：拖拉+序號+類型+刪除），指定人員展開 grid 設定區（候選範圍 scope selector + 審核人員 remote search），step_order 由 index 自動計算，最少 1 步驟
- [x] 5.3 審核人類型下拉改為從 `GET /api/metadata/enums/approver-type` 動態載入，支援 COORDINATOR_SUPERVISOR 自動解析提示文字
- [x] 5.4 指定人員候選人下拉：呼叫 `GET /api/users/lookup` 分組查詢（local/coordinator/db_manager），每步驟獨立 scope 設定與 debounce 300ms 搜尋，NSelect group 分組或按 scope 篩選
- [x] 5.5 實作刪除模板（恢復預設）功能：確認對話框 + 呼叫 DELETE API + 重新載入

## 6. 審核管理頁面

- [x] 6.1 新增 `src/views/ApprovalManagement.vue`：NTabs 分「待審核案件」和「我的送審案件」兩個 tab
- [x] 6.2 待審核 tab：DataTable 顯示待審清單（前端分頁），SearchFilter 支援關鍵字 + requestType 篩選
- [x] 6.3 我的送審 tab：呼叫 `GET /api/approvals/my-submissions`，支援關鍵字 + requestType + status 篩選
- [x] 6.4 實作審核詳情 Modal（900px）：分區佈局（NDescriptions metadata + DataDiffView + ApprovalTimeline），載入中 NSpin，操作列 sticky bottom border-top
- [x] 6.5 實作核准功能：「核准」按鈕右側 type="success" → useDialog().info() 確認 → NButton loading 防重複 → approve API → useMessage().success('已核准') → 關閉 Modal → 重新載入
- [x] 6.6 實作退回功能：「退回」按鈕左側 ghost → 退回原因 Modal（NInput textarea 必填驗證）→ NButton loading → reject API → useMessage().success('已退回') → 關閉 → 重新載入

## 7. 路由與導航

- [x] 7.1 修改 `src/router/index.ts`：新增 approval-templates（roles: ADMIN）和 approvals（無角色限制，所有登入使用者可存取）路由
- [x] 7.2 修改 `src/components/layout/Sidebar.vue`：「審核管理」選單群組對所有使用者顯示（ADMIN 看流程設定+審核管理，其他看審核管理）

## 8. 編輯頁角色分流（資料修改申請整合）

- [x] 8.1 修改 `src/views/Personnel.vue`：依角色切換「確定（儲存）」vs「送出審核」按鈕，DB_MANAGER 呼叫 PUT 直接更新，其他角色計算 before/after diff 後呼叫 `POST /api/approvals/submit`
- [x] 8.2 修改 `src/views/CertificateManagement.vue`：同 8.1 模式，DB_MANAGER 直接更新，其他角色送審
- [x] 8.3 處理 E1610 錯誤（該角色須透過審核流程修改資料）：前端攔截錯誤碼，顯示明確提示
- [x] 8.4 處理 E1607 錯誤（該筆資料已有進行中的審核流程）：前端攔截錯誤碼，提示等待審核完成
