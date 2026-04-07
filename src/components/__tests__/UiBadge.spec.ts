import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import UiBadge from '../UiBadge.vue'

describe('UiBadge', () => {
  describe('Variant Rendering', () => {
    it('applies default variant CSS classes when no variant specified', () => {
      const wrapper = mount(UiBadge, {
        props: { text: 'Default' }
      })

      expect(wrapper.classes()).toContain('badge')
      expect(wrapper.classes()).toContain('badge--default')
    })

    it('applies primary variant CSS classes correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { variant: 'primary', text: 'Primary' }
      })

      expect(wrapper.classes()).toContain('badge')
      expect(wrapper.classes()).toContain('badge--primary')
    })

    it('applies danger variant CSS classes correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { variant: 'danger', text: 'Danger' }
      })

      expect(wrapper.classes()).toContain('badge')
      expect(wrapper.classes()).toContain('badge--danger')
    })
  })

  describe('Count Display Logic', () => {
    it('displays count when less than max', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 42, max: 99 }
      })

      expect(wrapper.text()).toBe('42')
    })

    it('displays count when equal to max', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 99, max: 99 }
      })

      expect(wrapper.text()).toBe('99')
    })

    it('displays "{max}+" format when count exceeds max', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 150, max: 99 }
      })

      expect(wrapper.text()).toBe('99+')
    })

    it('uses custom max value correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 25, max: 20 }
      })

      expect(wrapper.text()).toBe('20+')
    })

    it('handles max value of 1 correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5, max: 1 }
      })

      expect(wrapper.text()).toBe('1+')
    })

    it('uses default max value of 99', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 150 }
      })

      expect(wrapper.text()).toBe('99+')
    })
  })

  describe('Zero Count Handling', () => {
    it('displays "0" when count is 0', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 0 }
      })

      expect(wrapper.text()).toBe('0')
    })

    it('shows badge when count is 0 rather than hiding it', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 0 }
      })

      expect(wrapper.isVisible()).toBe(true)
      expect(wrapper.text()).toBe('0')
    })
  })

  describe('Text Fallback', () => {
    it('displays text content when no count provided', () => {
      const wrapper = mount(UiBadge, {
        props: { text: 'New' }
      })

      expect(wrapper.text()).toBe('New')
    })

    it('displays empty string when neither count nor text provided', () => {
      const wrapper = mount(UiBadge)

      expect(wrapper.text()).toBe('')
    })

    it('count prop takes precedence over text prop', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5, text: 'Should not show' }
      })

      expect(wrapper.text()).toBe('5')
      expect(wrapper.text()).not.toBe('Should not show')
    })
  })

  describe('Accessibility Compliance', () => {
    it('provides meaningful ARIA label for count badges', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5 }
      })

      expect(wrapper.attributes('aria-label')).toBe('5 items')
    })

    it('provides singular ARIA label for count of 1', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 1 }
      })

      expect(wrapper.attributes('aria-label')).toBe('1 item')
    })

    it('provides appropriate ARIA label for zero count', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 0 }
      })

      expect(wrapper.attributes('aria-label')).toBe('No items')
    })

    it('provides ARIA label for truncated counts', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 150, max: 99 }
      })

      expect(wrapper.attributes('aria-label')).toBe('150 items, more than 99')
    })

    it('provides ARIA label for text-only badges', () => {
      const wrapper = mount(UiBadge, {
        props: { text: 'Premium' }
      })

      expect(wrapper.attributes('aria-label')).toBe('Badge: Premium')
    })

    it('provides default ARIA label when no props provided', () => {
      const wrapper = mount(UiBadge)

      expect(wrapper.attributes('aria-label')).toBe('Badge')
    })

    it('has proper semantic HTML structure', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5 }
      })

      expect(wrapper.attributes('role')).toBe('status')
      expect(wrapper.attributes('aria-live')).toBe('polite')
    })
  })

  describe('Edge Case Handling', () => {
    it('handles negative count by showing absolute value', () => {
      const wrapper = mount(UiBadge, {
        props: { count: -5 }
      })

      expect(wrapper.text()).toBe('5')
    })

    it('handles negative count exceeding max correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { count: -150, max: 99 }
      })

      expect(wrapper.text()).toBe('99+')
    })

    it('handles large positive numbers correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 9999, max: 99 }
      })

      expect(wrapper.text()).toBe('99+')
    })

    it('handles decimal numbers by using Math.floor and showing integer', () => {
      const wrapper = mount(UiBadge, {
        props: { count: -5.7 }
      })

      expect(wrapper.text()).toBe('5')
    })

    it('handles positive decimal numbers correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5.7 }
      })

      expect(wrapper.text()).toBe('5')
    })

    it('handles very large max values', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 1000, max: 9999 }
      })

      expect(wrapper.text()).toBe('1000')
    })

    it('handles zero max value edge case', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5, max: 0 }
      })

      expect(wrapper.text()).toBe('0+')
    })
  })

  describe('Reactive Updates', () => {
    it('updates display when count prop changes', async () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5 }
      })

      expect(wrapper.text()).toBe('5')

      await wrapper.setProps({ count: 10 })
      expect(wrapper.text()).toBe('10')
    })

    it('updates display when variant prop changes', async () => {
      const wrapper = mount(UiBadge, {
        props: { variant: 'default', count: 5 }
      })

      expect(wrapper.classes()).toContain('badge--default')

      await wrapper.setProps({ variant: 'primary' })
      expect(wrapper.classes()).toContain('badge--primary')
      expect(wrapper.classes()).not.toContain('badge--default')
    })

    it('updates display when max prop changes', async () => {
      const wrapper = mount(UiBadge, {
        props: { count: 50, max: 99 }
      })

      expect(wrapper.text()).toBe('50')

      await wrapper.setProps({ max: 40 })
      expect(wrapper.text()).toBe('40+')
    })

    it('switches from count to text when count is removed', async () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5, text: 'Fallback' }
      })

      expect(wrapper.text()).toBe('5')

      await wrapper.setProps({ count: undefined })
      expect(wrapper.text()).toBe('Fallback')
    })

    it('updates ARIA label when props change', async () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5 }
      })

      expect(wrapper.attributes('aria-label')).toBe('5 items')

      await wrapper.setProps({ count: 1 })
      expect(wrapper.attributes('aria-label')).toBe('1 item')
    })
  })

  describe('Type Safety and Props Validation', () => {
    it('accepts valid variant values', () => {
      const validVariants = ['default', 'primary', 'danger'] as const

      validVariants.forEach(variant => {
        const wrapper = mount(UiBadge, {
          props: { variant, text: 'test' }
        })

        expect(wrapper.classes()).toContain(`badge--${variant}`)
      })
    })

    it('handles undefined count gracefully', () => {
      const wrapper = mount(UiBadge, {
        props: { count: undefined, text: 'No count' }
      })

      expect(wrapper.text()).toBe('No count')
    })

    it('handles string text prop correctly', () => {
      const wrapper = mount(UiBadge, {
        props: { text: 'Custom Text' }
      })

      expect(wrapper.text()).toBe('Custom Text')
    })

    it('handles empty string text prop', () => {
      const wrapper = mount(UiBadge, {
        props: { text: '' }
      })

      expect(wrapper.text()).toBe('')
    })
  })

  describe('CSS Class Application', () => {
    it('always applies base badge class', () => {
      const wrapper = mount(UiBadge)

      expect(wrapper.classes()).toContain('badge')
    })

    it('applies variant-specific classes correctly', () => {
      const variants = [
        { variant: 'default' as const, expectedClass: 'badge--default' },
        { variant: 'primary' as const, expectedClass: 'badge--primary' },
        { variant: 'danger' as const, expectedClass: 'badge--danger' }
      ]

      variants.forEach(({ variant, expectedClass }) => {
        const wrapper = mount(UiBadge, {
          props: { variant, text: 'test' }
        })

        expect(wrapper.classes()).toContain('badge')
        expect(wrapper.classes()).toContain(expectedClass)
      })
    })
  })

  describe('Component Integration', () => {
    it('can be mounted without any props', () => {
      expect(() => mount(UiBadge)).not.toThrow()
    })

    it('maintains consistent structure across all prop combinations', () => {
      const propCombinations = [
        {},
        { count: 5 },
        { text: 'test' },
        { variant: 'primary' as const },
        { count: 10, max: 5 },
        { count: 0, variant: 'danger' as const },
        { text: 'test', variant: 'primary' as const, count: 5 }
      ]

      propCombinations.forEach(props => {
        const wrapper = mount(UiBadge, { props })

        expect(wrapper.element.tagName).toBe('SPAN')
        expect(wrapper.classes()).toContain('badge')
        expect(wrapper.attributes('role')).toBe('status')
        expect(wrapper.attributes('aria-live')).toBe('polite')
        expect(wrapper.attributes('aria-label')).toBeDefined()
      })
    })
  })

  describe('WCAG Compliance', () => {
    it('renders with semantic HTML elements', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5 }
      })

      expect(wrapper.element.tagName).toBe('SPAN')
      expect(wrapper.attributes('role')).toBe('status')
    })

    it('provides live region updates for dynamic content', () => {
      const wrapper = mount(UiBadge, {
        props: { count: 5 }
      })

      expect(wrapper.attributes('aria-live')).toBe('polite')
    })

    it('ensures proper color contrast exists in CSS classes', () => {
      const variants = ['default', 'primary', 'danger'] as const

      variants.forEach(variant => {
        const wrapper = mount(UiBadge, {
          props: { variant, count: 5 }
        })

        expect(wrapper.classes()).toContain(`badge--${variant}`)
        // CSS classes should be applied; actual color contrast testing
        // would be done through automated accessibility tools
      })
    })
  })

  describe('Performance and Computed Properties', () => {
    it('efficiently handles repeated prop updates', async () => {
      const wrapper = mount(UiBadge, {
        props: { count: 1 }
      })

      // Test multiple rapid updates
      for (let i = 2; i <= 10; i++) {
        await wrapper.setProps({ count: i })
        expect(wrapper.text()).toBe(i.toString())
      }
    })

    it('recomputes display value when dependencies change', async () => {
      const wrapper = mount(UiBadge, {
        props: { count: 100, max: 99 }
      })

      expect(wrapper.text()).toBe('99+')

      await wrapper.setProps({ max: 200 })
      expect(wrapper.text()).toBe('100')
    })
  })
})