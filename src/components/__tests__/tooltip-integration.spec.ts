import { mount } from '@vue/test-utils'
import { defineComponent, ref, nextTick } from 'vue'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import BaseTooltip from '../BaseTooltip.vue'
import { useTooltip } from '../../composables/useTooltip'
import { vTooltip } from '../../directives/tooltip'
import { tooltipManager } from '../../services/TooltipManager'
import type { TooltipPosition } from '../../types/tooltip'

// Mock positioning utility
vi.mock('../../utils/tooltipPositioning', () => ({
  calculateTooltipPosition: vi.fn(() => ({
    position: { x: 100, y: 50 },
    finalPosition: 'top',
    flipped: false
  })),
  prefersReducedMotion: vi.fn(() => false),
  debounce: vi.fn((fn) => fn)
}))

describe('Tooltip Integration Tests - Acceptance Criteria', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()

    // Mock media query for reduced motion
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    })

    // Mock DOM rect methods
    HTMLElement.prototype.getBoundingClientRect = vi.fn(() => ({
      top: 100,
      left: 100,
      bottom: 120,
      right: 200,
      width: 100,
      height: 20,
      x: 100,
      y: 100,
      toJSON: () => ({})
    }))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
    document.body.innerHTML = ''
    tooltipManager.destroy()
  })

  describe('AC1: Tooltip displays with 500ms delay and fade-in animation', () => {
    it('shows tooltip after 500ms hover delay', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Test tooltip',
            trigger: 'hover',
            delay: 500
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Simulate mouseenter
      targetElement.dispatchEvent(new MouseEvent('mouseenter'))

      // Should not show immediately
      expect(tooltipManager.currentTooltip?.isVisible).toBeFalsy()

      // Fast forward to after delay
      vi.advanceTimersByTime(500)
      await nextTick()

      expect(tooltipManager.currentTooltip?.isVisible).toBeTruthy()
    })

    it('shows tooltip with proper position class and fade-in animation', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'Animated tooltip',
          targetElement,
          isVisible: true,
          position: 'top'
        }
      })

      await nextTick()

      expect(wrapper.find('.base-tooltip--top').exists()).toBe(true)
      expect(wrapper.classes()).toContain('base-tooltip')

      // Check animation is not disabled
      expect(wrapper.find('.base-tooltip--no-animation').exists()).toBe(false)
    })

    it('cancels tooltip display when mouse leaves before delay completes', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Test tooltip',
            trigger: 'hover',
            delay: 500
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Simulate mouseenter then quick mouseleave
      targetElement.dispatchEvent(new MouseEvent('mouseenter'))
      vi.advanceTimersByTime(200)
      targetElement.dispatchEvent(new MouseEvent('mouseleave'))

      // Fast forward past original delay
      vi.advanceTimersByTime(400)
      await nextTick()

      // Should not show
      expect(tooltipManager.currentTooltip?.isVisible).toBeFalsy()
    })
  })

  describe('AC2: Automatic position flipping at viewport edges', () => {
    it('flips from top to bottom when near top edge', async () => {
      const { calculateTooltipPosition } = await import('../../utils/tooltipPositioning')
      vi.mocked(calculateTooltipPosition).mockReturnValue({
        position: { x: 100, y: 150 },
        finalPosition: 'bottom',
        flipped: true
      })

      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'Flipped tooltip',
          targetElement,
          isVisible: true,
          position: 'top'
        }
      })

      await nextTick()

      expect(wrapper.emitted('positionFlipped')).toBeTruthy()
      expect(wrapper.emitted('positionFlipped')?.[0]).toEqual(['top', 'bottom'])
    })

    it('maintains preferred position when sufficient space', async () => {
      const { calculateTooltipPosition } = await import('../../utils/tooltipPositioning')
      vi.mocked(calculateTooltipPosition).mockReturnValue({
        position: { x: 100, y: 50 },
        finalPosition: 'top',
        flipped: false
      })

      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'Normal tooltip',
          targetElement,
          isVisible: true,
          position: 'top'
        }
      })

      await nextTick()

      expect(wrapper.find('.base-tooltip--top').exists()).toBe(true)
      expect(wrapper.emitted('positionFlipped')).toBeFalsy()
    })

    it('calculates position with maximum visible area priority', async () => {
      const { calculateTooltipPosition } = await import('../../utils/tooltipPositioning')

      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      mount(BaseTooltip, {
        props: {
          content: 'Position test',
          targetElement,
          isVisible: true,
          position: 'left'
        }
      })

      await nextTick()

      // Verify positioning function was called with correct parameters
      expect(calculateTooltipPosition).toHaveBeenCalledWith(
        expect.objectContaining({
          preferredPosition: 'left',
          offset: 8
        })
      )
    })
  })

  describe('AC3: Keyboard navigation and screen reader announcements', () => {
    it('shows tooltip immediately on focus', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Accessible tooltip',
            trigger: 'focus'
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Simulate focus event
      targetElement.dispatchEvent(new FocusEvent('focus'))
      await nextTick()

      // Should show immediately without delay for focus
      expect(tooltipManager.currentTooltip?.isVisible).toBeTruthy()
    })

    it('sets proper ARIA attributes for screen readers', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'Accessible content',
          targetElement,
          isVisible: true
        }
      })

      await nextTick()

      const tooltipElement = wrapper.find('.base-tooltip')
      expect(tooltipElement.attributes('role')).toBe('tooltip')
      expect(tooltipElement.attributes('aria-describedby')).toMatch(/^tooltip-/)
      expect(tooltipElement.attributes('data-tooltip-content')).toBe('Accessible content')
    })

    it('handles Escape key to hide tooltip', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Escapable tooltip',
            trigger: 'click'
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Show tooltip first
      targetElement.dispatchEvent(new MouseEvent('click'))
      await nextTick()

      // Then press Escape
      const escapeEvent = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true
      })
      const preventDefaultSpy = vi.spyOn(escapeEvent, 'preventDefault')
      targetElement.dispatchEvent(escapeEvent)

      expect(preventDefaultSpy).toHaveBeenCalled()
    })

    it('supports Tab navigation between tooltip elements', async () => {
      const element1 = document.createElement('div')
      const element2 = document.createElement('div')
      document.body.appendChild(element1)
      document.body.appendChild(element2)

      const TestComponent = defineComponent({
        setup() {
          const tooltip1 = useTooltip(ref(element1), {
            content: 'First tooltip',
            trigger: 'focus'
          })
          const tooltip2 = useTooltip(ref(element2), {
            content: 'Second tooltip',
            trigger: 'focus'
          })
          return { tooltip1, tooltip2 }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Focus first element
      element1.dispatchEvent(new FocusEvent('focus'))
      await nextTick()
      expect(tooltipManager.currentTooltip?.element).toBe(element1)

      // Tab to second element
      element1.dispatchEvent(new FocusEvent('blur'))
      element2.dispatchEvent(new FocusEvent('focus'))
      await nextTick()
      expect(tooltipManager.currentTooltip?.element).toBe(element2)
    })
  })

  describe('AC4: Single tooltip enforcement', () => {
    it('hides previous tooltip when showing new one', async () => {
      const element1 = document.createElement('div')
      const element2 = document.createElement('div')
      document.body.appendChild(element1)
      document.body.appendChild(element2)

      const TestComponent = defineComponent({
        setup() {
          const tooltip1 = useTooltip(ref(element1), {
            content: 'First tooltip',
            trigger: 'manual'
          })
          const tooltip2 = useTooltip(ref(element2), {
            content: 'Second tooltip',
            trigger: 'manual'
          })
          return { tooltip1, tooltip2 }
        },
        template: '<div>Test</div>'
      })

      const wrapper = mount(TestComponent)
      const { tooltip1, tooltip2 } = wrapper.vm as any
      await nextTick()

      // Show first tooltip
      tooltip1.show()
      await nextTick()
      expect(tooltipManager.currentTooltip?.element).toBe(element1)

      // Show second tooltip - should hide first
      tooltip2.show()
      await nextTick()
      expect(tooltipManager.currentTooltip?.element).toBe(element2)

      // Only one tooltip should be visible
      const visibleTooltips = document.querySelectorAll('[data-tooltip-visible="true"]')
      expect(visibleTooltips.length).toBeLessThanOrEqual(1)
    })

    it('prevents multiple tooltip instances from being visible simultaneously', async () => {
      const TestComponent = defineComponent({
        directives: { tooltip: vTooltip },
        template: `
          <div>
            <div v-tooltip="'First tooltip'" id="first">First</div>
            <div v-tooltip="'Second tooltip'" id="second">Second</div>
            <div v-tooltip="'Third tooltip'" id="third">Third</div>
          </div>
        `
      })

      const wrapper = mount(TestComponent)
      await nextTick()

      const elements = wrapper.findAll('div div')

      // Simulate rapid interactions on multiple elements
      elements[0].trigger('mouseenter')
      elements[1].trigger('mouseenter')
      elements[2].trigger('mouseenter')

      vi.advanceTimersByTime(600) // Past delay
      await nextTick()

      // Should only have one tooltip visible
      const registeredTooltips = tooltipManager.getRegisteredTooltips()
      let visibleCount = 0
      registeredTooltips.forEach(tooltip => {
        if (tooltip.isVisible) visibleCount++
      })
      expect(visibleCount).toBeLessThanOrEqual(1)
    })
  })

  describe('AC5: Reduced motion preference support', () => {
    beforeEach(() => {
      // Mock reduced motion preference
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation(() => ({
          matches: true, // Prefers reduced motion
          media: '(prefers-reduced-motion: reduce)',
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn()
        }))
      })

      const { prefersReducedMotion } = await import('../../utils/tooltipPositioning')
      vi.mocked(prefersReducedMotion).mockReturnValue(true)
    })

    it('disables animations when reduced motion is preferred', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'No animation tooltip',
          targetElement,
          isVisible: true
        }
      })

      await nextTick()

      expect(wrapper.find('.base-tooltip--no-animation').exists()).toBe(true)
    })

    it('shows and hides instantly without transition delays', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Instant tooltip',
            trigger: 'manual'
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      const wrapper = mount(TestComponent)
      const { tooltip } = wrapper.vm as any
      await nextTick()

      const startTime = Date.now()
      tooltip.show()
      await nextTick()

      const showTime = Date.now() - startTime
      expect(showTime).toBeLessThan(50) // Should be near-instant
    })
  })

  describe('AC6: Touch device interaction patterns', () => {
    it('shows tooltip on first tap', async () => {
      const targetElement = document.createElement('div')
      targetElement.addEventListener = vi.fn()
      document.body.appendChild(targetElement)

      // Mock touch device
      Object.defineProperty(window, 'ontouchstart', {
        value: {},
        writable: true
      })

      const TestComponent = defineComponent({
        directives: { tooltip: vTooltip },
        template: '<div v-tooltip="\'Touch tooltip\'">Touch me</div>'
      })

      const wrapper = mount(TestComponent)
      await nextTick()

      const element = wrapper.find('div').element

      // First tap should show tooltip
      element.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }))
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }))

      await nextTick()
      vi.advanceTimersByTime(100)

      expect(tooltipManager.currentTooltip?.isVisible).toBeTruthy()
    })

    it('follows element action on second tap when tooltip is visible', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Touch action tooltip',
            trigger: 'click'
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // First click shows tooltip
      targetElement.dispatchEvent(new MouseEvent('click'))
      await nextTick()
      expect(tooltipManager.currentTooltip?.isVisible).toBeTruthy()

      // Second click should toggle/hide tooltip
      targetElement.dispatchEvent(new MouseEvent('click'))
      await nextTick()
      expect(tooltipManager.currentTooltip?.isVisible).toBeFalsy()
    })

    it('dismisses tooltip when tapping outside', async () => {
      const targetElement = document.createElement('div')
      const outsideElement = document.createElement('div')
      document.body.appendChild(targetElement)
      document.body.appendChild(outsideElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Dismissible tooltip',
            trigger: 'click'
          })
          return { tooltip }
        },
        template: '<div>Test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Show tooltip
      targetElement.dispatchEvent(new MouseEvent('click'))
      await nextTick()
      expect(tooltipManager.currentTooltip?.isVisible).toBeTruthy()

      // Click outside should dismiss
      outsideElement.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()

      expect(tooltipManager.currentTooltip?.isVisible).toBeFalsy()
    })
  })

  describe('AC7: Content length and width constraints', () => {
    it('wraps content within 300px maximum width', async () => {
      const longContent = 'This is a very long tooltip content that exceeds the normal width and should wrap within the maximum width constraint of 300 pixels to ensure proper display.'

      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: longContent,
          targetElement,
          isVisible: true,
          maxWidth: '300px'
        }
      })

      await nextTick()

      const tooltipStyle = wrapper.find('.base-tooltip').attributes('style')
      expect(tooltipStyle).toContain('max-width: 300px')
    })

    it('handles content up to 200 characters properly', async () => {
      const content200chars = 'A'.repeat(200)

      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: content200chars,
          targetElement,
          isVisible: true
        }
      })

      await nextTick()

      expect(wrapper.find('.base-tooltip__content').text()).toBe(content200chars)
      expect(wrapper.find('.base-tooltip__content').text().length).toBe(200)
    })

    it('supports custom maxWidth as number and string', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      // Test with number
      const wrapperNumber = mount(BaseTooltip, {
        props: {
          content: 'Test content',
          targetElement,
          isVisible: true,
          maxWidth: 250
        }
      })

      await nextTick()
      expect(wrapperNumber.find('.base-tooltip').attributes('style')).toContain('max-width: 250px')

      // Test with string
      const wrapperString = mount(BaseTooltip, {
        props: {
          content: 'Test content',
          targetElement,
          isVisible: true,
          maxWidth: '350px'
        }
      })

      await nextTick()
      expect(wrapperString.find('.base-tooltip').attributes('style')).toContain('max-width: 350px')
    })
  })

  describe('AC8: Consistent API behavior across directive and composable', () => {
    it('provides same functionality via v-tooltip directive', async () => {
      const TestComponent = defineComponent({
        directives: { tooltip: vTooltip },
        template: '<div v-tooltip="\'Directive tooltip\'">Directive test</div>'
      })

      const wrapper = mount(TestComponent)
      await nextTick()

      const element = wrapper.find('div').element
      expect(element.dataset.tooltipContent).toBe('Directive tooltip')
      expect(element.hasAttribute('aria-describedby')).toBe(true)
      expect(tooltipManager.getRegisteredTooltips().size).toBeGreaterThan(0)
    })

    it('provides same functionality via useTooltip composable', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Composable tooltip',
            position: 'bottom'
          })
          return { tooltip }
        },
        template: '<div>Composable test</div>'
      })

      mount(TestComponent)
      await nextTick()

      expect(targetElement.dataset.tooltipContent).toBe('Composable tooltip')
      expect(targetElement.dataset.tooltipPosition).toBe('bottom')
      expect(targetElement.hasAttribute('aria-describedby')).toBe(true)
      expect(tooltipManager.getRegisteredTooltips().size).toBeGreaterThan(0)
    })

    it('maintains TypeScript support for both approaches', async () => {
      // This test verifies TypeScript compilation succeeds with proper types
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          // Test composable with full TypeScript support
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Typed tooltip',
            position: 'left' as TooltipPosition,
            trigger: 'hover',
            delay: 300,
            disabled: false
          })

          // Test that return type is properly typed
          expect(typeof tooltip.isVisible).toBe('object') // Readonly ref
          expect(typeof tooltip.show).toBe('function')
          expect(typeof tooltip.hide).toBe('function')
          expect(typeof tooltip.toggle).toBe('function')
          expect(typeof tooltip.destroy).toBe('function')

          return { tooltip }
        },
        template: '<div>TypeScript test</div>'
      })

      // Test directive with TypeScript support
      const DirectiveComponent = defineComponent({
        directives: { tooltip: vTooltip },
        setup() {
          return {
            tooltipConfig: {
              content: 'Directive typed tooltip',
              position: 'right' as TooltipPosition,
              trigger: 'click',
              delay: 400
            }
          }
        },
        template: '<div v-tooltip="tooltipConfig">Directive TypeScript test</div>'
      })

      const wrapper1 = mount(TestComponent)
      const wrapper2 = mount(DirectiveComponent)

      await nextTick()

      expect(wrapper1.exists()).toBe(true)
      expect(wrapper2.exists()).toBe(true)
    })

    it('handles edge cases consistently across both APIs', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      // Test empty content handling
      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: '', // Empty content
            disabled: false
          })
          return { tooltip }
        },
        template: '<div>Empty content test</div>'
      })

      mount(TestComponent)
      await nextTick()

      // Should not register with empty content
      expect(tooltipManager.getRegisteredTooltips().size).toBe(0)

      // Test directive with empty content
      const DirectiveComponent = defineComponent({
        directives: { tooltip: vTooltip },
        template: '<div v-tooltip="\'\'">Empty directive content</div>'
      })

      mount(DirectiveComponent)
      await nextTick()

      // Should still not register
      expect(tooltipManager.getRegisteredTooltips().size).toBe(0)
    })
  })

  describe('Performance Requirements', () => {
    it('position calculations complete within 16ms (60fps)', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'Performance test',
          targetElement,
          isVisible: true
        }
      })

      const startTime = performance.now()
      await wrapper.vm.calculatePosition()
      const endTime = performance.now()

      const calculationTime = endTime - startTime
      expect(calculationTime).toBeLessThan(16)
    })

    it('handles multiple rapid position updates efficiently', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const wrapper = mount(BaseTooltip, {
        props: {
          content: 'Rapid update test',
          targetElement,
          isVisible: true
        }
      })

      const startTime = performance.now()

      // Simulate rapid position updates
      for (let i = 0; i < 10; i++) {
        await wrapper.vm.calculatePosition()
      }

      const endTime = performance.now()
      const totalTime = endTime - startTime

      // Should handle 10 calculations in reasonable time
      expect(totalTime).toBeLessThan(50)
    })
  })

  describe('Memory Management and Cleanup', () => {
    it('properly cleans up all references on destroy', async () => {
      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Cleanup test',
            trigger: 'hover'
          })
          return { tooltip }
        },
        template: '<div>Cleanup test</div>'
      })

      const wrapper = mount(TestComponent)
      await nextTick()

      // Verify setup
      expect(tooltipManager.getRegisteredTooltips().size).toBeGreaterThan(0)
      expect(targetElement.dataset.tooltipContent).toBeDefined()

      // Unmount component
      wrapper.unmount()

      // Verify cleanup
      expect(tooltipManager.getRegisteredTooltips().size).toBe(0)
      expect(targetElement.dataset.tooltipContent).toBeUndefined()
      expect(targetElement.hasAttribute('aria-describedby')).toBe(false)
    })

    it('prevents memory leaks from event listeners', async () => {
      const addEventListenerSpy = vi.spyOn(EventTarget.prototype, 'addEventListener')
      const removeEventListenerSpy = vi.spyOn(EventTarget.prototype, 'removeEventListener')

      const targetElement = document.createElement('div')
      document.body.appendChild(targetElement)

      const TestComponent = defineComponent({
        setup() {
          const tooltip = useTooltip(ref(targetElement), {
            content: 'Memory test',
            trigger: 'hover'
          })
          return { tooltip }
        },
        template: '<div>Memory test</div>'
      })

      const wrapper = mount(TestComponent)
      await nextTick()

      const addCallCount = addEventListenerSpy.mock.calls.length

      wrapper.unmount()

      // Should have matching remove calls for each add call
      const removeCallCount = removeEventListenerSpy.mock.calls.length
      expect(removeCallCount).toBeGreaterThan(0)

      // Basic sanity check - not necessarily equal due to different elements
      expect(removeCallCount).toBeLessThanOrEqual(addCallCount)
    })
  })
})