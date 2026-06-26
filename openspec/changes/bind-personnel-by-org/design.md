## Context

帳號管理（UserManagement.vue）的新增/編輯帳號 Modal 中，「關聯人員」欄位使用 `personnelApi.getList` 做全域搜尋，不受機關限制。機關和人員兩個欄位彼此獨立。後端將新增 `GET /api/personnel/bindable` API（見後端專案 OpenSpec）。

## Goals / Non-Goals

**Goals:**
- 前端機關→人員連動選擇，已綁定者 disabled + NTag 標籤提示
- wording 統一「關聯人員」→「綁定人員」
- 支援 clearable 解除綁定

**Non-Goals:**
- 後端 API 和綁定檢查（由後端專案 OpenSpec 管理）

## Decisions

### 1. 連動策略：watch 機關變更觸發載入
- watch `createForm.organizationId` / `editForm.organizationId` 變更時，呼叫 `getBindableByOrg` 載入人員清單
- 機關變更時清空已選人員
- 人員 NSelect 改為非 remote（資料由 watch 載入），disabled 狀態由 `organization_id` 是否有值決定

### 2. 自訂 render-option 顯示已綁定狀態
- 已綁定項目：text-gray-400 + 右側 NTag(type: warning, size: small, bordered: false)「已綁定」
- NSelect option 結構：`{ label, value, disabled: bound, bound }`

### 3. Placeholder 動態切換
- disabled 時：「請先選擇機關」
- enabled 時：「選擇綁定人員（選填）」

## Risks / Trade-offs

- **從 remote search 改為 watch 載入** → 移除了人員名稱搜尋功能，但機關下人員數量有限，NSelect 內建 filter 足夠
