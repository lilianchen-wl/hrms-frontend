## Context

後端權限審核 API 已完成（PERMISSION_GRANT requestType），前端已有部分實作：
- `UserManagement.vue` 已有權限申請 Modal（line 455+），但 `targetRole` 硬編碼為 `HR_MANAGER`，且僅 ORG_MANAGER 可見申請按鈕
- `PendingTasks.vue` 已有 PERMISSION entityType 的展示邏輯（line 442+），使用 NDescriptions 顯示目標使用者、操作、目標角色、現有角色
- 現有 approval store/api 已完整支援 submit/approve/reject 流程

後端 API 約定：
- `POST /api/approvals/submit` with `entityType: "PERMISSION"`, `entityId: <目標使用者UUID>`, `afterData: { action: "GRANT"|"REVOKE", targetRole: "HR_MANAGER"|"ORG_MANAGER" }`
- ORG_MANAGER 可管理 HR_MANAGER；DB_MANAGER 可管理 ORG_MANAGER

## Goals / Non-Goals

**Goals:**
- ORG_MANAGER 可對所屬機關使用者發起 HR_MANAGER 授予/移除審核申請
- DB_MANAGER 可對使用者發起 ORG_MANAGER 授予/移除審核申請（透過審核流程，非直接操作）
- 權限申請 Modal 根據當前使用者角色動態決定可選的 targetRole
- PendingTasks.vue 正確渲染 PERMISSION_GRANT 審核項目（已完成，需驗證）

**Non-Goals:**
- 不改動 DB_MANAGER 的直接角色指派功能（現有「角色」按鈕維持不變）
- 不實作通知機制
- 不納入 HR_VIEWER 角色管理

## Decisions

### D1: 擴充現有 Permission Modal，支援動態 targetRole

**決策**：修改 UserManagement.vue 的現有權限申請 Modal，根據使用者角色動態計算可選的 targetRole：
- ORG_MANAGER → 可選 `HR_MANAGER`
- DB_MANAGER → 可選 `ORG_MANAGER`
- 同時擁有兩者 → 可選 `HR_MANAGER` 和 `ORG_MANAGER`

**理由**：複用現有 Modal 元件，只需修改 targetRole 從硬編碼改為動態 computed 即可。

**替代方案**：新增獨立頁面 — 拒絕，功能簡單不值得獨立頁面。

### D2: DB_MANAGER 也顯示「申請角色變更」按鈕

**決策**：目前 `申請角色變更` 按鈕只在非 DB_MANAGER 時顯示（line 196 條件 `!userStore.user?.roles.includes('DB_MANAGER')`）。需修改為：只要使用者是 ORG_MANAGER 或 DB_MANAGER 就顯示此按鈕。DB_MANAGER 的直接「角色」指派按鈕仍保留。

**理由**：DB_MANAGER 對 ORG_MANAGER 角色的變更也應走審核流程，與直接角色指派並存。

### D3: 不新增元件，PendingTasks 的 PERMISSION 展示已足夠

**決策**：PendingTasks.vue 已有完整的 PERMISSION entityType 展示（NDescriptions 顯示目標使用者、操作、目標角色、現有角色），無需新增 PermissionDiffView 元件。只需驗證現有實作正確性。

**理由**：現有實作已覆蓋需求，新增元件會增加不必要的複雜度。

## Risks / Trade-offs

- **[Risk] DB_MANAGER 同時有直接指派和審核申請兩個入口** → 可接受，直接指派用於緊急/簡單場景，審核申請用於需要記錄的場景。UI 上兩個按鈕並列可區分。
- **[Trade-off] targetRole 選項依賴前端角色判斷** → 後端 submitForReview 會做授權檢查，前端只是 UX 過濾，即使前端被繞過後端也會拒絕。
