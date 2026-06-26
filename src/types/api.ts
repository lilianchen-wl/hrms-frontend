// API Response Types (matches backend ApiResponse)
export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  timestamp: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ApiError {
  code: number
  message: string
  details?: string
}

// Pagination Request
export interface PaginationParams {
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// Search Params
export interface SearchParams extends PaginationParams {
  keyword?: string
  filters?: Record<string, unknown>
}
