import { describe, it, expect, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { usePagination } from '../usePagination'

interface TestData {
  id: number
  name: string
}

describe('usePagination', () => {
  const createMockData = (count: number): TestData[] => {
    return Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: `Item ${i + 1}`
    }))
  }

  it('initializes with correct default values', () => {
    const data = ref(createMockData(50))
    const emit = vi.fn()

    const {
      currentPage,
      rowsPerPage,
      totalPages,
      paginationState
    } = usePagination(data, 25, [10, 25, 50], emit)

    expect(currentPage.value).toBe(1)
    expect(rowsPerPage.value).toBe(25)
    expect(totalPages.value).toBe(2) // 50 items / 25 per page = 2 pages
    expect(paginationState.value).toEqual({
      currentPage: 1,
      rowsPerPage: 25,
      totalRows: 50
    })
  })

  it('calculates paginated data correctly', () => {
    const data = ref(createMockData(30))
    const emit = vi.fn()

    const { paginatedData } = usePagination(data, 10, [10, 25, 50], emit)

    expect(paginatedData.value).toHaveLength(10)
    expect(paginatedData.value[0].id).toBe(1)
    expect(paginatedData.value[9].id).toBe(10)
  })

  it('navigates to next page correctly', () => {
    const data = ref(createMockData(30))
    const emit = vi.fn()

    const {
      currentPage,
      paginatedData,
      goToNext,
      canGoNext
    } = usePagination(data, 10, [10, 25, 50], emit)

    expect(canGoNext.value).toBe(true)
    goToNext()

    expect(currentPage.value).toBe(2)
    expect(paginatedData.value[0].id).toBe(11)
    expect(paginatedData.value[9].id).toBe(20)
  })

  it('navigates to previous page correctly', () => {
    const data = ref(createMockData(30))
    const emit = vi.fn()

    const {
      currentPage,
      goToNext,
      goToPrevious,
      canGoPrevious
    } = usePagination(data, 10, [10, 25, 50], emit)

    // Go to page 2 first
    goToNext()
    expect(currentPage.value).toBe(2)
    expect(canGoPrevious.value).toBe(true)

    // Then go back to page 1
    goToPrevious()
    expect(currentPage.value).toBe(1)
    expect(canGoPrevious.value).toBe(false)
  })

  it('goes to first and last pages correctly', () => {
    const data = ref(createMockData(50))
    const emit = vi.fn()

    const {
      currentPage,
      totalPages,
      goToFirst,
      goToLast,
      goToPage
    } = usePagination(data, 10, [10, 25, 50], emit)

    // Go to middle page first
    goToPage(3)
    expect(currentPage.value).toBe(3)

    // Go to last page
    goToLast()
    expect(currentPage.value).toBe(totalPages.value) // Should be 5

    // Go to first page
    goToFirst()
    expect(currentPage.value).toBe(1)
  })

  it('handles navigation boundaries correctly', () => {
    const data = ref(createMockData(10))
    const emit = vi.fn()

    const {
      currentPage,
      goToPrevious,
      goToNext,
      canGoPrevious,
      canGoNext
    } = usePagination(data, 10, [10, 25, 50], emit)

    // At first page
    expect(canGoPrevious.value).toBe(false)
    expect(canGoNext.value).toBe(false) // Only 1 page total

    goToPrevious() // Should not change
    expect(currentPage.value).toBe(1)

    goToNext() // Should not change
    expect(currentPage.value).toBe(1)
  })

  it('changes rows per page and maintains relative position', () => {
    const data = ref(createMockData(50))
    const emit = vi.fn()

    const {
      currentPage,
      rowsPerPage,
      setRowsPerPage,
      goToPage
    } = usePagination(data, 10, [10, 25, 50], emit)

    // Go to page 3 (showing items 21-30)
    goToPage(3)
    expect(currentPage.value).toBe(3)

    // Change to 25 per page
    setRowsPerPage(25)
    expect(rowsPerPage.value).toBe(25)
    expect(currentPage.value).toBe(1) // Item 21 is now on page 1
  })

  it('adjusts current page when data length changes', async () => {
    const data = ref(createMockData(50))
    const emit = vi.fn()

    const { currentPage, goToLast } = usePagination(data, 10, [10, 25, 50], emit)

    // Go to last page (page 5)
    goToLast()
    expect(currentPage.value).toBe(5)

    // Reduce data to only 25 items
    data.value = createMockData(25)
    await nextTick()

    // Current page should adjust to valid range (max page is now 3)
    expect(currentPage.value).toBe(3)
  })

  it('handles empty data correctly', async () => {
    const data = ref(createMockData(10))
    const emit = vi.fn()

    const {
      currentPage,
      paginatedData,
      totalPages,
      getPageInfo
    } = usePagination(data, 10, [10, 25, 50], emit)

    // Set data to empty
    data.value = []
    await nextTick()

    expect(currentPage.value).toBe(1)
    expect(paginatedData.value).toHaveLength(0)
    expect(totalPages.value).toBe(0)

    const pageInfo = getPageInfo()
    expect(pageInfo.from).toBe(0)
    expect(pageInfo.to).toBe(0)
    expect(pageInfo.total).toBe(0)
  })

  it('calculates visible pages correctly', () => {
    const data = ref(createMockData(100))
    const emit = vi.fn()

    const { visiblePages, goToPage } = usePagination(data, 10, [10, 25, 50], emit)

    // At first page
    expect(visiblePages.value).toContain(1)
    expect(visiblePages.value).toContain('...')
    expect(visiblePages.value).toContain(10)

    // Go to middle page
    goToPage(5)
    const middlePages = visiblePages.value
    expect(middlePages).toContain(1)
    expect(middlePages).toContain('...')
    expect(middlePages).toContain(5)
    expect(middlePages).toContain(10)

    // Go to last page
    goToPage(10)
    const lastPages = visiblePages.value
    expect(lastPages).toContain(1)
    expect(lastPages).toContain('...')
    expect(lastPages).toContain(10)
  })

  it('returns correct page info', () => {
    const data = ref(createMockData(25))
    const emit = vi.fn()

    const { getPageInfo, goToNext } = usePagination(data, 10, [10, 25, 50], emit)

    // Page 1
    let pageInfo = getPageInfo()
    expect(pageInfo).toEqual({
      from: 1,
      to: 10,
      total: 25
    })

    // Page 2
    goToNext()
    pageInfo = getPageInfo()
    expect(pageInfo).toEqual({
      from: 11,
      to: 20,
      total: 25
    })

    // Page 3 (partial)
    goToNext()
    pageInfo = getPageInfo()
    expect(pageInfo).toEqual({
      from: 21,
      to: 25,
      total: 25
    })
  })

  it('emits page-change event when pagination state changes', async () => {
    const data = ref(createMockData(30))
    const emit = vi.fn()

    const { goToNext, setRowsPerPage } = usePagination(data, 10, [10, 25, 50], emit)

    // Clear initial emissions
    emit.mockClear()

    // Navigate to next page
    goToNext()
    await nextTick()

    expect(emit).toHaveBeenCalledWith('page-change', expect.objectContaining({
      currentPage: 2,
      rowsPerPage: 10,
      totalRows: 30
    }))

    // Change rows per page
    emit.mockClear()
    setRowsPerPage(25)
    await nextTick()

    expect(emit).toHaveBeenCalledWith('page-change', expect.objectContaining({
      currentPage: 1,
      rowsPerPage: 25,
      totalRows: 30
    }))
  })

  it('does not change page when invalid page is requested', () => {
    const data = ref(createMockData(20))
    const emit = vi.fn()

    const { currentPage, goToPage } = usePagination(data, 10, [10, 25, 50], emit)

    // Try to go to invalid pages
    goToPage(0) // Too low
    expect(currentPage.value).toBe(1)

    goToPage(5) // Too high (only 2 pages exist)
    expect(currentPage.value).toBe(1)

    // Try valid page
    goToPage(2)
    expect(currentPage.value).toBe(2)
  })

  it('does not set invalid rows per page', () => {
    const data = ref(createMockData(30))
    const emit = vi.fn()

    const { rowsPerPage, setRowsPerPage } = usePagination(data, 10, [10, 25, 50], emit)

    // Try to set invalid rows per page
    setRowsPerPage(15) // Not in options
    expect(rowsPerPage.value).toBe(10) // Should remain unchanged

    // Set valid rows per page
    setRowsPerPage(25)
    expect(rowsPerPage.value).toBe(25)
  })
})