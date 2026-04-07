import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useToast } from '../useToast'
import type { Toast } from '../toast.types'

// Mock window.setTimeout and window.clearTimeout
vi.useFakeTimers()

describe('useToast', () => {
  let toast: ReturnType<typeof useToast>

  beforeEach(() => {
    vi.clearAllTimers()
    toast = useToast()
  })

  afterEach(() => {
    toast.cleanup()
    vi.clearAllTimers()
  })

  describe('toast creation', () => {
    it('should create a success toast', () => {
      const id = toast.success('Test success message')

      expect(id).toBeTruthy()
      expect(toast.toasts.value).toHaveLength(1)

      const createdToast = toast.toasts.value[0]
      expect(createdToast.type).toBe('success')
      expect(createdToast.message).toBe('Test success message')
      expect(createdToast.isVisible).toBe(true)
    })

    it('should create an error toast', () => {
      const id = toast.error('Test error message')

      expect(id).toBeTruthy()
      expect(toast.toasts.value).toHaveLength(1)

      const createdToast = toast.toasts.value[0]
      expect(createdToast.type).toBe('error')
      expect(createdToast.message).toBe('Test error message')
    })

    it('should create a warning toast', () => {
      const id = toast.warning('Test warning message')

      expect(id).toBeTruthy()
      expect(toast.toasts.value).toHaveLength(1)

      const createdToast = toast.toasts.value[0]
      expect(createdToast.type).toBe('warning')
      expect(createdToast.message).toBe('Test warning message')
    })

    it('should create an info toast', () => {
      const id = toast.info('Test info message')

      expect(id).toBeTruthy()
      expect(toast.toasts.value).toHaveLength(1)

      const createdToast = toast.toasts.value[0]
      expect(createdToast.type).toBe('info')
      expect(createdToast.message).toBe('Test info message')
    })

    it('should create toasts with unique IDs', () => {
      const id1 = toast.success('Message 1')
      const id2 = toast.success('Message 2')

      expect(id1).not.toBe(id2)
      expect(toast.toasts.value).toHaveLength(2)
    })
  })

  describe('toast options', () => {
    it('should create persistent toast when specified', () => {
      const id = toast.success('Persistent message', { persistent: true })

      const createdToast = toast.toasts.value[0]
      expect(createdToast.persistent).toBe(true)
      expect(createdToast.duration).toBe(0)
    })

    it('should use custom duration when specified', () => {
      const customDuration = 10000
      const id = toast.success('Custom duration', { duration: customDuration })

      const createdToast = toast.toasts.value[0]
      expect(createdToast.duration).toBe(customDuration)
    })
  })

  describe('auto-dismiss functionality', () => {
    it('should auto-dismiss toast after specified duration', () => {
      const id = toast.success('Auto dismiss test', { duration: 1000 })

      expect(toast.toasts.value).toHaveLength(1)

      // Fast-forward time by 1 second
      vi.advanceTimersByTime(1000)

      expect(toast.toasts.value).toHaveLength(0)
    })

    it('should not auto-dismiss persistent toasts', () => {
      const id = toast.success('Persistent test', { persistent: true })

      expect(toast.toasts.value).toHaveLength(1)

      // Fast-forward time by default duration (5 seconds)
      vi.advanceTimersByTime(5000)

      expect(toast.toasts.value).toHaveLength(1)
    })
  })

  describe('manual dismiss', () => {
    it('should dismiss toast by ID', () => {
      const id1 = toast.success('Message 1')
      const id2 = toast.success('Message 2')

      expect(toast.toasts.value).toHaveLength(2)

      toast.dismiss(id1)

      expect(toast.toasts.value).toHaveLength(1)
      expect(toast.toasts.value[0].id).toBe(id2)
    })

    it('should dismiss all toasts', () => {
      toast.success('Message 1')
      toast.error('Message 2')
      toast.warning('Message 3')

      expect(toast.toasts.value).toHaveLength(3)

      toast.dismissAll()

      expect(toast.toasts.value).toHaveLength(0)
    })

    it('should handle dismiss of non-existent toast gracefully', () => {
      toast.success('Existing message')

      expect(toast.toasts.value).toHaveLength(1)

      toast.dismiss('non-existent-id')

      expect(toast.toasts.value).toHaveLength(1)
    })
  })

  describe('debouncing', () => {
    it('should prevent duplicate messages within debounce window', () => {
      const message = 'Duplicate message'

      const id1 = toast.success(message)
      const id2 = toast.success(message) // Should be debounced

      expect(id1).toBeTruthy()
      expect(id2).toBe('') // Empty string indicates debounced
      expect(toast.toasts.value).toHaveLength(1)
    })

    it('should allow duplicate messages after debounce window', () => {
      const message = 'Duplicate message'

      const id1 = toast.success(message)

      // Fast-forward time beyond debounce window (500ms)
      vi.advanceTimersByTime(600)

      const id2 = toast.success(message)

      expect(id1).toBeTruthy()
      expect(id2).toBeTruthy()
      expect(toast.toasts.value).toHaveLength(2)
    })
  })

  describe('maximum toasts limit', () => {
    it('should enforce maximum toast limit by removing oldest', () => {
      // Create 5 toasts (the maximum)
      for (let i = 1; i <= 5; i++) {
        toast.success(`Message ${i}`)
      }

      expect(toast.toasts.value).toHaveLength(5)

      // Add one more toast - should remove the oldest
      toast.success('Message 6')

      expect(toast.toasts.value).toHaveLength(5)

      // First toast should be removed, last should be "Message 6"
      const messages = toast.toasts.value.map(t => t.message)
      expect(messages).not.toContain('Message 1')
      expect(messages).toContain('Message 6')
    })
  })

  describe('escape key handling', () => {
    it('should dismiss latest toast on escape key', () => {
      const id1 = toast.success('First message')
      const id2 = toast.success('Second message')

      expect(toast.toasts.value).toHaveLength(2)

      // Simulate escape key press
      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' })
      toast.handleEscapeKey(escapeEvent)

      expect(toast.toasts.value).toHaveLength(1)
      expect(toast.toasts.value[0].id).toBe(id1)
    })

    it('should handle escape key when no toasts exist', () => {
      expect(toast.toasts.value).toHaveLength(0)

      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' })

      expect(() => toast.handleEscapeKey(escapeEvent)).not.toThrow()
      expect(toast.toasts.value).toHaveLength(0)
    })

    it('should not dismiss on non-escape keys', () => {
      const id = toast.success('Test message')

      expect(toast.toasts.value).toHaveLength(1)

      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' })
      toast.handleEscapeKey(enterEvent)

      expect(toast.toasts.value).toHaveLength(1)
    })
  })

  describe('cleanup', () => {
    it('should clear all timers on cleanup', () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout')

      toast.success('Message 1')
      toast.success('Message 2')

      toast.cleanup()

      expect(clearTimeoutSpy).toHaveBeenCalled()
    })

    it('should clear recent messages cache on cleanup', () => {
      const message = 'Cached message'

      toast.success(message)
      const id1 = toast.success(message) // Should be debounced

      expect(id1).toBe('')

      toast.cleanup()

      // After cleanup, should allow the message again
      const id2 = toast.success(message)
      expect(id2).toBeTruthy()
    })
  })

  describe('reactive behavior', () => {
    it('should provide reactive toast array', () => {
      expect(toast.toasts.value).toEqual([])

      toast.success('Test message')

      expect(toast.toasts.value).toHaveLength(1)
      expect(toast.toasts.value[0].message).toBe('Test message')
    })

    it('should filter only visible toasts', () => {
      toast.success('Visible message')

      expect(toast.toasts.value).toHaveLength(1)
      expect(toast.toasts.value[0].isVisible).toBe(true)
    })
  })
})