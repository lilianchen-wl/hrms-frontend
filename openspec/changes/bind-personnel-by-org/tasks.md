## 1. API 與型別

- [x] 1.1 在 `src/types/personnel.ts` 新增 `BindablePersonnel` 型別（id, name, employeeId, bound）
- [x] 1.2 在 `src/api/personnel.ts` 新增 `getBindableByOrg(organizationId: string, excludeUserId?: string)` 方法，呼叫 `GET /api/personnel/bindable?organization_id&exclude_user_id`

## 2. 機關人員連動 UI

- [x] 2.1 移除 `fetchPersonnelOptions` 和 `handlePersonnelSearch` 全域搜尋邏輯
- [x] 2.2 新增 `bindablePersonnelOptions` ref 和 `fetchBindablePersonnel(orgId, excludeUserId?)` 方法
- [x] 2.3 新增 watch：createForm.organizationId 變更時載入可綁定人員並清空已選人員
- [x] 2.4 新增 watch：editForm.organizationId 變更時載入可綁定人員（帶 exclude_user_id）並清空已選人員
- [x] 2.5 修改新增 Modal 人員 NSelect：disabled 由 organizationId 是否有值決定，使用 bindablePersonnelOptions，移除 remote/search
- [x] 2.6 修改編輯 Modal 人員 NSelect：同上，確保 clearable
- [x] 2.7 新增 `render-option` 自訂渲染：已綁定項目 text-gray-400 + NTag(warning, small, bordered=false)「已綁定」
- [x] 2.8 修改 placeholder：disabled 時「請先選擇機關」，enabled 時「選擇綁定人員（選填）」
- [x] 2.9 「關聯人員」wording 全部改為「綁定人員」
- [x] 2.10 修改 `openEditModal`：載入編輯資料時，自動以當前 organizationId 載入可綁定人員
