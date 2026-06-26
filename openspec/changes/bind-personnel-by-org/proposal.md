## Why

帳號管理的新增/編輯帳號功能中，「綁定人員」選擇目前是全域搜尋，不受機關限制。這會造成操作不直覺（應先選機關再選該機關下的人員）。需要前端機關與人員欄位連動，並整合後端新增的可綁定人員 API。

## What Changes

- 前端新增 `getBindableByOrg` API 呼叫 + 型別定義，對接後端 `GET /api/personnel/bindable`
- 前端新增/編輯帳號 Modal：機關與人員欄位連動（先選機關才能選人員）
- 已綁定人員在下拉中顯示但 disabled，加 NTag「已綁定」標籤
- 支援 clearable 解除綁定
- 所有「關聯人員」wording 改為「綁定人員」

## Capabilities

### New Capabilities
- `org-personnel-cascade`: 前端機關→人員連動選擇 UI，含 disabled 已綁定項目與 wording 統一

### Modified Capabilities

## Impact

- **UserManagement.vue**：連動邏輯 + wording 修改
- **personnel.ts**：新增 `getBindableByOrg` API 方法
- **types/personnel.ts**：新增 `BindablePersonnel` 型別
- **依賴後端**：`GET /api/personnel/bindable?organization_id&exclude_user_id`（後端專案 OpenSpec 另行管理）
