// P3-18 / P3-19 / P3-20 通知功能型別

export type NotificationCampaignStatus = 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED'
export type NotificationRepeatFrequency = 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY'
export type NotificationRecipientType = 'PERSONNEL' | 'ORG_HR_MANAGER' | 'ORG_ORG_MANAGER'

export interface NotificationCampaignRecipient {
  recipient_type: NotificationRecipientType
  target_id: string
}

export interface NotificationCampaign {
  id: string
  title: string
  content: string
  send_at: string
  repeat_frequency: NotificationRepeatFrequency
  status: NotificationCampaignStatus
  next_trigger_at: string | null
  source_flow_id: string | null
  created_by_user_id: string
  created_at: string
  updated_at: string
  recipients: NotificationCampaignRecipient[]
}

export interface CreateNotificationCampaignRequest {
  title: string
  content: string
  send_at: string
  repeat_frequency: NotificationRepeatFrequency
  recipients: NotificationCampaignRecipient[]
}

export type UpdateNotificationCampaignRequest = Partial<CreateNotificationCampaignRequest>

// 個人通知 (P3-19)
export interface MyNotification {
  id: string
  title: string
  content: string
  notification_type: string | null
  is_reminder: boolean
  is_read: boolean
  read_at: string | null
  created_at: string
}

export interface UnreadCountResponse {
  count: number
}

// 未完成案件 (P3-19)
export interface PendingCaseItem {
  flow_id: string
  request_type: 'PERSONNEL_CHANGE' | 'CERTIFICATE_CHANGE' | 'TRAINING_CHANGE' | 'PERMISSION_GRANT'
  request_type_description: string
  organization_id: string | null
  organization_name: string | null
  applicant_id: string | null
  submitted_at: string | null
  current_step: number | null
  total_steps: number | null
}

export interface GroupedPendingCaseResponse {
  personnel: PendingCaseItem[]
  certificate: PendingCaseItem[]
  training_record: PendingCaseItem[]
  permission: PendingCaseItem[]
  total_count: number
}
