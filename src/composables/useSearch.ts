import { ref, computed, watch, nextTick, readonly, type Ref } from 'vue'
import type { SearchState, TableColumn } from '@/types/datatable'

export function useSearch<T = any>(
  data: Ref<T[]>,
  columns: Ref<TableColumn<T>[]>,
  debounceMs = 300,
  emit: (event: 'search-change', query: string) => void
) {
  const searchQuery = ref('')
  const debouncedQuery = ref('')
  const isLoading = ref(false)
  let debounceTimer: NodeJS.Timeout | null = null

  const searchState = computed<SearchState>(() => ({
    query: debouncedQuery.value,
    isLoading: isLoading.value
  }))

  const filteredData = computed(() => {
    if (!debouncedQuery.value.trim()) {
      return data.value
    }

    const query = debouncedQuery.value.toLowerCase().trim()

    return data.value.filter((row) => {
      return columns.value.some((column) => {
        const value = row[column.key]
        if (value == null) return false

        let searchableValue = ''

        // Use formatter if available
        if (column.formatter) {
          searchableValue = column.formatter(value, row).toLowerCase()
        } else {
          searchableValue = String(value).toLowerCase()
        }

        return searchableValue.includes(query)
      })
    })
  })

  const resultCount = computed(() => filteredData.value.length)

  // Debounced search implementation
  watch(searchQuery, (newQuery) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }

    isLoading.value = true

    debounceTimer = setTimeout(async () => {
      debouncedQuery.value = newQuery
      await nextTick()
      isLoading.value = false
      emit('search-change', newQuery)
    }, debounceMs)
  })

  // Clean up timer on unmount
  const cleanup = () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
  }

  const clearSearch = () => {
    searchQuery.value = ''
    debouncedQuery.value = ''
    isLoading.value = false

    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }

    emit('search-change', '')
  }

  const setSearchQuery = (query: string) => {
    searchQuery.value = query
  }

  const hasActiveSearch = computed(() => debouncedQuery.value.trim().length > 0)

  return {
    searchQuery,
    debouncedQuery: readonly(debouncedQuery),
    isLoading: readonly(isLoading),
    searchState,
    filteredData,
    resultCount,
    hasActiveSearch,
    setSearchQuery,
    clearSearch,
    cleanup
  }
}