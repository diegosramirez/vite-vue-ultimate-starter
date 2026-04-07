import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { useSearch } from '../useSearch'
import type { TableColumn } from '@/types/datatable'

interface TestData {
  id: number
  name: string
  email: string
  age: number
  status: string
  tags: string[]
}

describe('useSearch', () => {
  beforeEach(() => {
    vi.clearAllTimers()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllTimers()
  })

  const mockData: TestData[] = [
    { id: 1, name: 'John Doe', email: 'john@example.com', age: 30, status: 'active', tags: ['admin', 'user'] },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', age: 25, status: 'inactive', tags: ['user'] },
    { id: 3, name: 'Bob Johnson', email: 'bob@company.org', age: 35, status: 'active', tags: ['editor'] },
    { id: 4, name: 'Alice Brown', email: 'alice@test.com', age: 28, status: 'pending', tags: ['user', 'trial'] },
    { id: 5, name: 'Charlie Davis', email: 'charlie@example.com', age: 32, status: 'active', tags: ['admin'] }
  ]

  const mockColumns: TableColumn<TestData>[] = [
    { key: 'id', label: 'ID', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: false },
    { key: 'age', label: 'Age', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    {
      key: 'tags',
      label: 'Tags',
      sortable: false,
      formatter: (value: string[]) => value.join(', ')
    }
  ]

  it('initializes with empty search state', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, debouncedQuery, isLoading, searchState, hasActiveSearch } = useSearch(
      data,
      columns,
      300,
      emit
    )

    expect(searchQuery.value).toBe('')
    expect(debouncedQuery.value).toBe('')
    expect(isLoading.value).toBe(false)
    expect(searchState.value).toEqual({
      query: '',
      isLoading: false
    })
    expect(hasActiveSearch.value).toBe(false)
  })

  it('returns all data when no search query', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { filteredData } = useSearch(data, columns, 300, emit)

    expect(filteredData.value).toEqual(mockData)
    expect(filteredData.value).toHaveLength(5)
  })

  it('filters data based on search query after debounce', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData, isLoading, debouncedQuery } = useSearch(data, columns, 300, emit)

    // Set search query using the reactive property
    searchQuery.value = 'John'

    // Should be loading immediately
    expect(isLoading.value).toBe(true)

    // Fast-forward through debounce delay
    vi.advanceTimersByTime(300)
    await nextTick()

    // Should find John Doe
    expect(isLoading.value).toBe(false)
    expect(debouncedQuery.value).toBe('John')
    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].name).toBe('John Doe')
    expect(emit).toHaveBeenCalledWith('search-change', 'John')
  })

  it('searches across multiple columns', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(data, columns, 300, emit)

    // Search for email domain
    searchQuery.value = 'example.com'
    vi.advanceTimersByTime(300)
    await nextTick()

    // Should find entries with example.com email
    expect(filteredData.value).toHaveLength(3)
    const names = filteredData.value.map(item => item.name)
    expect(names).toContain('John Doe')
    expect(names).toContain('Jane Smith')
    expect(names).toContain('Charlie Davis')
  })

  it('handles case-insensitive search', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(data, columns, 300, emit)

    // Search with different cases
    searchQuery.value = 'ALICE'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].name).toBe('Alice Brown')

    // Try lowercase
    searchQuery.value = 'bob'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].name).toBe('Bob Johnson')
  })

  it('searches using custom formatter function', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(data, columns, 300, emit)

    // Search for a tag using the formatter
    searchQuery.value = 'admin'
    vi.advanceTimersByTime(300)
    await nextTick()

    // Should find entries with admin tag (formatted as comma-separated)
    expect(filteredData.value).toHaveLength(2)
    const names = filteredData.value.map(item => item.name)
    expect(names).toContain('John Doe')
    expect(names).toContain('Charlie Davis')
  })

  it('ignores null and undefined values during search', async () => {
    const dataWithNulls = ref([
      { id: 1, name: 'John Doe', email: null, age: 30, status: 'active', tags: ['admin'] },
      { id: 2, name: null, email: 'jane@example.com', age: 25, status: 'inactive', tags: ['user'] },
      { id: 3, name: 'Bob Johnson', email: undefined, age: 35, status: 'active', tags: ['editor'] }
    ] as any)

    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(dataWithNulls, columns, 300, emit)

    // Search for something that would match null fields if not handled
    searchQuery.value = 'null'
    vi.advanceTimersByTime(300)
    await nextTick()

    // Should not find anything since null/undefined are ignored
    expect(filteredData.value).toHaveLength(0)

    // Search for existing data
    searchQuery.value = 'John'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].name).toBe('John Doe')
  })

  it('updates result count correctly', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, resultCount } = useSearch(data, columns, 300, emit)

    // Initial count
    expect(resultCount.value).toBe(5)

    // Search that returns partial results
    searchQuery.value = 'active'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(resultCount.value).toBe(3) // 3 active users

    // Search that returns no results
    searchQuery.value = 'nonexistent'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(resultCount.value).toBe(0)
  })

  it('debounces search correctly with custom debounce time', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery } = useSearch(data, columns, 500, emit) // 500ms debounce

    searchQuery.value = 'test'

    // Should not emit immediately
    expect(emit).not.toHaveBeenCalled()

    // Should not emit after 300ms
    vi.advanceTimersByTime(300)
    expect(emit).not.toHaveBeenCalled()

    // Should emit after 500ms
    vi.advanceTimersByTime(200)
    await nextTick()

    expect(emit).toHaveBeenCalledWith('search-change', 'test')
  })

  it('cancels previous debounce when new search is triggered', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery } = useSearch(data, columns, 300, emit)

    // First search
    searchQuery.value = 'first'
    vi.advanceTimersByTime(200)

    // Second search before first completes
    searchQuery.value = 'second'
    vi.advanceTimersByTime(200)

    // Third search before second completes
    searchQuery.value = 'third'

    // Complete the final debounce
    vi.advanceTimersByTime(300)
    await nextTick()

    // Should only emit the last search
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenCalledWith('search-change', 'third')
  })

  it('clears search correctly', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, clearSearch, debouncedQuery, hasActiveSearch } = useSearch(
      data,
      columns,
      300,
      emit
    )

    // Set a search query
    searchQuery.value = 'test'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(hasActiveSearch.value).toBe(true)

    // Clear search
    clearSearch()

    expect(searchQuery.value).toBe('')
    expect(debouncedQuery.value).toBe('')
    expect(hasActiveSearch.value).toBe(false)
    expect(emit).toHaveBeenCalledWith('search-change', '')
  })

  it('handles rapid search input changes', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, isLoading } = useSearch(data, columns, 300, emit)

    // Rapid typing simulation
    const searches = ['j', 'jo', 'joh', 'john']

    searches.forEach((search, index) => {
      searchQuery.value = search
      if (index < searches.length - 1) {
        vi.advanceTimersByTime(50) // Quick typing
      }
    })

    // Should be loading during typing
    expect(isLoading.value).toBe(true)

    // Complete final debounce
    vi.advanceTimersByTime(300)
    await nextTick()

    // Should only emit final search
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenCalledWith('search-change', 'john')
    expect(isLoading.value).toBe(false)
  })

  it('trims whitespace from search query', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(data, columns, 300, emit)

    // Search with leading/trailing whitespace
    searchQuery.value = '  John  '
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].name).toBe('John Doe')
  })

  it('returns empty results for whitespace-only query', async () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData, hasActiveSearch } = useSearch(data, columns, 300, emit)

    // Search with only whitespace
    searchQuery.value = '   '
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toEqual(mockData) // Should return all data
    expect(hasActiveSearch.value).toBe(false) // Should not be considered active
  })

  it('cleans up debounce timer on cleanup', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, isLoading, cleanup } = useSearch(data, columns, 300, emit)

    // Start a search
    searchQuery.value = 'test'
    expect(isLoading.value).toBe(true) // Timer is active

    // Cleanup
    cleanup()

    // Advance timers - should not emit since cleanup was called
    vi.advanceTimersByTime(300)
    expect(emit).not.toHaveBeenCalled()
  })

  it('handles empty data array correctly', async () => {
    const data = ref([])
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData, resultCount } = useSearch(data, columns, 300, emit)

    searchQuery.value = 'anything'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(0)
    expect(resultCount.value).toBe(0)
    expect(emit).toHaveBeenCalledWith('search-change', 'anything')
  })

  it('maintains reactivity when data changes during search', async () => {
    const data = ref(mockData.slice(0, 3)) // Start with 3 items
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(data, columns, 300, emit)

    // Search for 'example.com'
    searchQuery.value = 'example.com'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(2) // John and Jane

    // Add more data
    data.value = mockData // Now has 5 items
    await nextTick()

    // Should automatically refilter with new data
    expect(filteredData.value).toHaveLength(3) // John, Jane, and Charlie
  })

  it('handles searches with special characters', async () => {
    const specialData = ref([
      { id: 1, name: 'User@Domain', email: 'test+tag@example.com', age: 30, status: 'active', tags: ['test'] },
      { id: 2, name: 'User (Admin)', email: 'admin@example.com', age: 25, status: 'active', tags: ['admin'] }
    ] as TestData[])

    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { searchQuery, filteredData } = useSearch(specialData, columns, 300, emit)

    // Search for email with special characters
    searchQuery.value = 'test+tag'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].email).toBe('test+tag@example.com')

    // Search for name with parentheses
    searchQuery.value = '(Admin)'
    vi.advanceTimersByTime(300)
    await nextTick()

    expect(filteredData.value).toHaveLength(1)
    expect(filteredData.value[0].name).toBe('User (Admin)')
  })

  it('performance: handles large datasets efficiently', async () => {
    const largeData = ref(
      Array.from({ length: 10000 }, (_, i) => ({
        id: i + 1,
        name: `User ${i + 1}`,
        email: `user${i + 1}@example.com`,
        age: 20 + (i % 60),
        status: i % 3 === 0 ? 'active' : 'inactive',
        tags: [`tag${i % 10}`]
      }))
    )

    const columns = ref(mockColumns)
    const emit = vi.fn()

    const startTime = performance.now()
    const { searchQuery, filteredData } = useSearch(largeData, columns, 300, emit)

    searchQuery.value = 'User 1'
    vi.advanceTimersByTime(300)
    await nextTick()

    const endTime = performance.now()
    const executionTime = endTime - startTime

    // Should complete within reasonable time (this is a rough benchmark)
    expect(executionTime).toBeLessThan(100) // 100ms should be more than enough
    expect(filteredData.value.length).toBeGreaterThan(0)
    expect(filteredData.value.length).toBeLessThan(largeData.value.length)
  })
})