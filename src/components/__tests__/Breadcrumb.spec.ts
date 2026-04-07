import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import BreadcrumbNav from '../BreadcrumbNav.vue'
import type { BreadcrumbItem } from '../../types/breadcrumb'

// Mock window.location for testing
const mockLocation = {
  pathname: '/test/path'
}
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
})

describe('Breadcrumb', () => {
  const defaultItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    { label: 'Category', href: '/category' },
    { label: 'Subcategory', href: '/category/subcategory' },
    { label: 'Current Page' }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('renders properly with valid items', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      expect(wrapper.find('nav').exists()).toBe(true)
      expect(wrapper.find('ol').exists()).toBe(true)
      expect(wrapper.findAll('li')).toHaveLength(4)
    })

    it('renders semantic HTML with proper ARIA attributes', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const nav = wrapper.find('nav')
      expect(nav.attributes('role')).toBe('navigation')
      expect(nav.attributes('aria-label')).toBe('Breadcrumb')
    })

    it('renders links for items with href and text for current item', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const links = wrapper.findAll('a')
      const textSpans = wrapper.findAll('span[aria-current="page"]')

      expect(links).toHaveLength(3) // First three items have hrefs
      expect(textSpans).toHaveLength(1) // Last item is current page
      expect(textSpans[0].text()).toBe('Current Page')
    })

    it('applies aria-current="page" to the last item', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const currentItem = wrapper.find('span[aria-current="page"]')
      expect(currentItem.exists()).toBe(true)
      expect(currentItem.text()).toBe('Current Page')
    })

    it('includes title attributes for accessibility', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const links = wrapper.findAll('a')
      const currentSpan = wrapper.find('span[aria-current="page"]')

      links.forEach((link, index) => {
        expect(link.attributes('title')).toBe(defaultItems[index].label)
      })

      expect(currentSpan.attributes('title')).toBe('Current Page')
    })
  })

  describe('Separators', () => {
    it('renders separators between items', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const separators = wrapper.findAll('span[aria-hidden="true"]')
      expect(separators).toHaveLength(3) // n-1 separators for n items
    })

    it('includes both desktop and mobile separators', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const desktopSeparators = wrapper.findAll('span').filter(el =>
        el.text() === '/' && el.classes().some(cls => cls.includes('separatorDesktop'))
      )
      const mobileSeparators = wrapper.findAll('span').filter(el =>
        el.text() === '〉' && el.classes().some(cls => cls.includes('separatorMobile'))
      )

      expect(desktopSeparators).toHaveLength(3)
      expect(mobileSeparators).toHaveLength(3)
    })

    it('does not render separator after last item', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const lastItem = wrapper.findAll('li')[3]
      const separatorInLastItem = lastItem.find('span[aria-hidden="true"]')
      expect(separatorInLastItem.exists()).toBe(false)
    })
  })

  describe('Edge Cases', () => {
    it('does not render when items array is empty', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: [] }
      })

      expect(wrapper.find('nav').exists()).toBe(false)
    })

    it('handles undefined items gracefully', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: undefined as any }
      })

      expect(wrapper.find('nav').exists()).toBe(false)
    })

    it('handles null items gracefully', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: null as any }
      })

      expect(wrapper.find('nav').exists()).toBe(false)
    })

    it('filters out malformed items', () => {
      const malformedItems = [
        { label: 'Valid Item', href: '/' },
        { label: '' }, // Empty label
        { href: '/test' }, // Missing label
        null, // Null item
        { label: 'Another Valid Item' },
        { label: 123 as any }, // Invalid label type
        'invalid item' as any // Wrong type entirely
      ]

      const wrapper = mount(BreadcrumbNav, {
        props: { items: malformedItems }
      })

      expect(wrapper.findAll('li')).toHaveLength(2) // Only valid items
      expect(wrapper.text()).toContain('Valid Item')
      expect(wrapper.text()).toContain('Another Valid Item')
    })

    it('handles single item correctly', () => {
      const singleItem = [{ label: 'Only Page' }]
      const wrapper = mount(BreadcrumbNav, {
        props: { items: singleItem }
      })

      expect(wrapper.find('nav').exists()).toBe(true)
      expect(wrapper.findAll('li')).toHaveLength(1)
      expect(wrapper.find('a').exists()).toBe(false) // No links for single item
      expect(wrapper.find('span[aria-current="page"]').text()).toBe('Only Page')
    })

    it('treats last item as current page even with href', () => {
      const itemsWithHrefOnLast = [
        { label: 'Home', href: '/' },
        { label: 'Current Page', href: '/current' }
      ]

      const wrapper = mount(BreadcrumbNav, {
        props: { items: itemsWithHrefOnLast }
      })

      const links = wrapper.findAll('a')
      const currentItem = wrapper.find('span[aria-current="page"]')

      expect(links).toHaveLength(1) // Only first item is a link
      expect(currentItem.text()).toBe('Current Page')
    })
  })

  describe('Event Emission', () => {
    it('emits navigate event when link is clicked', async () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const firstLink = wrapper.find('a')
      await firstLink.trigger('click')

      const emitted = wrapper.emitted('navigate')
      expect(emitted).toHaveLength(1)

      const [event] = emitted![0] as any[]
      expect(event).toEqual({
        page: '/test/path',
        target_href: '/',
        position: 0,
        label: 'Home'
      })
    })

    it('emits displayed event on mount', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const emitted = wrapper.emitted('displayed')
      expect(emitted).toHaveLength(1)

      const [event] = emitted![0] as any[]
      expect(event).toEqual({
        page: '/test/path',
        item_count: 4,
        hierarchy_depth: 4
      })
    })

    it('does not emit displayed event when no valid items', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: [] }
      })

      const emitted = wrapper.emitted('displayed')
      expect(emitted).toBeUndefined()
    })

    it('emits navigate event with correct position for middle items', async () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const secondLink = wrapper.findAll('a')[1]
      await secondLink.trigger('click')

      const emitted = wrapper.emitted('navigate')
      const [event] = emitted![0] as any[]
      expect(event.position).toBe(1)
      expect(event.label).toBe('Category')
      expect(event.target_href).toBe('/category')
    })
  })

  describe('Accessibility', () => {
    it('uses semantic list structure', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      expect(wrapper.find('nav > ol').exists()).toBe(true)
      expect(wrapper.find('ol > li').exists()).toBe(true)
    })

    it('provides proper keyboard navigation support', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const links = wrapper.findAll('a')
      links.forEach(link => {
        expect(link.attributes('href')).toBeDefined()
        // Links are naturally keyboard accessible
      })
    })

    it('includes aria-hidden on separators', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const separators = wrapper.findAll('span[aria-hidden="true"]')
      separators.forEach(separator => {
        expect(separator.attributes('aria-hidden')).toBe('true')
      })
    })
  })

  describe('CSS Classes', () => {
    it('applies correct CSS module classes', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const nav = wrapper.find('nav')
      const list = wrapper.find('ol')
      const items = wrapper.findAll('li')
      const links = wrapper.findAll('a')

      expect(nav.classes().some(cls => cls.includes('breadcrumb'))).toBe(true)
      expect(list.classes().some(cls => cls.includes('breadcrumbList'))).toBe(true)
      expect(items[0].classes().some(cls => cls.includes('breadcrumbItem'))).toBe(true)
      expect(links[0].classes().some(cls => cls.includes('breadcrumbLink'))).toBe(true)
    })

    it('applies current class to last item', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: defaultItems }
      })

      const currentItem = wrapper.find('span[aria-current="page"]')
      expect(currentItem.classes().some(cls => cls.includes('current'))).toBe(true)
    })
  })

  describe('Props Validation', () => {
    it('accepts valid items array', () => {
      expect(() => {
        mount(BreadcrumbNav, {
          props: { items: defaultItems }
        })
      }).not.toThrow()
    })

    it('handles items with optional href', () => {
      const itemsWithOptionalHref = [
        { label: 'Home', href: '/' },
        { label: 'Current' } // No href
      ]

      const wrapper = mount(BreadcrumbNav, {
        props: { items: itemsWithOptionalHref }
      })

      expect(wrapper.findAll('li')).toHaveLength(2)
      expect(wrapper.findAll('a')).toHaveLength(1) // Only first item has link
    })
  })
})