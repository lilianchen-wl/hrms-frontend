import apiClient from './config'
import type { ApiResponse } from '@/types/api'

export interface EnumOption {
  value: string
  label: string
  [key: string]: unknown
}

export const metadataApi = {
  async getEnumOptions(enumName: string): Promise<EnumOption[]> {
    const response = await apiClient.get<ApiResponse<EnumOption[]>>(
      `/metadata/enums/${enumName}`
    )
    return response.data.data
  },
}

export default metadataApi
