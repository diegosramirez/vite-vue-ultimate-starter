import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import BreadcrumbNav from '../BreadcrumbNav.vue'
import type { BreadcrumbItem } from '../../types/breadcrumb'

// Mock window.location for testing
const mockLocation = {
  pathname: '/products/electronics/smartphones/iphone'
}
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
})

describe('BreadcrumbNav - Advanced Accessibility & Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('WCAG Compliance & Screen Reader Support', () => {
    const accessibilityItems: BreadcrumbItem[] = [
      { label: 'Home', href: '/' },
      { label: 'Products', href: '/products' },
      { label: 'Electronics', href: '/products/electronics' },
      { label: 'Smartphones', href: '/products/electronics/smartphones' },
      { label: 'iPhone 15 Pro Max' }
    ]

    it('provides complete navigation context with proper semantic structure', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: accessibilityItems }
      })

      // WCAG 2.1 AA compliance checks
      const nav = wrapper.find('nav')
      expect(nav.attributes('role')).toBe('navigation')
      expect(nav.attributes('aria-label')).toBe('Breadcrumb')

      // Semantic list structure for screen readers
      const list = wrapper.find('ol')
      expect(list.exists()).toBe(true)
      expect(wrapper.findAll('li')).toHaveLength(5)
    })

    it('provides proper focus management and keyboard navigation', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: accessibilityItems }
      })

      const links = wrapper.findAll('a')

      // Each link should be keyboard accessible
      links.forEach(link => {
        expect(link.attributes('href')).toBeDefined()
        expect(link.attributes('title')).toBeDefined()
      })

      // Focus order should be logical (links appear in order)
      const tabIndices = links.map(link => link.attributes('tabindex'))
      tabIndices.forEach(tabIndex => {
        // Default tabindex should be undefined (natural tab order) or 0
        expect(tabIndex === undefined || tabIndex === '0').toBe(true)
      })
    })

    it('announces current page context correctly to screen readers', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: accessibilityItems }
      })

      const currentPage = wrapper.find('span[aria-current="page"]')
      expect(currentPage.exists()).toBe(true)
      expect(currentPage.attributes('aria-current')).toBe('page')
      expect(currentPage.text()).toBe('iPhone 15 Pro Max')
      expect(currentPage.attributes('title')).toBe('iPhone 15 Pro Max')
    })

    it('hides decorative separators from screen readers', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: accessibilityItems }
      })

      const separators = wrapper.findAll('span[aria-hidden="true"]')
      expect(separators).toHaveLength(4) // n-1 separators

      separators.forEach(separator => {
        expect(separator.attributes('aria-hidden')).toBe('true')
        // Separators should not be focusable
        expect(separator.attributes('tabindex')).toBeUndefined()
      })
    })

    it('provides meaningful link text and context', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: accessibilityItems }
      })

      const links = wrapper.findAll('a')

      links.forEach((link, index) => {
        const label = accessibilityItems[index].label
        const href = accessibilityItems[index].href

        // Link text should match label
        expect(link.text()).toBe(label)

        // Title provides additional context
        expect(link.attributes('title')).toBe(label)

        // Href should be valid
        expect(link.attributes('href')).toBe(href)
      })
    })
  })

  describe('Responsive Design & Mobile Optimization', () => {
    const mobileItems: BreadcrumbItem[] = [
      { label: 'Very Long Home Page Title That Might Wrap', href: '/' },
      { label: 'Extremely Long Category Name That Definitely Exceeds Mobile Width', href: '/category' },
      { label: 'Current Page With Super Long Title' }
    ]

    it('renders appropriate separators for desktop and mobile', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: mobileItems }
      })

      // Both desktop and mobile separators should be present in DOM
      const desktopSeparators = wrapper.findAll('[class*="separatorDesktop"]')
      const mobileSeparators = wrapper.findAll('[class*="separatorMobile"]')

      expect(desktopSeparators).toHaveLength(2)
      expect(mobileSeparators).toHaveLength(2)

      // Verify separator content
      desktopSeparators.forEach(sep => {
        expect(sep.text()).toBe('/')
      })

      mobileSeparators.forEach(sep => {
        expect(sep.text()).toBe('〉')
      })
    })

    it('handles text overflow with ellipsis for long labels', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: mobileItems }
      })

      // CSS classes should include overflow handling
      const links = wrapper.findAll('a')
      const textSpans = wrapper.findAll('span:not([aria-hidden]):not([class*="separator"])')

      links.forEach(link => {
        expect(link.classes().some(cls => cls.includes('breadcrumbLink'))).toBe(true)
      })

      textSpans.forEach(span => {
        if (span.attributes('aria-current') === 'page') {
          expect(span.classes().some(cls => cls.includes('breadcrumbText'))).toBe(true)
        }
      })
    })

    it('maintains accessibility with truncated text via title attributes', () => {
      const longLabelItems = [
        {
          label: 'This is an extremely long breadcrumb label that would normally be truncated in most UI designs but should still be fully accessible via the title attribute',
          href: '/long-url-path'
        },
        { label: 'Current page with reasonable length title' }
      ]

      const wrapper = mount(BreadcrumbNav, {
        props: { items: longLabelItems }
      })

      const link = wrapper.find('a')
      const currentSpan = wrapper.find('span[aria-current="page"]')

      // Full label should be available in title attribute even if visually truncated
      expect(link.attributes('title')).toBe(longLabelItems[0].label)
      expect(currentSpan.attributes('title')).toBe(longLabelItems[1].label)
    })
  })

  describe('Deep Hierarchy & Performance Edge Cases', () => {
    const deepHierarchyItems: BreadcrumbItem[] = [
      { label: 'Home', href: '/' },
      { label: 'Level 1', href: '/level1' },
      { label: 'Level 2', href: '/level1/level2' },
      { label: 'Level 3', href: '/level1/level2/level3' },
      { label: 'Level 4', href: '/level1/level2/level3/level4' },
      { label: 'Level 5', href: '/level1/level2/level3/level4/level5' },
      { label: 'Level 6', href: '/level1/level2/level3/level4/level5/level6' },
      { label: 'Current Deep Page' }
    ]

    it('handles deep hierarchies (7+ levels) without performance issues', () => {
      const startTime = performance.now()

      const wrapper = mount(BreadcrumbNav, {
        props: { items: deepHierarchyItems }
      })

      const endTime = performance.now()
      const renderTime = endTime - startTime

      // Rendering should complete quickly (under 100ms for complex hierarchies)
      expect(renderTime).toBeLessThan(100)

      // All items should render correctly
      expect(wrapper.findAll('li')).toHaveLength(8)
      expect(wrapper.findAll('a')).toHaveLength(7) // All but last item are links
      expect(wrapper.find('span[aria-current="page"]').text()).toBe('Current Deep Page')
    })

    it('emits correct events for deep hierarchies', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: deepHierarchyItems }
      })

      // Displayed event should reflect correct hierarchy depth
      const displayedEvents = wrapper.emitted('displayed')
      expect(displayedEvents).toHaveLength(1)

      const [displayedEvent] = displayedEvents![0] as any[]
      expect(displayedEvent).toEqual({
        page: '/products/electronics/smartphones/iphone',
        item_count: 8,
        hierarchy_depth: 8
      })
    })

    it('maintains semantic structure even with many levels', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: deepHierarchyItems }
      })

      // Should maintain proper list structure
      const nav = wrapper.find('nav')
      const list = wrapper.find('ol')
      const items = wrapper.findAll('li')

      expect(nav.find('ol').exists()).toBe(true)
      expect(list.findAll('li')).toHaveLength(8)

      // Each list item should contain either a link or current page span
      items.forEach((item, index) => {
        const hasLink = item.find('a').exists()
        const hasCurrentSpan = item.find('span[aria-current="page"]').exists()

        if (index < items.length - 1) {
          expect(hasLink).toBe(true)
          expect(hasCurrentSpan).toBe(false)
        } else {
          expect(hasLink).toBe(false)
          expect(hasCurrentSpan).toBe(true)
        }
      })
    })
  })

  describe('Event Emission & Analytics Tracking', () => {
    const trackingItems: BreadcrumbItem[] = [
      { label: 'Analytics Home', href: '/analytics' },
      { label: 'Reports', href: '/analytics/reports' },
      { label: 'Monthly Report' }
    ]

    it('emits navigate events with complete tracking data', async () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: trackingItems }
      })

      // Test first link click
      const firstLink = wrapper.findAll('a')[0]
      await firstLink.trigger('click')

      // Test second link click
      const secondLink = wrapper.findAll('a')[1]
      await secondLink.trigger('click')

      const navigateEvents = wrapper.emitted('navigate')
      expect(navigateEvents).toHaveLength(2)

      // Verify first event
      const [firstEvent] = navigateEvents![0] as any[]
      expect(firstEvent).toEqual({
        page: '/products/electronics/smartphones/iphone',
        target_href: '/analytics',
        position: 0,
        label: 'Analytics Home'
      })

      // Verify second event
      const [secondEvent] = navigateEvents![1] as any[]
      expect(secondEvent).toEqual({
        page: '/products/electronics/smartphones/iphone',
        target_href: '/analytics/reports',
        position: 1,
        label: 'Reports'
      })
    })

    it('emits displayed event only once on mount with valid items', () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: trackingItems }
      })

      const displayedEvents = wrapper.emitted('displayed')
      expect(displayedEvents).toHaveLength(1)

      const [event] = displayedEvents![0] as any[]
      expect(event).toEqual({
        page: '/products/electronics/smartphones/iphone',
        item_count: 3,
        hierarchy_depth: 3
      })
    })

    it('does not emit navigate event for current page span', async () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: trackingItems }
      })

      const currentPageSpan = wrapper.find('span[aria-current="page"]')

      // Attempt to trigger click on current page (should not emit navigate event)
      await currentPageSpan.trigger('click')

      const navigateEvents = wrapper.emitted('navigate')
      expect(navigateEvents).toBeUndefined()
    })

    it('tracks different page contexts correctly', () => {
      // Change location for testing
      mockLocation.pathname = '/different/page/path'

      const wrapper = mount(BreadcrumbNav, {
        props: { items: trackingItems }
      })

      const displayedEvents = wrapper.emitted('displayed')
      const [event] = displayedEvents![0] as any[]

      expect(event.page).toBe('/different/page/path')
    })
  })

  describe('Extreme Edge Cases & Error Handling', () => {
    it('handles items with special characters and unicode', () => {
      const specialItems: BreadcrumbItem[] = [
        { label: 'Home 🏠', href: '/' },
        { label: 'Café & Restaurant', href: '/cafe' },
        { label: '产品分类', href: '/products-zh' },
        { label: 'Ñoño\'s "Special" Items & More' }
      ]

      expect(() => {
        const wrapper = mount(BreadcrumbNav, {
          props: { items: specialItems }
        })
        expect(wrapper.findAll('li')).toHaveLength(4)
      }).not.toThrow()
    })

    it('handles extremely long labels gracefully', () => {
      const extremeItems: BreadcrumbItem[] = [
        {
          label: 'A'.repeat(500), // 500 character label
          href: '/very-long-label'
        },
        { label: 'B'.repeat(1000) } // 1000 character current page
      ]

      expect(() => {
        const wrapper = mount(BreadcrumbNav, {
          props: { items: extremeItems }
        })
        expect(wrapper.find('nav').exists()).toBe(true)
      }).not.toThrow()
    })

    it('handles items with href containing various URL formats', () => {
      const urlVariationItems: BreadcrumbItem[] = [
        { label: 'External', href: 'https://example.com' },
        { label: 'Hash', href: '#section' },
        { label: 'Query', href: '/page?param=value' },
        { label: 'Fragment', href: '/page#fragment' },
        { label: 'Relative', href: '../parent' },
        { label: 'Current' }
      ]

      const wrapper = mount(BreadcrumbNav, {
        props: { items: urlVariationItems }
      })

      const links = wrapper.findAll('a')
      expect(links).toHaveLength(5)

      expect(links[0].attributes('href')).toBe('https://example.com')
      expect(links[1].attributes('href')).toBe('#section')
      expect(links[2].attributes('href')).toBe('/page?param=value')
      expect(links[3].attributes('href')).toBe('/page#fragment')
      expect(links[4].attributes('href')).toBe('../parent')
    })

    it('maintains consistency with rapidly changing props', async () => {
      const wrapper = mount(BreadcrumbNav, {
        props: { items: [{ label: 'Initial' }] }
      })

      // Rapid prop updates
      const updates = [
        [{ label: 'First', href: '/1' }, { label: 'Update 1' }],
        [{ label: 'Second', href: '/2' }, { label: 'Update 2' }],
        [{ label: 'Third', href: '/3' }, { label: 'Update 3' }],
        []
      ]

      for (const items of updates) {
        await wrapper.setProps({ items })
        await wrapper.vm.$nextTick()
      }

      // Final state should render correctly (empty)
      expect(wrapper.find('nav').exists()).toBe(false)
    })

    it('prevents XSS by properly escaping user content', () => {
      const maliciousItems: BreadcrumbItem[] = [
        {
          label: '<script>alert("xss")</script>',
          href: '/'
        },
        {
          label: '<img src="x" onerror="alert(\'xss\')">'
        }
      ]

      const wrapper = mount(BreadcrumbNav, {
        props: { items: maliciousItems }
      })

      // Malicious content should appear as visible text, not as HTML elements
      const textContent = wrapper.text()
      expect(textContent).toContain('<script>alert("xss")</script>')
      expect(textContent).toContain('<img src="x" onerror="alert(\'xss\')">')

      // Verify that the dangerous HTML is not present as actual DOM elements
      // Instead, it should be escaped and displayed as text
      expect(wrapper.find('script').exists()).toBe(false)
      expect(wrapper.find('img[src="x"]').exists()).toBe(false)

      // Check that links work properly despite malicious content in labels
      const links = wrapper.findAll('a')
      expect(links).toHaveLength(1) // Only first item has href and is not last
      expect(links[0].attributes('href')).toBe('/')
    })
  })
})