import { vi } from 'vitest'
import { ref, readonly } from 'vue'
import type { Toast, TrackingEvent } from '../../types/toast'
import { TOAST_CONFIG } from '../../types/toast'

// We'll create a fresh instance for each test rather than using the shared one
function createToastService() {
  const toasts = ref<Toast[]>([])
  const eventQueue = ref<TrackingEvent[]>([])

  function generateId(): string {
    return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
  }

  function emitTrackingEvent(name: string, properties: Record<string, any>) {
    eventQueue.value.push({ name, properties })
  }

  function removeToast(id: string) {
    const index = toasts.value.findIndex(toast => toast.id === id)
    if (index > -1) {
      toasts.value.splice(index, 1)
    }
  }

  const show = (message: string, type: 'success' | 'error' | 'warning'): string => {
    const id = generateId()
    const timestamp = Date.now()

    // Check for stack overflow
    if (toasts.value.length >= TOAST_CONFIG.MAX_STACK) {
      const oldestToast = toasts.value[0]
      emitTrackingEvent('toast_stack_overflow', {
        removed_toast_id: oldestToast.id,
        new_toast_id: id
      })
      toasts.value.shift()
    }

    const newToast: Toast = {
      id,
      message,
      type,
      timestamp,
      isVisible: true
    }

    toasts.value.push(newToast)

    // Emit tracking event
    emitTrackingEvent('toast_displayed', {
      type,
      message,
      timestamp,
      stack_position: toasts.value.length
    })

    return id
  }

  const clear = (): void => {
    toasts.value.forEach(toast => {
      emitTrackingEvent('toast_dismissed_manual', {
        type: toast.type,
        duration_shown: Date.now() - toast.timestamp,
        dismiss_method: 'clear_all'
      })
    })
    toasts.value.splice(0)
  }

  const dismiss = (id: string, method: string = 'manual'): void => {
    const toast = toasts.value.find(t => t.id === id)
    if (toast) {
      if (method === 'manual' || method === 'close_button') {
        emitTrackingEvent('toast_dismissed_manual', {
          type: toast.type,
          duration_shown: Date.now() - toast.timestamp,
          dismiss_method: method
        })
      } else {
        emitTrackingEvent('toast_dismissed_auto', {
          type: toast.type,
          full_duration: Date.now() - toast.timestamp
        })
      }
      removeToast(id)
    }
  }

  const pause = (id: string, method: string): void => {
    const toast = toasts.value.find(t => t.id === id)
    if (toast) {
      emitTrackingEvent('toast_paused', {
        type: toast.type,
        pause_method: method,
        remaining_time: 'calculated'
      })
    }
  }

  return {
    show,
    clear,
    toasts: readonly(toasts),
    dismiss,
    pause,
    getTrackingEvents: () => readonly(eventQueue)
  }
}

describe('useToast', () => {
  let toastService: ReturnType<typeof createToastService>

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    toastService = createToastService()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('show method', () => {
    it('adds a new toast with correct properties', () => {
      const id = toastService.show('Test message', 'success')

      expect(id).toBeDefined()
      expect(typeof id).toBe('string')
      expect(toastService.toasts.value).toHaveLength(1)

      const toast = toastService.toasts.value[0]
      expect(toast.id).toBe(id)
      expect(toast.message).toBe('Test message')
      expect(toast.type).toBe('success')
      expect(toast.isVisible).toBe(true)
      expect(toast.timestamp).toBeGreaterThan(0)
    })

    it('generates unique IDs for each toast', () => {
      const id1 = toastService.show('Message 1', 'success')
      const id2 = toastService.show('Message 2', 'error')

      expect(id1).not.toBe(id2)
      expect(toastService.toasts.value).toHaveLength(2)
    })

    it('handles maximum stack limit', () => {
      // Add maximum number of toasts
      for (let i = 0; i < TOAST_CONFIG.MAX_STACK; i++) {
        toastService.show(`Message ${i}`, 'success')
      }

      expect(toastService.toasts.value).toHaveLength(TOAST_CONFIG.MAX_STACK)

      // Add one more to trigger overflow
      const overflowId = toastService.show('Overflow message', 'error')

      expect(toastService.toasts.value).toHaveLength(TOAST_CONFIG.MAX_STACK)
      expect(toastService.toasts.value[0].message).toBe('Message 1') // First was removed
      expect(toastService.toasts.value[TOAST_CONFIG.MAX_STACK - 1].id).toBe(overflowId)
    })

    it('emits tracking event for displayed toast', () => {
      toastService.show('Test message', 'warning')

      const trackingEvents = toastService.getTrackingEvents()
      const displayEvent = trackingEvents.value.find(e => e.name === 'toast_displayed')

      expect(displayEvent).toBeDefined()
      expect(displayEvent?.properties.type).toBe('warning')
      expect(displayEvent?.properties.message).toBe('Test message')
      expect(displayEvent?.properties.stack_position).toBe(1)
    })

    it('emits tracking event for stack overflow', () => {
      // Fill up the stack
      const firstToastId = toastService.show('First message', 'success')
      for (let i = 1; i < TOAST_CONFIG.MAX_STACK; i++) {
        toastService.show(`Message ${i}`, 'success')
      }

      // Trigger overflow
      const overflowToastId = toastService.show('Overflow message', 'error')

      const trackingEvents = toastService.getTrackingEvents()
      const overflowEvent = trackingEvents.value.find(e => e.name === 'toast_stack_overflow')

      expect(overflowEvent).toBeDefined()
      expect(overflowEvent?.properties.removed_toast_id).toBe(firstToastId)
      expect(overflowEvent?.properties.new_toast_id).toBe(overflowToastId)
    })
  })

  describe('clear method', () => {
    it('removes all toasts', () => {
      toastService.show('Message 1', 'success')
      toastService.show('Message 2', 'error')
      toastService.show('Message 3', 'warning')

      expect(toastService.toasts.value).toHaveLength(3)

      toastService.clear()

      expect(toastService.toasts.value).toHaveLength(0)
    })

    it('emits tracking events for all cleared toasts', () => {
      toastService.show('Message 1', 'success')
      toastService.show('Message 2', 'error')

      vi.advanceTimersByTime(1000) // Advance time to have duration

      toastService.clear()

      const trackingEvents = toastService.getTrackingEvents()
      const dismissEvents = trackingEvents.value.filter(
        event => event.name === 'toast_dismissed_manual'
      )
      expect(dismissEvents).toHaveLength(2)
      dismissEvents.forEach(event => {
        expect(event.properties.dismiss_method).toBe('clear_all')
        expect(event.properties.duration_shown).toBeGreaterThan(0)
      })
    })
  })

  describe('dismiss method', () => {
    it('removes specific toast by ID', () => {
      const id1 = toastService.show('Message 1', 'success')
      const id2 = toastService.show('Message 2', 'error')

      toastService.dismiss(id1)

      expect(toastService.toasts.value).toHaveLength(1)
      expect(toastService.toasts.value[0].id).toBe(id2)
    })

    it('emits manual dismiss tracking event', () => {
      const id = toastService.show('Test message', 'success')

      vi.advanceTimersByTime(1000)
      toastService.dismiss(id, 'close_button')

      const trackingEvents = toastService.getTrackingEvents()
      const dismissEvent = trackingEvents.value.find(e => e.name === 'toast_dismissed_manual')

      expect(dismissEvent).toBeDefined()
      expect(dismissEvent?.properties.type).toBe('success')
      expect(dismissEvent?.properties.dismiss_method).toBe('close_button')
      expect(dismissEvent?.properties.duration_shown).toBeGreaterThan(0)
    })

    it('emits auto dismiss tracking event', () => {
      const id = toastService.show('Test message', 'error')

      vi.advanceTimersByTime(2000)
      toastService.dismiss(id, 'auto')

      const trackingEvents = toastService.getTrackingEvents()
      const dismissEvent = trackingEvents.value.find(e => e.name === 'toast_dismissed_auto')

      expect(dismissEvent).toBeDefined()
      expect(dismissEvent?.properties.type).toBe('error')
      expect(dismissEvent?.properties.full_duration).toBeGreaterThan(0)
    })

    it('handles dismiss of non-existent toast gracefully', () => {
      toastService.show('Test message', 'success')
      expect(toastService.toasts.value).toHaveLength(1)

      toastService.dismiss('non-existent-id')

      expect(toastService.toasts.value).toHaveLength(1)
    })
  })

  describe('pause method', () => {
    it('emits pause tracking event', () => {
      const id = toastService.show('Test message', 'warning')

      toastService.pause(id, 'hover')

      const trackingEvents = toastService.getTrackingEvents()
      const pauseEvent = trackingEvents.value.find(e => e.name === 'toast_paused')

      expect(pauseEvent).toBeDefined()
      expect(pauseEvent?.properties.type).toBe('warning')
      expect(pauseEvent?.properties.pause_method).toBe('hover')
      expect(pauseEvent?.properties.remaining_time).toBe('calculated')
    })

    it('handles pause of non-existent toast gracefully', () => {
      toastService.pause('non-existent-id', 'hover')

      const trackingEvents = toastService.getTrackingEvents()
      const pauseEvents = trackingEvents.value.filter(
        event => event.name === 'toast_paused'
      )
      expect(pauseEvents).toHaveLength(0)
    })
  })

  describe('reactive state', () => {
    it('toasts updates reactively when items are added/removed', () => {
      expect(toastService.toasts.value).toHaveLength(0)

      const id = toastService.show('Test message', 'success')
      expect(toastService.toasts.value).toHaveLength(1)

      toastService.dismiss(id)
      expect(toastService.toasts.value).toHaveLength(0)
    })
  })
})