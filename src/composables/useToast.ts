import { ref, readonly } from 'vue'
import type { Toast, UseToast, TrackingEvent } from '../types/toast'
import { TOAST_CONFIG } from '../types/toast'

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

export function useToast(): UseToast {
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
      if (method === 'manual') {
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
        remaining_time: 'calculated' // This would be calculated in the component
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

// Global instance for easier testing and consistency
export const toast = useToast()