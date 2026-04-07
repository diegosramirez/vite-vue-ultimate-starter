export interface TableColumn<T = any> {
  key: keyof T
  label: string
  sortable?: boolean
  formatter?: (value: any, row: T) => string
  width?: string
  align?: 'left' | 'center' | 'right'
}

export interface TableData<T = any> {
  rows: T[]
  totalCount: number
}

export interface SortState {
  column: string | null
  direction: 'asc' | 'desc' | null
}

export interface PaginationState {
  currentPage: number
  rowsPerPage: number
  totalRows: number
}

export interface SearchState {
  query: string
  isLoading: boolean
}

export interface DataTableProps<T = any> {
  data: T[]
  columns: TableColumn<T>[]
  searchable?: boolean
  sortable?: boolean
  paginated?: boolean
  virtualScrolling?: boolean
  loading?: boolean
  emptyStateText?: string
  searchPlaceholder?: string
  rowsPerPageOptions?: number[]
  initialRowsPerPage?: number
  mobileBreakpoint?: number
}

export interface DataTableEmits<T = any> {
  'sort-change': (sort: SortState) => void
  'search-change': (query: string) => void
  'page-change': (pagination: PaginationState) => void
  'row-click': (row: T, index: number) => void
}

export interface VirtualScrollOptions {
  enabled: boolean
  itemHeight: number
  overscan: number
  threshold: number
}