## 1. Types & API

- [ ] 1.1 `src/types/field.ts`：`FieldDefinition` 介面新增 `requiresApproval: boolean`
- [ ] 1.2 `src/api/field.ts`：create / update request payload 允許帶 `requiresApproval`

## 2. Store

- [ ] 2.1 `src/stores/field.ts`：CRUD action 傳遞 `requiresApproval`
- [ ] 2.2 加一個 getter `requiresApprovalMap(tableName)`：回傳 `Record<fieldKey, boolean>`，便於 Personnel 使用

## 3. 欄位管理頁面

- [ ] 3.1 `src/views/FieldManagement.vue`：新增 `NFormItem label="是否需審核"` + `NSwitch`，條件 `props.tableName === 'personnel'`
- [ ] 3.2 位置安排在「可編輯」之後
- [ ] 3.3 新增模式 default 為 `true`；編輯模式從 row 讀入
- [ ] 3.4 表格新增一欄顯示「是否需審核」（僅 personnel tab），以小 Tag 顯示 是/否
- [ ] 3.5 submit / update 時把 `requiresApproval` 送給後端

## 4. Personnel 編輯分流

- [ ] 4.1 `src/views/Personnel.vue`：進入編輯前確保 `fieldStore.fetchFields('personnel')` 已執行
- [ ] 4.2 計算 `changedKeys`：一般欄位 + 展開 `extraData.*`
- [ ] 4.3 查 `requiresApprovalMap`：未註冊的 key 預設視為 true
- [ ] 4.4 分流邏輯：
  - DB_MANAGER → 一律 PUT
  - 其他角色：
    - diff 內任一 key requires → `submitForApproval`
    - 全為免審 → `updatePersonnel`（PUT）
- [ ] 4.5 錯誤處理：若後端 PUT 回 `DIRECT_EDIT_NOT_ALLOWED` / `FIELD_REQUIRES_APPROVAL`，顯示 message 提示「此次變更包含需審核欄位，請改由送審提交」，不靜默 fallback

## 5. 驗證

- [ ] 5.1 `npm run build` 無 TypeScript 錯誤
- [ ] 5.2 手動驗證：DB_MANAGER 改 personnel 任一欄位 → PUT 成功
- [ ] 5.3 手動驗證：HR_MANAGER 只改「備註」（設為免審）→ 直接儲存
- [ ] 5.4 手動驗證：HR_MANAGER 改「姓名」（需審核）→ 走送審流程
- [ ] 5.5 手動驗證：HR_MANAGER 同時改「備註」+「姓名」→ 整包送審（驗證 mixed-edit B 方案）
- [ ] 5.6 手動驗證：機關欄位管理 tab 看不到「是否需審核」欄位
