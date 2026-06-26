# 證照管理前端規格

## 後端 DTO 對應

### CertificateResponse
| 欄位 | 型別 | 說明 |
|------|------|------|
| id | UUID | PK |
| personnelId | UUID | 所屬人員 |
| personnelName | String | 人員姓名 |
| certificateType | Enum | CEH/CISSP/ISO_27001/PMP/CISA/CISM/AWS/GCP/AZURE/OTHER |
| certificateTypeDescription | String | 類型中文描述 |
| certificateName | String | 證照名稱 |
| issuingAuthority | String? | 發照機關 |
| certificateNumber | String? | 證照編號 |
| issueDate | LocalDate? | 發照日期 |
| expiryDate | LocalDate? | 到期日期 |
| filePath | String? | 舊版單檔路徑 |
| status | Enum | VALID/EXPIRED/REVOKED |
| statusDescription | String | 狀態描述 |
| approvalStatus | Enum | DRAFT/SUBMITTED/REVIEWING/APPROVED/REJECTED |
| createdAt | LocalDateTime | |
| updatedAt | LocalDateTime | |
| expired | boolean | |
| expiringSoon | boolean | |
| daysUntilExpiry | long | |

### CertificateFileResponse
| 欄位 | 型別 |
|------|------|
| id | UUID |
| certificateId | UUID |
| originalName | String |
| contentType | String |
| fileSize | Long |
| downloadUrl | String |
| uploadedBy | String |
| createdAt | LocalDateTime |
