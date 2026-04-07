import { ref, computed, watch, readonly, type Ref } from 'vue'
import type { PaginationState } from '@/types/datatable'

export function usePagination<T = any>(
  data: Ref<T[]>,
  initialRowsPerPage = 25,
  rowsPerPageOptions = [10, 25, 50],
  emit: (event: 'page-change', pagination: PaginationState) => void
) {
  const currentPage = ref(1)
  const rowsPerPage = ref(initialRowsPerPage)

  const totalPages = computed(() => {
    return Math.ceil(data.value.length / rowsPerPage.value)
  })

  const startIndex = computed(() => {
    return (currentPage.value - 1) * rowsPerPage.value
  })

  const endIndex = computed(() => {
    return Math.min(startIndex.value + rowsPerPage.value, data.value.length)
  })

  const paginatedData = computed(() => {
    return data.value.slice(startIndex.value, endIndex.value)
  })

  const paginationState = computed<PaginationState>(() => ({
    currentPage: currentPage.value,
    rowsPerPage: rowsPerPage.value,
    totalRows: data.value.length
  }))

  const canGoPrevious = computed(() => currentPage.value > 1)
  const canGoNext = computed(() => currentPage.value < totalPages.value)

  const visiblePages = computed(() => {
    const delta = 2
    const range = []
    const rangeWithDots = []

    for (
      let i = Math.max(2, currentPage.value - delta);
      i <= Math.min(totalPages.value - 1, currentPage.value + delta);
      i++
    ) {
      range.push(i)
    }

    if (currentPage.value - delta > 2) {
      rangeWithDots.push(1, '...')
    } else {
      rangeWithDots.push(1)
    }

    rangeWithDots.push(...range)

    if (currentPage.value + delta < totalPages.value - 1) {
      rangeWithDots.push('...', totalPages.value)
    } else if (totalPages.value > 1) {
      rangeWithDots.push(totalPages.value)
    }

    return rangeWithDots.filter((page, index, arr) => {
      // Remove duplicate 1's and last pages
      return index === 0 || page !== arr[index - 1]
    })
  })

  // Watch for data changes and adjust current page if needed
  watch(
    () => data.value.length,
    (newLength) => {
      if (newLength === 0) {
        currentPage.value = 1
        return
      }

      const maxPage = Math.ceil(newLength / rowsPerPage.value)
      if (currentPage.value > maxPage) {
        currentPage.value = Math.max(1, maxPage)
      }
    },
    { immediate: true }
  )

  // Emit pagination changes
  watch(
    paginationState,
    (newState) => {
      emit('page-change', newState)
    },
    { deep: true }
  )

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page
    }
  }

  const goToPrevious = () => {
    if (canGoPrevious.value) {
      currentPage.value--
    }
  }

  const goToNext = () => {
    if (canGoNext.value) {
      currentPage.value++
    }
  }

  const goToFirst = () => {
    currentPage.value = 1
  }

  const goToLast = () => {
    currentPage.value = totalPages.value
  }

  const setRowsPerPage = (rows: number) => {
    if (rowsPerPageOptions.includes(rows)) {
      // Maintain relative position when changing page size
      const currentFirstItem = startIndex.value + 1
      rowsPerPage.value = rows
      currentPage.value = Math.max(1, Math.ceil(currentFirstItem / rows))
    }
  }

  const getPageInfo = () => {
    return {
      from: data.value.length === 0 ? 0 : startIndex.value + 1,
      to: endIndex.value,
      total: data.value.length
    }
  }

  return {
    currentPage: readonly(currentPage),
    rowsPerPage: readonly(rowsPerPage),
    totalPages,
    paginatedData,
    paginationState,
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
  }
}