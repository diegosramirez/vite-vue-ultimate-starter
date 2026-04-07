import { ref, computed, readonly, type Ref } from 'vue'
import type { SortState, TableColumn } from '@/types/datatable'

export function useSorting<T = any>(
  data: Ref<T[]>,
  columns: Ref<TableColumn<T>[]>,
  emit: (event: 'sort-change', sort: SortState) => void
) {
  const sortState = ref<SortState>({
    column: null,
    direction: null
  })

  const sortedData = computed(() => {
    if (!sortState.value.column || !sortState.value.direction) {
      return data.value
    }

    const column = columns.value.find(col => col.key === sortState.value.column)
    if (!column || !column.sortable) {
      return data.value
    }

    return [...data.value].sort((a, b) => {
      const aValue = a[sortState.value.column as keyof T]
      const bValue = b[sortState.value.column as keyof T]

      // Handle null/undefined values
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return sortState.value.direction === 'asc' ? -1 : 1
      if (bValue == null) return sortState.value.direction === 'asc' ? 1 : -1

      // Convert to strings for comparison if needed
      const aStr = typeof aValue === 'string' ? aValue : String(aValue)
      const bStr = typeof bValue === 'string' ? bValue : String(bValue)

      // Try numeric comparison first
      const aNum = Number(aStr)
      const bNum = Number(bStr)

      if (!isNaN(aNum) && !isNaN(bNum)) {
        const result = aNum - bNum
        return sortState.value.direction === 'asc' ? result : -result
      }

      // Fall back to string comparison
      const result = aStr.localeCompare(bStr)
      return sortState.value.direction === 'asc' ? result : -result
    })
  })

  const handleSort = (columnKey: keyof T) => {
    const column = columns.value.find(col => col.key === columnKey)
    if (!column || !column.sortable) return

    if (sortState.value.column === columnKey) {
      // Cycle through: asc -> desc -> null
      if (sortState.value.direction === 'asc') {
        sortState.value.direction = 'desc'
      } else if (sortState.value.direction === 'desc') {
        sortState.value.column = null
        sortState.value.direction = null
      }
    } else {
      sortState.value.column = String(columnKey)
      sortState.value.direction = 'asc'
    }

    emit('sort-change', { ...sortState.value })
  }

  const getSortIcon = (columnKey: keyof T) => {
    if (sortState.value.column !== columnKey) {
      return 'sort'
    }
    return sortState.value.direction === 'asc' ? 'sort-up' : 'sort-down'
  }

  const isSorted = (columnKey: keyof T) => {
    return sortState.value.column === columnKey
  }

  const resetSort = () => {
    sortState.value = { column: null, direction: null }
    emit('sort-change', { ...sortState.value })
  }

  return {
    sortState: readonly(sortState),
    sortedData,
    handleSort,
    getSortIcon,
    isSorted,
    resetSort
  }
}