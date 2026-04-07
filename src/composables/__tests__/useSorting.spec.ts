import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { useSorting } from '../useSorting'
import type { TableColumn } from '@/types/datatable'

interface TestData {
  id: number
  name: string
  age: number
  active: boolean
}

describe('useSorting', () => {
  const mockData: TestData[] = [
    { id: 3, name: 'Charlie', age: 35, active: true },
    { id: 1, name: 'Alice', age: 25, active: false },
    { id: 2, name: 'Bob', age: 30, active: true },
    { id: 4, name: 'Diana', age: 28, active: false }
  ]

  const mockColumns: TableColumn<TestData>[] = [
    { key: 'id', label: 'ID', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'age', label: 'Age', sortable: true },
    { key: 'active', label: 'Active', sortable: false }
  ]

  it('initializes with no sort applied', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { sortState, sortedData } = useSorting(data, columns, emit)

    expect(sortState.value.column).toBeNull()
    expect(sortState.value.direction).toBeNull()
    expect(sortedData.value).toEqual(mockData)
  })

  it('sorts data in ascending order when column is clicked first time', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData } = useSorting(data, columns, emit)

    handleSort('name')

    const sorted = sortedData.value
    expect(sorted[0].name).toBe('Alice')
    expect(sorted[1].name).toBe('Bob')
    expect(sorted[2].name).toBe('Charlie')
    expect(sorted[3].name).toBe('Diana')
  })

  it('sorts data in descending order when column is clicked second time', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData } = useSorting(data, columns, emit)

    // First click - ascending
    handleSort('name')
    // Second click - descending
    handleSort('name')

    const sorted = sortedData.value
    expect(sorted[0].name).toBe('Diana')
    expect(sorted[1].name).toBe('Charlie')
    expect(sorted[2].name).toBe('Bob')
    expect(sorted[3].name).toBe('Alice')
  })

  it('clears sort when column is clicked third time', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData, sortState } = useSorting(data, columns, emit)

    // Three clicks should cycle through: asc -> desc -> none
    handleSort('name')
    handleSort('name')
    handleSort('name')

    expect(sortState.value.column).toBeNull()
    expect(sortState.value.direction).toBeNull()
    expect(sortedData.value).toEqual(mockData)
  })

  it('sorts numeric data correctly', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData } = useSorting(data, columns, emit)

    handleSort('age')

    const sorted = sortedData.value
    expect(sorted[0].age).toBe(25)
    expect(sorted[1].age).toBe(28)
    expect(sorted[2].age).toBe(30)
    expect(sorted[3].age).toBe(35)
  })

  it('handles sorting of null/undefined values correctly', () => {
    const dataWithNulls = ref([
      { id: 1, name: 'Alice', age: 25, active: true },
      { id: 2, name: null, age: 30, active: true },
      { id: 3, name: 'Charlie', age: null, active: true },
      { id: 4, name: undefined, age: 35, active: false }
    ] as any)

    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData } = useSorting(dataWithNulls, columns, emit)

    handleSort('name')
    const sorted = sortedData.value

    // Null values should come first in ascending order
    expect(sorted[0].name).toBeNull()
    expect(sorted[1].name).toBeUndefined()
    expect(sorted[2].name).toBe('Alice')
    expect(sorted[3].name).toBe('Charlie')
  })

  it('does not sort non-sortable columns', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData } = useSorting(data, columns, emit)

    handleSort('active') // This column is not sortable

    expect(sortedData.value).toEqual(mockData)
    expect(emit).not.toHaveBeenCalled()
  })

  it('emits sort-change event when sorting', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort } = useSorting(data, columns, emit)

    handleSort('name')

    expect(emit).toHaveBeenCalledWith('sort-change', {
      column: 'name',
      direction: 'asc'
    })
  })

  it('returns correct sort icon based on current sort state', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, getSortIcon } = useSorting(data, columns, emit)

    // No sort
    expect(getSortIcon('name')).toBe('sort')

    // Ascending
    handleSort('name')
    expect(getSortIcon('name')).toBe('sort-up')

    // Descending
    handleSort('name')
    expect(getSortIcon('name')).toBe('sort-down')

    // Different column should show default
    expect(getSortIcon('age')).toBe('sort')
  })

  it('correctly identifies sorted columns', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, isSorted } = useSorting(data, columns, emit)

    expect(isSorted('name')).toBe(false)

    handleSort('name')
    expect(isSorted('name')).toBe(true)
    expect(isSorted('age')).toBe(false)
  })

  it('resets sort correctly', () => {
    const data = ref(mockData)
    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, resetSort, sortState, sortedData } = useSorting(data, columns, emit)

    // Set a sort
    handleSort('name')
    expect(sortState.value.column).toBe('name')

    // Reset
    resetSort()
    expect(sortState.value.column).toBeNull()
    expect(sortState.value.direction).toBeNull()
    expect(sortedData.value).toEqual(mockData)
    expect(emit).toHaveBeenLastCalledWith('sort-change', { column: null, direction: null })
  })

  it('handles mixed string and number comparison gracefully', () => {
    const mixedData = ref([
      { id: '3', name: 'Charlie', age: '35', active: true },
      { id: '1', name: 'Alice', age: '25', active: false },
      { id: '10', name: 'Bob', age: '30', active: true }
    ] as any)

    const columns = ref(mockColumns)
    const emit = vi.fn()

    const { handleSort, sortedData } = useSorting(mixedData, columns, emit)

    handleSort('id')

    const sorted = sortedData.value
    expect(sorted[0].id).toBe('1')
    expect(sorted[1].id).toBe('3')
    expect(sorted[2].id).toBe('10')
  })
})