<template>
  <div
    class="data-table"
    :class="{ 'data-table--loading': loading }"
    role="region"
    aria-label="Data table"
  >
    <!-- Search Section -->
    <div v-if="searchable" class="data-table__search-section">
      <div class="form-control w-full max-w-sm">
        <label class="label" for="table-search">
          <span class="label-text">Search</span>
        </label>
        <div class="relative">
          <input
            id="table-search"
            v-model="searchQuery"
            type="text"
            :placeholder="searchPlaceholder"
            class="input input-bordered w-full pr-12"
            :disabled="loading"
            aria-describedby="search-results"
            @keydown.escape="clearSearch"
          />
          <div class="absolute inset-y-0 right-0 flex items-center pr-3 space-x-1">
            <span v-if="searchState.isLoading" class="loading loading-spinner loading-sm"></span>
            <button
              v-else-if="hasActiveSearch"
              @click="clearSearch"
              class="btn btn-ghost btn-xs"
              aria-label="Clear search"
              tabindex="0"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        id="search-results"
        class="text-sm text-gray-600 mt-2"
        aria-live="polite"
        aria-atomic="true"
      >
        <span v-if="hasActiveSearch && !searchState.isLoading">
          {{ resultCount }} of {{ totalRows }} results
        </span>
      </div>
    </div>

    <!-- Desktop Table View -->
    <div
      v-if="!isMobileView"
      class="data-table__desktop overflow-x-auto"
    >
      <div
        ref="tableContainer"
        class="data-table__scroll-container"
        :style="{ height: shouldUseVirtualScrolling ? '400px' : 'auto' }"
        @scroll="handleScroll"
        role="grid"
        :aria-rowcount="displayData.length"
        tabindex="0"
        @keydown="handleTableKeydown"
      >
        <table class="table table-zebra w-full">
          <thead class="sticky top-0 bg-base-100 z-10">
            <tr role="row">
              <th
                v-for="(column, colIndex) in columns"
                :key="`col-${column.key}`"
                :class="{
                  'cursor-pointer select-none': column.sortable,
                  'text-left': column.align === 'left',
                  'text-center': column.align === 'center',
                  'text-right': column.align === 'right'
                }"
                :style="{ width: column.width }"
                :aria-sort="getSortAriaSort(column.key)"
                role="columnheader"
                :tabindex="column.sortable ? 0 : -1"
                @click="column.sortable ? handleSort(column.key) : undefined"
                @keydown="handleColumnKeydown($event, column)"
              >
                <div class="flex items-center gap-2">
                  <span>{{ column.label }}</span>
                  <span
                    v-if="column.sortable"
                    class="sort-indicator"
                    :class="{
                      'opacity-30': !isSorted(column.key),
                      'opacity-100': isSorted(column.key)
                    }"
                    aria-hidden="true"
                  >
                    <svg v-if="getSortIcon(column.key) === 'sort'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4"></path>
                    </svg>
                    <svg v-else-if="getSortIcon(column.key) === 'sort-up'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"></path>
                    </svg>
                    <svg v-else-if="getSortIcon(column.key) === 'sort-down'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </span>
                </div>
              </th>
            </tr>
          </thead>

          <tbody
            :style="{
              height: shouldUseVirtualScrolling ? `${totalHeight}px` : 'auto',
              position: 'relative'
            }"
          >
            <tr
              v-for="{ item: row, index } in visibleItems"
              :key="`row-${index}`"
              role="row"
              :aria-rowindex="index + 1"
              class="hover cursor-pointer"
              :tabindex="0"
              :style="shouldUseVirtualScrolling ? getItemStyle(index) : {}"
              @click="handleRowClick(row, index)"
              @keydown="handleRowKeydown($event, row, index)"
            >
              <td
                v-for="column in columns"
                :key="`cell-${index}-${column.key}`"
                :class="{
                  'text-left': column.align === 'left',
                  'text-center': column.align === 'center',
                  'text-right': column.align === 'right'
                }"
                role="gridcell"
              >
                <span v-if="column.formatter">
                  {{ column.formatter(row[column.key], row) }}
                </span>
                <span v-else>
                  {{ row[column.key] }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty State -->
        <div
          v-if="displayData.length === 0 && !loading"
          class="text-center py-8 text-gray-500"
          role="status"
          aria-live="polite"
        >
          {{ hasActiveSearch ? 'No results found' : emptyStateText }}
        </div>

        <!-- Loading State -->
        <div
          v-if="loading"
          class="text-center py-8"
          role="status"
          aria-live="polite"
          aria-label="Loading data"
        >
          <span class="loading loading-spinner loading-lg"></span>
          <p class="mt-2 text-gray-500">Loading...</p>
        </div>
      </div>
    </div>

    <!-- Mobile Card View -->
    <div v-else class="data-table__mobile">
      <div
        ref="mobileContainer"
        class="space-y-4"
        role="grid"
        :aria-rowcount="displayData.length"
      >
        <div
          v-for="(row, index) in paginatedData"
          :key="`mobile-card-${index}`"
          class="card bg-base-100 shadow-sm border border-base-300"
          role="row"
          :aria-rowindex="index + 1"
          :tabindex="0"
          @click="handleRowClick(row, index)"
          @keydown="handleRowKeydown($event, row, index)"
        >
          <div class="card-body p-4">
            <div class="space-y-2">
              <div
                v-for="column in columns"
                :key="`mobile-${index}-${column.key}`"
                class="flex justify-between items-start"
                role="gridcell"
              >
                <span class="font-medium text-sm text-gray-600">{{ column.label }}:</span>
                <span class="text-sm text-right">
                  <span v-if="column.formatter">
                    {{ column.formatter(row[column.key], row) }}
                  </span>
                  <span v-else>
                    {{ row[column.key] }}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Mobile Empty State -->
      <div
        v-if="displayData.length === 0 && !loading"
        class="text-center py-8 text-gray-500"
        role="status"
        aria-live="polite"
      >
        {{ hasActiveSearch ? 'No results found' : emptyStateText }}
      </div>

      <!-- Mobile Loading State -->
      <div
        v-if="loading"
        class="text-center py-8"
        role="status"
        aria-live="polite"
        aria-label="Loading data"
      >
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-2 text-gray-500">Loading...</p>
      </div>
    </div>

    <!-- Pagination -->
    <div
      v-if="paginated && !loading"
      class="data-table__pagination mt-6"
    >
      <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
        <!-- Rows per page selector -->
        <div class="flex items-center gap-2 text-sm">
          <span>Show:</span>
          <select
            v-model="rowsPerPage"
            class="select select-bordered select-sm"
            aria-label="Rows per page"
            @change="setRowsPerPage(Number($event.target.value))"
          >
            <option
              v-for="option in rowsPerPageOptions"
              :key="option"
              :value="option"
            >
              {{ option }}
            </option>
          </select>
          <span>per page</span>
        </div>

        <!-- Page info -->
        <div class="text-sm text-gray-600" aria-live="polite">
          {{ getPageInfo().from }}-{{ getPageInfo().to }} of {{ getPageInfo().total }} items
        </div>

        <!-- Page navigation -->
        <div class="btn-group">
          <button
            class="btn btn-sm"
            :class="{ 'btn-disabled': !canGoPrevious }"
            :disabled="!canGoPrevious"
            @click="goToFirst"
            aria-label="Go to first page"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"></path>
            </svg>
          </button>

          <button
            class="btn btn-sm"
            :class="{ 'btn-disabled': !canGoPrevious }"
            :disabled="!canGoPrevious"
            @click="goToPrevious"
            aria-label="Go to previous page"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
            </svg>
          </button>

          <button
            v-for="page in visiblePages"
            :key="`page-${page}`"
            class="btn btn-sm"
            :class="{
              'btn-active': page === currentPage,
              'btn-disabled': page === '...'
            }"
            :disabled="page === '...'"
            :aria-label="page === '...' ? 'Page separator' : `Go to page ${page}`"
            :aria-current="page === currentPage ? 'page' : undefined"
            @click="typeof page === 'number' ? goToPage(page) : undefined"
          >
            {{ page }}
          </button>

          <button
            class="btn btn-sm"
            :class="{ 'btn-disabled': !canGoNext }"
            :disabled="!canGoNext"
            @click="goToNext"
            aria-label="Go to next page"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
            </svg>
          </button>

          <button
            class="btn btn-sm"
            :class="{ 'btn-disabled': !canGoNext }"
            :disabled="!canGoNext"
            @click="goToLast"
            aria-label="Go to last page"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path>
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, any>">
import {
  ref,
  computed,
  toRefs,
  onMounted,
  onUnmounted,
  watch,
  nextTick
} from 'vue'
import type {
  TableColumn,
  DataTableProps,
  DataTableEmits,
  VirtualScrollOptions
} from '@/types/datatable'
import { useSorting } from '@/composables/useSorting'
import { usePagination } from '@/composables/usePagination'
import { useSearch } from '@/composables/useSearch'
import { useVirtualScroll } from '@/composables/useVirtualScroll'

// Props with defaults
const props = withDefaults(defineProps<{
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
}>(), {
  searchable: false,
  sortable: true,
  paginated: true,
  virtualScrolling: true,
  loading: false,
  emptyStateText: 'No data available',
  searchPlaceholder: 'Search...',
  rowsPerPageOptions: () => [10, 25, 50],
  initialRowsPerPage: 25,
  mobileBreakpoint: 768
})

// Emits
const emit = defineEmits<{
  'sort-change': [sort: { column: string | null; direction: 'asc' | 'desc' | null }]
  'search-change': [query: string]
  'page-change': [pagination: { currentPage: number; rowsPerPage: number; totalRows: number }]
  'row-click': [row: T, index: number]
}>()

// Reactive refs
const { data, columns } = toRefs(props)
const tableContainer = ref<HTMLElement | null>(null)
const mobileContainer = ref<HTMLElement | null>(null)
const windowWidth = ref(window.innerWidth)

// Responsive design
const isMobileView = computed(() => windowWidth.value < props.mobileBreakpoint)

// Search composable
const {
  searchQuery,
  searchState,
  filteredData,
  resultCount,
  hasActiveSearch,
  clearSearch
} = useSearch(data, columns, 300, (query) => emit('search-change', query))

// Data after search filtering
const searchedData = computed(() => {
  return props.searchable ? filteredData.value : data.value
})

// Sorting composable
const {
  sortedData,
  handleSort,
  getSortIcon,
  isSorted
} = useSorting(searchedData, columns, (sort) => emit('sort-change', sort))

// Data after search and sort
const processedData = computed(() => {
  return props.sortable ? sortedData.value : searchedData.value
})

// Virtual scroll options
const virtualScrollOptions: VirtualScrollOptions = {
  enabled: props.virtualScrolling,
  itemHeight: 56,
  overscan: 5,
  threshold: 100
}

// Virtual scrolling composable
const {
  shouldUseVirtualScrolling,
  visibleItems,
  totalHeight,
  handleScroll,
  getItemStyle
} = useVirtualScroll(
  processedData,
  tableContainer,
  virtualScrollOptions
)

// Pagination composable
const {
  currentPage,
  rowsPerPage,
  paginatedData,
  canGoPrevious,
  canGoNext,
  visiblePages,
  goToPage,
  goToPrevious,
  goToNext,
  goToFirst,
  goToLast,
  setRowsPerPage,
  getPageInfo
} = usePagination(
  processedData,
  props.initialRowsPerPage,
  props.rowsPerPageOptions,
  (pagination) => emit('page-change', pagination)
)

// Final display data
const displayData = computed(() => {
  if (isMobileView.value) {
    return props.paginated ? paginatedData.value : processedData.value
  }

  if (shouldUseVirtualScrolling.value) {
    return visibleItems.value.map(item => item.item)
  }

  return props.paginated ? paginatedData.value : processedData.value
})

const totalRows = computed(() => data.value.length)
const visibleStartIndex = computed(() => {
  if (!shouldUseVirtualScrolling.value) return 0
  const firstVisible = visibleItems.value[0]
  return firstVisible ? firstVisible.index : 0
})

// Event handlers
const handleRowClick = (row: T, index: number) => {
  // For virtual scrolling, index is already the actual data index
  // For paginated data without virtual scrolling, add pagination offset
  let actualIndex = index
  if (!shouldUseVirtualScrolling.value && props.paginated) {
    actualIndex = index + (currentPage.value - 1) * rowsPerPage.value
  }
  emit('row-click', row, actualIndex)
}

// Accessibility helpers
const getSortAriaSort = (columnKey: keyof T) => {
  if (!isSorted(columnKey)) return 'none'
  const icon = getSortIcon(columnKey)
  if (icon === 'sort-up') return 'ascending'
  if (icon === 'sort-down') return 'descending'
  return 'none'
}

// Keyboard navigation
const handleTableKeydown = (event: KeyboardEvent) => {
  // Handle table-level keyboard navigation if needed
  if (event.key === 'Escape' && props.searchable) {
    clearSearch()
    event.preventDefault()
  }
}

const handleColumnKeydown = (event: KeyboardEvent, column: TableColumn<T>) => {
  if ((event.key === 'Enter' || event.key === ' ') && column.sortable) {
    handleSort(column.key)
    event.preventDefault()
  }
}

const handleRowKeydown = (event: KeyboardEvent, row: T, index: number) => {
  if (event.key === 'Enter' || event.key === ' ') {
    handleRowClick(row, index)
    event.preventDefault()
  }
}

// Window resize handling
const handleResize = () => {
  windowWidth.value = window.innerWidth
}

onMounted(() => {
  window.addEventListener('resize', handleResize)

  // Performance measurement
  const renderStart = performance.now()
  nextTick(() => {
    const renderEnd = performance.now()
    const renderTime = renderEnd - renderStart

    // Emit tracking event if needed
    if (window.analytics && typeof window.analytics.track === 'function') {
      window.analytics.track('datatable_rendered', {
        rows_count: data.value.length,
        render_time_ms: Math.round(renderTime),
        viewport_type: isMobileView.value ? 'mobile' : 'desktop'
      })
    }
  })
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

// Watch for mobile view changes and emit tracking
watch(isMobileView, (newValue) => {
  if (newValue && window.analytics && typeof window.analytics.track === 'function') {
    window.analytics.track('datatable_mobile_view', {
      viewport_width: windowWidth.value,
      card_layout_used: true
    })
  }
})
</script>

<style scoped>
.data-table {
  @apply w-full;
}

.data-table--loading {
  @apply opacity-75 pointer-events-none;
}

.data-table__search-section {
  @apply mb-6;
}

.data-table__scroll-container {
  @apply relative;
}

.data-table__scroll-container:focus {
  @apply outline-none ring-2 ring-primary ring-offset-2;
}

.sort-indicator {
  @apply transition-opacity duration-200;
}

.data-table__mobile .card {
  @apply transition-shadow duration-200;
}

.data-table__mobile .card:hover {
  @apply shadow-md;
}

.data-table__mobile .card:focus {
  @apply outline-none ring-2 ring-primary ring-offset-2;
}

.data-table__pagination {
  @apply border-t border-base-300 pt-4;
}

/* Custom scrollbar for webkit browsers */
.data-table__scroll-container::-webkit-scrollbar {
  @apply w-2 h-2;
}

.data-table__scroll-container::-webkit-scrollbar-track {
  @apply bg-base-200 rounded;
}

.data-table__scroll-container::-webkit-scrollbar-thumb {
  @apply bg-base-300 rounded hover:bg-base-content/20;
}
</style>