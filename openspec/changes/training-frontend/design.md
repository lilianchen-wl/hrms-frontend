## Context

專案使用 Vue 3 + TypeScript + Naive UI + Pinia。已有 `CertificateManagement.vue` 作為完整的 CRUD + 檔案管理 + 審核 pattern 參考。後端 API 已完成，前端接入即可。

## Goals / Non-Goals

**Goals:**
- 提供訓練紀錄完整 CRUD 功能（新增/編輯/查看/刪除）
- 列表支援年度、訓練類型、關鍵字篩選 + 分頁
- PDF 附件上傳/預覽/刪除
- Excel 匯出（依當前篩選條件下載 .xlsx）
- Excel 匯入（上傳 .xlsx，顯示成功/失敗結果）
- 角色權限控制（DB_MANAGER 直接寫入，其他角色走審核）

**Non-Goals:**
- 不實作訓練統計/報表頁面（TrainingSummary 留待後續）
- 不修改後端 API

## Decisions

### 1. 頁面結構參考 CertificateManagement.vue
- **選擇**: 複用相同的 pattern（SearchFilter + DataTable + NModal for CRUD + file management section）
- **理由**: 保持使用者體驗一致，降低維護成本

### 2. 搜尋列使用自訂 NCard 而非 SearchFilter 元件
- **選擇**: 訓練頁面的搜尋列用 NCard + NSpace 自建（因為有年度下拉和類型下拉）
- **替代方案**: 擴展 SearchFilter 元件支援額外 filter slots
- **理由**: SearchFilter 主要設計給 keyword-only 搜尋，訓練需要更複雜的 filter 組合，自訂更靈活

### 3. Store 命名為 training（非 trainingRecord）
- **選擇**: `useTrainingStore`
- **理由**: 簡潔，且與 sidebar menu「職能訓練」對應

### 4. Excel 匯入使用獨立 Modal
- **選擇**: 匯入功能用 NModal 分離，不混入 CRUD modal
- **理由**: 匯入是批次操作，結果展示（成功/失敗/錯誤明細）與單筆 CRUD 的 UX 不同

## Risks / Trade-offs

- [personnelOptions 全量載入] → 目前 fetchPersonnelList({ size: 100 })，若人員超過 100 人會截斷。可改為 remote search，但目前規模足夠。
- [Excel 匯出大量資料] → 前端用 Blob + createObjectURL 下載，大檔可能佔記憶體。目前訓練紀錄量級不大，不成問題。
