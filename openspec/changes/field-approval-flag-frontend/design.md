## Context

`FieldManagement.vue` 透過 route props 區分 tab：
- `/fields/personnel` → `tableName='personnel'`
- `/fields/organizations` → `tableName='organizations'`

`Personnel.vue` 現行送出邏輯（摘要）：

```ts
if (canDirectEdit.value /* DB_MANAGER */) {
  await personnelStore.updatePersonnel(id, formData)
} else {
  const diff = computeDiff(originalData, formData)
  if (Object.keys(diff).length) {
    await approvalStore.submitForApproval({ ... afterData: diff })
  }
}
```

新需求要在「否則」分支內再做 per-field 分流。

## Goals / Non-Goals

**Goals:**
- 欄位管理（僅人員 tab）提供「是否需審核」toggle，預設 checked
- Personnel 編輯送出時，根據 diff 的欄位是否皆為免審來決定走 PUT 或送審
- 與後端的 diff 判斷標準一致（相同排除規則、相同 extraData 處理）

**Non-Goals:**
- 不在機關欄位管理顯示此 toggle
- 不改 `CertificateManagement.vue` 和其他使用 submitForApproval 的頁面
- 不做「部分免審欄位直接存 + 需審欄位送審」的兩段式儲存：一旦 diff 包含需審欄位就整包送審
- 不新增「requiresApproval 篩選器」或批次編輯功能

## Decisions

### D1: Tab 層級隔離

`FieldManagement.vue` 以 `props.tableName === 'personnel'` 作為顯示 toggle 的條件。機關 tab 的新增/編輯表單完全不出現此選項，避免設定了但無效造成的使用者疑惑。

### D2: 表單位置與預設值

- 位置：新增 `NFormItem` label=「是否需審核」，插在「可編輯」（isEditable）之後
- 元件：`NSwitch`（checked/unchecked）
- 新增模式預設 `true`（與後端預設一致）
- 編輯模式從 FieldDefinition 讀入現值

### D3: Personnel 編輯的 per-field 分流

載入編輯表單時：
1. 確保 `fieldStore.fields`（personnel tableName）已載入
2. 組 `requiresApprovalMap: Record<string, boolean>` —— 以 `fieldKey` 為 key，查不到的欄位以 `true` 補上

送出時：
1. 計算 diff（既有 `computeDiff` 不變）
2. 收集 `changedKeys`：包含一般欄位的 key 和 `extraData.xxx` 展開的 key
3. 查 `requiresApprovalMap`：
   - 若任一 key 為 true → 呼叫 `approvalStore.submitForApproval`（整包送審）
   - 若全為 false → 呼叫 `personnelStore.updatePersonnel` 直接存
4. 若後端拒絕（例如前端誤判）→ 顯示錯誤訊息，不靜默 fallback

### D4: extraData 展開規則

`extraData` 內每個 key 對應一個 dynamic FieldDefinition（fieldKey）。diff 時若 `extraData` 有變更：
- 只比較有真正差異的 key（不是把整個 `extraData` 當一個欄位）
- 每個變動的 key 獨立查 `requiresApprovalMap`

### D5: 對未註冊欄位的保守處理

若 `changedKey` 在 `requiresApprovalMap` 查不到（新舊 schema 不一致、race condition），**視為 true**。這個行為與後端對齊，避免前端放行但後端拒絕造成的誤判。

### D6: 機關欄位管理不顯示 toggle

後端雖然 `organizations` 的 field_definitions 也有 `requiresApproval` 欄位（schema 層級統一），但 UI 暫不暴露。這個決策寫進 spec 以避免未來「為什麼機關沒有」的疑問。

## Risks / Open Questions

- **P1**: `computeDiff` 現行對 null/undefined/空字串的處理若不嚴謹，可能產生「看起來有變但實際沒變」的 diff，造成不必要的送審。實作時順手檢查一下。
- **P2**: 若使用者在短時間內改了欄位的 `requiresApproval` 後又編輯人員，前端需要重新拉 fields（依賴現有的 cache 策略）。目前 `fieldStore.fetchFields` 在進入頁面時觸發一次，編輯 modal 打開時視情況可加 re-fetch 或至少依賴 Personnel 頁面 mount 時已拉過。
