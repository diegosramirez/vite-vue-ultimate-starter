import { mount } from '@vue/test-utils'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import DataTable from '../DataTable.vue'
import type { TableColumn } from '@/types/datatable'

// Mock window.analytics
Object.defineProperty(window, 'analytics', {
  value: {
    track: vi.fn()
  },
  writable: true
})

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn()
}))

// Test data
interface TestData {
  id: number
  name: string
  age: number
  email: string
}

const mockData: TestData[] = [
  { id: 1, name: 'John Doe', age: 30, email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', age: 25, email: 'jane@example.com' },
  { id: 3, name: 'Bob Johnson', age: 35, email: 'bob@example.com' },
  { id: 4, name: 'Alice Brown', age: 28, email: 'alice@example.com' },
  { id: 5, name: 'Charlie Davis', age: 32, email: 'charlie@example.com' }
]

const mockColumns: TableColumn<TestData>[] = [
  { key: 'id', label: 'ID', sortable: true },
  { key: 'name', label: 'Name', sortable: true },
  { key: 'age', label: 'Age', sortable: true },
  { key: 'email', label: 'Email', sortable: false }
]

describe('DataTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Mock window width for responsive tests
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders properly with basic props', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns
      }
    })

    expect(wrapper.find('.data-table').exists()).toBe(true)
    expect(wrapper.find('table').exists()).toBe(true)
    expect(wrapper.findAll('th')).toHaveLength(mockColumns.length)
    expect(wrapper.findAll('tbody tr')).toHaveLength(mockData.length)
  })

  it('displays correct column headers', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns
      }
    })

    const headers = wrapper.findAll('th')
    mockColumns.forEach((column, index) => {
      expect(headers[index].text()).toContain(column.label)
    })
  })

  it('displays correct data in cells', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns
      }
    })

    const firstRow = wrapper.findAll('tbody tr')[0]
    const cells = firstRow.findAll('td')

    expect(cells[0].text()).toBe('1')
    expect(cells[1].text()).toBe('John Doe')
    expect(cells[2].text()).toBe('30')
    expect(cells[3].text()).toBe('john@example.com')
  })

  it('shows search input when searchable is true', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        searchable: true
      }
    })

    expect(wrapper.find('#table-search').exists()).toBe(true)
    expect(wrapper.find('.data-table__search-section').exists()).toBe(true)
  })

  it('filters data when searching', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        searchable: true
      }
    })

    const searchInput = wrapper.find('#table-search')
    await searchInput.setValue('John')

    // Wait for debounce
    await new Promise(resolve => setTimeout(resolve, 350))
    await nextTick()

    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(1)
    expect(rows[0].text()).toContain('John Doe')
  })

  it('emits search-change event when searching', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        searchable: true
      }
    })

    const searchInput = wrapper.find('#table-search')
    await searchInput.setValue('John')

    // Wait for debounce
    await new Promise(resolve => setTimeout(resolve, 350))

    expect(wrapper.emitted('search-change')).toBeTruthy()
    expect(wrapper.emitted('search-change')![0]).toEqual(['John'])
  })

  it('handles sorting when column header is clicked', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        sortable: true
      }
    })

    const nameHeader = wrapper.findAll('th')[1]
    expect(nameHeader.text()).toContain('Name')

    await nameHeader.trigger('click')

    expect(wrapper.emitted('sort-change')).toBeTruthy()
    const sortEvent = wrapper.emitted('sort-change')![0][0] as any
    expect(sortEvent.column).toBe('name')
    expect(sortEvent.direction).toBe('asc')
  })

  it('cycles through sort states correctly', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        sortable: true
      }
    })

    const nameHeader = wrapper.findAll('th')[1]

    // First click - ascending
    await nameHeader.trigger('click')
    let sortEvent = wrapper.emitted('sort-change')![0][0] as any
    expect(sortEvent.direction).toBe('asc')

    // Second click - descending
    await nameHeader.trigger('click')
    sortEvent = wrapper.emitted('sort-change')![1][0] as any
    expect(sortEvent.direction).toBe('desc')

    // Third click - no sort
    await nameHeader.trigger('click')
    sortEvent = wrapper.emitted('sort-change')![2][0] as any
    expect(sortEvent.column).toBeNull()
    expect(sortEvent.direction).toBeNull()
  })

  it('does not sort non-sortable columns', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        sortable: true
      }
    })

    const emailHeader = wrapper.findAll('th')[3] // Email column is not sortable
    await emailHeader.trigger('click')

    expect(wrapper.emitted('sort-change')).toBeFalsy()
  })

  it('displays pagination controls when paginated is true', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        paginated: true
      }
    })

    expect(wrapper.find('.data-table__pagination').exists()).toBe(true)
    expect(wrapper.find('select').exists()).toBe(true) // Rows per page selector
    expect(wrapper.find('.btn-group').exists()).toBe(true) // Page navigation buttons
  })

  it('changes page when pagination button is clicked', async () => {
    // Create more data for pagination
    const largeData = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1,
      name: `User ${i + 1}`,
      age: 25 + (i % 10),
      email: `user${i + 1}@example.com`
    }))

    const wrapper = mount(DataTable, {
      props: {
        data: largeData,
        columns: mockColumns,
        paginated: true,
        initialRowsPerPage: 10
      }
    })

    // Find and click "next" button
    const nextButton = wrapper.find('[aria-label="Go to next page"]')
    await nextButton.trigger('click')

    expect(wrapper.emitted('page-change')).toBeTruthy()
    const pageEvent = wrapper.emitted('page-change')![0][0] as any
    expect(pageEvent.currentPage).toBe(2)
  })

  it('changes rows per page when dropdown is changed', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        paginated: true,
        rowsPerPageOptions: [10, 25, 50]
      }
    })

    const select = wrapper.find('select')
    await select.setValue('50')

    expect(wrapper.emitted('page-change')).toBeTruthy()
  })

  it('emits row-click event when row is clicked', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns
      }
    })

    const firstRow = wrapper.findAll('tbody tr')[0]
    await firstRow.trigger('click')

    expect(wrapper.emitted('row-click')).toBeTruthy()
    expect(wrapper.emitted('row-click')![0][0]).toEqual(mockData[0])
    expect(wrapper.emitted('row-click')![0][1]).toBe(0)
  })

  it('displays empty state when no data', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: [],
        columns: mockColumns,
        emptyStateText: 'Custom empty message'
      }
    })

    expect(wrapper.text()).toContain('Custom empty message')
  })

  it('displays loading state when loading is true', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        loading: true
      }
    })

    expect(wrapper.find('.loading').exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading...')
    expect(wrapper.find('.data-table--loading').exists()).toBe(true)
  })

  it('uses formatter function for column display', () => {
    const columnsWithFormatter: TableColumn<TestData>[] = [
      ...mockColumns,
      {
        key: 'age',
        label: 'Age Group',
        formatter: (value: number) => value >= 30 ? 'Senior' : 'Junior'
      }
    ]

    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: columnsWithFormatter
      }
    })

    const firstRow = wrapper.findAll('tbody tr')[0]
    const ageCell = firstRow.findAll('td')[4] // New formatted age column
    expect(ageCell.text()).toBe('Junior') // John Doe is 30, so Senior... wait, let me check
    // John Doe is 30, so it should be 'Senior'
    expect(ageCell.text()).toBe('Senior')
  })

  it('switches to mobile view when window width is below breakpoint', async () => {
    // Mock window width to mobile size
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 600
    })

    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        mobileBreakpoint: 768
      }
    })

    // Trigger resize event
    window.dispatchEvent(new Event('resize'))
    await nextTick()

    expect(wrapper.find('.data-table__mobile').exists()).toBe(true)
    expect(wrapper.find('.data-table__desktop').exists()).toBe(false)
  })

  it('handles keyboard navigation on sortable columns', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        sortable: true
      }
    })

    const nameHeader = wrapper.findAll('th')[1]

    await nameHeader.trigger('keydown.enter')
    expect(wrapper.emitted('sort-change')).toBeTruthy()

    await nameHeader.trigger('keydown.space')
    expect(wrapper.emitted('sort-change')).toHaveLength(2)
  })

  it('handles escape key to clear search', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        searchable: true
      }
    })

    const searchInput = wrapper.find('#table-search')
    await searchInput.setValue('test')
    await searchInput.trigger('keydown.escape')

    // Check that search was cleared
    expect(searchInput.element.value).toBe('')
  })

  it('sets correct ARIA attributes for accessibility', () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        sortable: true
      }
    })

    // Check table has proper role
    const table = wrapper.find('[role="grid"]')
    expect(table.exists()).toBe(true)

    // Check column headers have proper ARIA attributes
    const sortableHeader = wrapper.findAll('th')[1]
    expect(sortableHeader.attributes('aria-sort')).toBe('none')
    expect(sortableHeader.attributes('role')).toBe('columnheader')

    // Check rows have proper role
    const rows = wrapper.findAll('tbody tr')
    expect(rows[0].attributes('role')).toBe('row')

    // Check cells have proper role
    const cells = rows[0].findAll('td')
    expect(cells[0].attributes('role')).toBe('gridcell')
  })

  it('tracks performance analytics when data is large', async () => {
    const largeData = Array.from({ length: 1000 }, (_, i) => ({
      id: i + 1,
      name: `User ${i + 1}`,
      age: 25 + (i % 10),
      email: `user${i + 1}@example.com`
    }))

    mount(DataTable, {
      props: {
        data: largeData,
        columns: mockColumns
      }
    })

    await nextTick()

    expect(window.analytics.track).toHaveBeenCalledWith('datatable_rendered',
      expect.objectContaining({
        rows_count: 1000,
        viewport_type: 'desktop'
      })
    )
  })

  it('virtual scrolling is enabled for large datasets', () => {
    const largeData = Array.from({ length: 500 }, (_, i) => ({
      id: i + 1,
      name: `User ${i + 1}`,
      age: 25 + (i % 10),
      email: `user${i + 1}@example.com`
    }))

    const wrapper = mount(DataTable, {
      props: {
        data: largeData,
        columns: mockColumns,
        virtualScrolling: true
      }
    })

    const scrollContainer = wrapper.find('.data-table__scroll-container')
    expect(scrollContainer.attributes('style')).toContain('height: 400px')
  })

  it('clears search when clear button is clicked', async () => {
    const wrapper = mount(DataTable, {
      props: {
        data: mockData,
        columns: mockColumns,
        searchable: true
      }
    })

    const searchInput = wrapper.find('#table-search')
    await searchInput.setValue('John')

    // Wait for debounce and check clear button appears
    await new Promise(resolve => setTimeout(resolve, 350))
    await nextTick()

    const clearButton = wrapper.find('[aria-label="Clear search"]')
    expect(clearButton.exists()).toBe(true)

    await clearButton.trigger('click')
    expect(searchInput.element.value).toBe('')
  })
})