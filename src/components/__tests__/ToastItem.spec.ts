import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ToastItem from '../ToastItem.vue'
import type { Toast } from '@/composables/toast.types'

// Mock requestAnimationFrame and cancelAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => {
  setTimeout(cb, 16)
  return 1
})
global.cancelAnimationFrame = vi.fn()

// Mock window.matchMedia for reduced motion detection
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: query === '(prefers-reduced-motion: reduce)' ? false : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

describe('ToastItem', () => {
  const createMockToast = (overrides?: Partial<Toast>): Toast => ({
    id: 'test-toast-id',
    type: 'success',
    message: 'Test message',
    timestamp: Date.now(),
    isVisible: true,
    duration: 5000,
    persistent: false,
    ...overrides
  })

  const createWrapper = (toast: Toast) => {
    return mount(ToastItem, {
      props: { toast }
    })
  }

  describe('rendering', () => {
    it('should render toast message correctly', () => {
      const toast = createMockToast({ message: 'Success message' })
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-message').text()).toBe('Success message')
    })

    it('should display correct icon for each toast type', () => {
      const testCases = [
        { type: 'success' as const, icon: '✓' },
        { type: 'error' as const, icon: '✕' },
        { type: 'warning' as const, icon: '⚠' },
        { type: 'info' as const, icon: 'ℹ' }
      ]

      testCases.forEach(({ type, icon }) => {
        const toast = createMockToast({ type })
        const wrapper = createWrapper(toast)

        expect(wrapper.find('.toast-icon').text()).toBe(icon)
      })
    })

    it('should apply correct CSS classes for each toast type', () => {
      const testCases = ['success', 'error', 'warning', 'info'] as const

      testCases.forEach(type => {
        const toast = createMockToast({ type })
        const wrapper = createWrapper(toast)

        expect(wrapper.find('.toast-item').classes()).toContain(`toast-item--${type}`)
      })
    })

    it('should render close button', () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      const closeButton = wrapper.find('.toast-close')
      expect(closeButton.exists()).toBe(true)
      expect(closeButton.attributes('aria-label')).toBe('Close success notification')
    })

    it('should show progress bar for non-persistent toasts', () => {
      const toast = createMockToast({ persistent: false, duration: 5000 })
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-progress').exists()).toBe(true)
    })

    it('should not show progress bar for persistent toasts', () => {
      const toast = createMockToast({ persistent: true, duration: 0 })
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-progress').exists()).toBe(false)
    })
  })

  describe('accessibility', () => {
    it('should have correct ARIA attributes', () => {
      const toast = createMockToast({ type: 'success' })
      const wrapper = createWrapper(toast)

      const toastElement = wrapper.find('.toast-item')
      expect(toastElement.attributes('role')).toBe('alert')
      expect(toastElement.attributes('aria-label')).toBe('Success notification')
      expect(toastElement.attributes('aria-live')).toBe('polite')
      expect(toastElement.attributes('tabindex')).toBe('0')
    })

    it('should use assertive aria-live for error toasts', () => {
      const toast = createMockToast({ type: 'error' })
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-item').attributes('aria-live')).toBe('assertive')
    })

    it('should use polite aria-live for non-error toasts', () => {
      const testCases = ['success', 'warning', 'info'] as const

      testCases.forEach(type => {
        const toast = createMockToast({ type })
        const wrapper = createWrapper(toast)

        expect(wrapper.find('.toast-item').attributes('aria-live')).toBe('polite')
      })
    })

    it('should have accessible close button label', () => {
      const testCases = [
        { type: 'success' as const, expected: 'Close success notification' },
        { type: 'error' as const, expected: 'Close error notification' },
        { type: 'warning' as const, expected: 'Close warning notification' },
        { type: 'info' as const, expected: 'Close information notification' }
      ]

      testCases.forEach(({ type, expected }) => {
        const toast = createMockToast({ type })
        const wrapper = createWrapper(toast)

        expect(wrapper.find('.toast-close').attributes('aria-label')).toBe(expected)
      })
    })

    it('should hide progress bar from screen readers', () => {
      const toast = createMockToast({ persistent: false })
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-progress').attributes('aria-hidden')).toBe('true')
    })

    it('should hide icon from screen readers', () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-icon').attributes('aria-hidden')).toBe('true')
    })
  })

  describe('user interactions', () => {
    it('should emit dismiss event when close button is clicked', async () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      await wrapper.find('.toast-close').trigger('click')

      expect(wrapper.emitted('dismiss')).toBeTruthy()
      expect(wrapper.emitted('dismiss')?.[0]).toEqual([toast.id, 'close_button'])
    })

    it('should emit dismiss event on Escape key press', async () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      await wrapper.find('.toast-item').trigger('keydown', { key: 'Escape' })

      expect(wrapper.emitted('dismiss')).toBeTruthy()
      expect(wrapper.emitted('dismiss')?.[0]).toEqual([toast.id, 'escape_key'])
    })

    it('should not emit dismiss event on non-Escape key press', async () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      await wrapper.find('.toast-item').trigger('keydown', { key: 'Enter' })

      expect(wrapper.emitted('dismiss')).toBeFalsy()
    })

    it('should be focusable', () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-item').attributes('tabindex')).toBe('0')
    })
  })

  describe('reduced motion support', () => {
    beforeEach(() => {
      // Reset matchMedia mock before each test
      (window.matchMedia as any).mockImplementation(query => ({
        matches: query === '(prefers-reduced-motion: reduce)' ? true : false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    })

    it('should apply reduced motion class when user prefers reduced motion', () => {
      const toast = createMockToast()
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-item').classes()).toContain('toast-item--reduced-motion')
    })

    it('should apply reduced motion class to progress bar when user prefers reduced motion', () => {
      const toast = createMockToast({ persistent: false })
      const wrapper = createWrapper(toast)

      expect(wrapper.find('.toast-progress').classes()).toContain('reduced-motion')
    })
  })

  describe('progress bar styling', () => {
    it('should set progress duration CSS custom property', () => {
      const toast = createMockToast({ duration: 3000, persistent: false })
      const wrapper = createWrapper(toast)

      const progressBar = wrapper.find('.toast-progress')
      expect(progressBar.attributes('style')).toContain('--progress-duration: 3000ms')
    })

    it('should use 0s duration for reduced motion', () => {
      // Mock reduced motion preference
      (window.matchMedia as any).mockImplementation(query => ({
        matches: query === '(prefers-reduced-motion: reduce)' ? true : false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))

      const toast = createMockToast({ duration: 3000, persistent: false })
      const wrapper = createWrapper(toast)

      const progressBar = wrapper.find('.toast-progress')
      expect(progressBar.attributes('style')).toContain('--progress-duration: 0s')
    })
  })

  describe('cleanup', () => {
    it('should unmount without errors', () => {
      const toast = createMockToast({ persistent: false })
      const wrapper = createWrapper(toast)

      expect(() => wrapper.unmount()).not.toThrow()
    })
  })
})