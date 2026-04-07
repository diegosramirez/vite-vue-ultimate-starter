import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ToastContainer from '../ToastContainer.vue'
import type { Toast } from '@/composables/toast.types'

// Mock useToast composable
const mockToasts = vi.fn()
const mockHandleEscapeKey = vi.fn()
const mockDismiss = vi.fn()
const mockUseToast = vi.fn()

vi.mock('@/composables/useToast', () => ({
  useToast: mockUseToast
}))

// Mock window properties
const mockMatchMedia = vi.fn()
const mockInnerWidth = vi.fn()

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: mockMatchMedia
})

Object.defineProperty(window, 'innerWidth', {
  get: mockInnerWidth,
  configurable: true
})

// Mock window event listeners
const addEventListenerSpy = vi.spyOn(window, 'addEventListener')
const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')

describe('ToastContainer', () => {

  const createMockToast = (overrides?: Partial<Toast>): Toast => ({
    id: `test-toast-${Date.now()}`,
    type: 'success',
    message: 'Test message',
    timestamp: Date.now(),
    isVisible: true,
    duration: 5000,
    persistent: false,
    ...overrides
  })

  beforeEach(() => {
    vi.clearAllMocks()

    // Default mocks
    mockMatchMedia.mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    mockInnerWidth.mockReturnValue(1024) // Desktop width by default

    mockUseToast.mockReturnValue({
      toasts: mockToasts,
      handleEscapeKey: mockHandleEscapeKey,
      dismiss: mockDismiss
    })

    mockToasts.mockReturnValue({ value: [] })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering and visibility', () => {
    it('should not render container when no toasts exist', () => {
      mockToasts.mockReturnValue({ value: [] })

      const wrapper = mount(ToastContainer)

      expect(wrapper.find('.toast-container').exists()).toBe(false)
    })

    it('should render container when toasts exist', () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      expect(wrapper.find('.toast-container').exists()).toBe(true)
    })

    it('should render correct number of toast items', () => {
      const toasts = [
        createMockToast({ id: 'toast-1', message: 'Message 1' }),
        createMockToast({ id: 'toast-2', message: 'Message 2' }),
        createMockToast({ id: 'toast-3', message: 'Message 3' })
      ]
      mockToasts.mockReturnValue({ value: toasts })

      const wrapper = mount(ToastContainer)

      expect(wrapper.findAllComponents({ name: 'ToastItem' })).toHaveLength(3)
    })

    it('should render within 100ms performance threshold', async () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const startTime = performance.now()
      const wrapper = mount(ToastContainer)
      await nextTick()
      const endTime = performance.now()

      expect(endTime - startTime).toBeLessThan(100)
      expect(wrapper.find('.toast-container').exists()).toBe(true)
    })
  })

  describe('responsive behavior', () => {
    it('should apply desktop classes for viewport >= 768px', () => {
      mockInnerWidth.mockReturnValue(1024)
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      expect(wrapper.find('.toast-container').classes()).toContain('toast-container--desktop')
      expect(wrapper.find('.toast-container').classes()).not.toContain('toast-container--mobile')
    })

    it('should apply mobile classes for viewport < 768px', () => {
      mockInnerWidth.mockReturnValue(500)
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      expect(wrapper.find('.toast-container').classes()).toContain('toast-container--mobile')
      expect(wrapper.find('.toast-container').classes()).not.toContain('toast-container--desktop')
    })

    it('should handle edge case at exactly 768px', () => {
      mockInnerWidth.mockReturnValue(768)
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      expect(wrapper.find('.toast-container').classes()).toContain('toast-container--desktop')
      expect(wrapper.find('.toast-container').classes()).not.toContain('toast-container--mobile')
    })
  })

  describe('accessibility', () => {
    it('should have proper ARIA attributes', () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const container = wrapper.find('.toast-container')
      expect(container.attributes('role')).toBe('region')
      expect(container.attributes('aria-label')).toBe('Notifications')
    })

    it('should include ARIA live region for screen readers', () => {
      const toasts = [
        createMockToast({ id: 'toast-1', type: 'success', message: 'Success message' }),
        createMockToast({ id: 'toast-2', type: 'error', message: 'Error message' })
      ]
      mockToasts.mockReturnValue({ value: toasts })

      const wrapper = mount(ToastContainer)

      const ariaRegion = wrapper.find('[aria-live="polite"]')
      expect(ariaRegion.exists()).toBe(true)
      expect(ariaRegion.classes()).toContain('sr-only')

      const ariaToasts = ariaRegion.findAll('div')
      expect(ariaToasts).toHaveLength(2)
      expect(ariaToasts[0].text()).toBe('success: Success message')
      expect(ariaToasts[1].text()).toBe('error: Error message')
    })

    it('should announce new toasts to screen readers', async () => {
      // Start with no toasts
      mockToasts.mockReturnValue({ value: [] })
      const wrapper = mount(ToastContainer)

      expect(wrapper.find('[aria-live="polite"]').findAll('div')).toHaveLength(0)

      // Add a toast
      const newToast = createMockToast({ type: 'info', message: 'New notification' })
      mockToasts.mockReturnValue({ value: [newToast] })
      await wrapper.vm.$forceUpdate()
      await nextTick()

      const ariaToasts = wrapper.find('[aria-live="polite"]').findAll('div')
      expect(ariaToasts).toHaveLength(1)
      expect(ariaToasts[0].text()).toBe('info: New notification')
    })

    it('should provide proper screen reader content without interrupting current context', () => {
      const toast = createMockToast({ type: 'warning', message: 'Warning notification' })
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const ariaRegion = wrapper.find('[aria-live="polite"]')
      expect(ariaRegion.attributes('aria-live')).toBe('polite')
      expect(ariaRegion.attributes('aria-atomic')).toBe('false')
    })
  })

  describe('reduced motion support', () => {
    beforeEach(() => {
      mockMatchMedia.mockImplementation(query => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    })

    it('should apply reduced motion classes when user prefers reduced motion', () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      expect(wrapper.find('.toast-container').classes()).toContain('toast-container--reduced-motion')
    })

    it('should use simple transitions for reduced motion', () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const transitionGroup = wrapper.findComponent({ name: 'TransitionGroup' })
      expect(transitionGroup.props('name')).toBe('toast-simple')
    })

    it('should use slide transitions when reduced motion is not preferred', () => {
      mockMatchMedia.mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))

      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const transitionGroup = wrapper.findComponent({ name: 'TransitionGroup' })
      expect(transitionGroup.props('name')).toBe('toast-slide')
    })
  })

  describe('keyboard navigation', () => {
    it('should handle escape key press on container', async () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' })
      await wrapper.find('.toast-container').trigger('keydown', { key: 'Escape' })

      expect(mockHandleEscapeKey).toHaveBeenCalled()
    })

    it('should not interfere with other key presses', async () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      await wrapper.find('.toast-container').trigger('keydown', { key: 'Enter' })
      await wrapper.find('.toast-container').trigger('keydown', { key: 'Space' })
      await wrapper.find('.toast-container').trigger('keydown', { key: 'Tab' })

      // handleEscapeKey should be called but won't act on non-Escape keys
      expect(mockHandleEscapeKey).toHaveBeenCalledTimes(3)
    })
  })

  describe('toast dismissal', () => {
    it('should handle dismiss events from toast items', async () => {
      const toast = createMockToast({ id: 'test-dismiss-toast' })
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const toastItem = wrapper.findComponent({ name: 'ToastItem' })
      toastItem.vm.$emit('dismiss', 'test-dismiss-toast', 'close_button')

      expect(mockDismiss).toHaveBeenCalledWith('test-dismiss-toast')
    })

    it('should handle dismiss with different methods', async () => {
      const toast = createMockToast({ id: 'test-dismiss-methods' })
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer)

      const toastItem = wrapper.findComponent({ name: 'ToastItem' })

      // Test close button dismiss
      toastItem.vm.$emit('dismiss', 'test-dismiss-methods', 'close_button')
      expect(mockDismiss).toHaveBeenCalledWith('test-dismiss-methods')

      mockDismiss.mockClear()

      // Test escape key dismiss
      toastItem.vm.$emit('dismiss', 'test-dismiss-methods', 'escape_key')
      expect(mockDismiss).toHaveBeenCalledWith('test-dismiss-methods')
    })
  })

  describe('event listener management', () => {
    it('should add window event listeners on mount', () => {
      mockToasts.mockReturnValue({ value: [] })

      const wrapper = mount(ToastContainer)

      expect(addEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function))
    })

    it('should remove window event listeners on unmount', () => {
      mockToasts.mockReturnValue({ value: [] })

      const wrapper = mount(ToastContainer)
      wrapper.unmount()

      expect(removeEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function))
    })

    it('should handle window resize events', () => {
      mockToasts.mockReturnValue({ value: [] })

      const wrapper = mount(ToastContainer)

      // Get the resize handler that was added
      const resizeHandlerCall = addEventListenerSpy.mock.calls.find(
        call => call[0] === 'resize'
      )
      const resizeHandler = resizeHandlerCall?.[1] as () => void

      expect(resizeHandler).toBeDefined()
      expect(() => resizeHandler()).not.toThrow()
    })
  })

  describe('teleport behavior', () => {
    it('should teleport content to document body', () => {
      const toast = createMockToast()
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer, {
        attachTo: document.body
      })

      // The component should use Teleport to body
      expect(wrapper.findComponent({ name: 'Teleport' }).props('to')).toBe('body')

      wrapper.unmount()
    })

    it('should render ARIA live region in teleported content', () => {
      const toast = createMockToast({ message: 'Teleported toast' })
      mockToasts.mockReturnValue({ value: [toast] })

      const wrapper = mount(ToastContainer, {
        attachTo: document.body
      })

      const teleport = wrapper.findComponent({ name: 'Teleport' })
      expect(teleport.exists()).toBe(true)

      wrapper.unmount()
    })
  })

  describe('performance and optimization', () => {
    it('should handle rapid toast creation without performance issues', async () => {
      const startTime = performance.now()

      // Simulate rapid toast creation
      const manyToasts = Array.from({ length: 5 }, (_, i) =>
        createMockToast({ id: `toast-${i}`, message: `Toast ${i}` })
      )

      mockToasts.mockReturnValue({ value: manyToasts })

      const wrapper = mount(ToastContainer)
      await nextTick()

      const endTime = performance.now()

      expect(endTime - startTime).toBeLessThan(50) // Should render quickly
      expect(wrapper.findAllComponents({ name: 'ToastItem' })).toHaveLength(5)
    })

    it('should handle empty toast array efficiently', async () => {
      const startTime = performance.now()

      mockToasts.mockReturnValue({ value: [] })

      const wrapper = mount(ToastContainer)
      await nextTick()

      const endTime = performance.now()

      expect(endTime - startTime).toBeLessThan(10) // Should be very fast with no toasts
      expect(wrapper.find('.toast-container').exists()).toBe(false)
    })
  })

  describe('integration with toast system', () => {
    it('should properly integrate with useToast composable', () => {
      mockToasts.mockReturnValue({ value: [] })

      mount(ToastContainer)

      // Verify that useToast is called and its return values are used
      expect(mockUseToast).toHaveBeenCalled()
      expect(mockToasts).toHaveBeenCalled()
    })

    it('should handle toast state changes reactively', async () => {
      // Start with one toast
      const initialToast = createMockToast({ message: 'Initial toast' })
      mockToasts.mockReturnValue({ value: [initialToast] })

      const wrapper = mount(ToastContainer)
      expect(wrapper.findAllComponents({ name: 'ToastItem' })).toHaveLength(1)

      // Add another toast
      const newToast = createMockToast({ message: 'New toast' })
      mockToasts.mockReturnValue({ value: [initialToast, newToast] })
      await wrapper.vm.$forceUpdate()
      await nextTick()

      expect(wrapper.findAllComponents({ name: 'ToastItem' })).toHaveLength(2)
    })
  })

  describe('edge cases and error handling', () => {
    it('should handle malformed toast data gracefully', () => {
      const malformedToast = {
        id: 'malformed',
        // Missing required properties
      } as any

      mockToasts.mockReturnValue({ value: [malformedToast] })

      expect(() => mount(ToastContainer)).not.toThrow()
    })

    it('should handle window object being undefined (SSR)', () => {
      const originalWindow = global.window
      delete (global as any).window

      mockToasts.mockReturnValue({ value: [] })

      expect(() => mount(ToastContainer)).not.toThrow()

      global.window = originalWindow
    })

    it('should handle rapid mount/unmount cycles', () => {
      mockToasts.mockReturnValue({ value: [] })

      for (let i = 0; i < 10; i++) {
        const wrapper = mount(ToastContainer)
        wrapper.unmount()
      }

      // Should complete without errors
      expect(true).toBe(true)
    })
  })
})