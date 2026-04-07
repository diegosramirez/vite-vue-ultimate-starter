import { ref, computed, onUnmounted, getCurrentInstance } from 'vue'
import type {
  Toast,
  ToastType,
  ToastOptions,
  ToastConfig,
  ToastTrackingEvent
} from './toast.types'
import { DEFAULT_TOAST_CONFIG } from './toast.types'

// Global state for toast system
const toasts = ref<Toast[]>([])
const config = ref<ToastConfig>({ ...DEFAULT_TOAST_CONFIG })

// Timer management for auto-dismiss
const timers = new Map<string, number>()

// Debounce tracking for identical messages
const recentMessages = new Map<string, number>()

// Generate unique ID for each toast
function generateId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
}

// Clean up timer for a specific toast
function clearTimer(toastId: string): void {
  const timer = timers.get(toastId)
  if (timer) {
    clearTimeout(timer)
    timers.delete(toastId)
  }
}

// Track toast events for analytics
function trackToastEvent(event: ToastTrackingEvent): void {
  // In a real app, this would send to analytics service
  console.debug('Toast event:', event)
}

// Remove toast from state
function removeToast(toastId: string): void {
  const index = toasts.value.findIndex(t => t.id === toastId)
  if (index > -1) {
    toasts.value.splice(index, 1)
    clearTimer(toastId)
  }
}

// Check if message was recently shown (for debouncing)
function isDuplicateMessage(message: string): boolean {
  const now = Date.now()
  const lastShown = recentMessages.get(message)

  if (lastShown && (now - lastShown) < config.value.debounceWindow) {
    return true
  }

  recentMessages.set(message, now)
  return false
}

// Handle toast auto-dismiss when max limit is reached
function enforceMaxToasts(): void {
  while (toasts.value.length >= config.value.maxToasts) {
    const oldestToast = toasts.value[0]
    if (oldestToast) {
      dismissToast(oldestToast.id, 'auto', false)
    }
  }
}

// Create new toast
function createToast(
  type: ToastType,
  message: string,
  options: ToastOptions = {}
): string {
  // Check for duplicate messages
  if (isDuplicateMessage(message)) {
    return ''
  }

  // Enforce maximum toasts limit
  enforceMaxToasts()

  const duration = options.persistent ? 0 : (options.duration ?? config.value.defaultDuration)
  const toast: Toast = {
    id: generateId(),
    type,
    message,
    timestamp: Date.now(),
    isVisible: true,
    duration,
    persistent: options.persistent ?? false
  }

  toasts.value.push(toast)

  // Track toast display event
  trackToastEvent({
    event_name: 'toast_shown',
    type,
    message,
    timestamp: toast.timestamp,
    user_id: 'current-user' // In real app, get from auth service
  })

  // Set up auto-dismiss timer if not persistent
  if (!toast.persistent && duration > 0) {
    const timer = window.setTimeout(() => {
      dismissToast(toast.id, 'auto', true)
    }, duration)
    timers.set(toast.id, timer)
  }

  return toast.id
}

// Dismiss a specific toast
function dismissToast(
  toastId: string,
  method: 'close_button' | 'escape_key' | 'auto' = 'auto',
  fullDuration = false
): void {
  const toast = toasts.value.find(t => t.id === toastId)
  if (!toast) return

  const durationShown = Date.now() - toast.timestamp

  // Track dismissal event
  const eventName = method === 'auto' ? 'toast_dismissed_auto' : 'toast_dismissed_manual'
  trackToastEvent({
    event_name: eventName,
    type: toast.type,
    message: toast.message,
    timestamp: Date.now(),
    duration_shown: durationShown,
    dismiss_method: method,
    full_duration: fullDuration,
    user_interaction: method !== 'auto'
  })

  removeToast(toastId)
}

export function useToast() {
  // Public API methods
  const success = (message: string, options?: ToastOptions): string => {
    return createToast('success', message, options)
  }

  const error = (message: string, options?: ToastOptions): string => {
    return createToast('error', message, options)
  }

  const warning = (message: string, options?: ToastOptions): string => {
    return createToast('warning', message, options)
  }

  const info = (message: string, options?: ToastOptions): string => {
    return createToast('info', message, options)
  }

  const dismiss = (toastId: string): void => {
    dismissToast(toastId, 'close_button')
  }

  const dismissAll = (): void => {
    // Create copy of array since we're modifying it during iteration
    const toastIds = [...toasts.value].map(t => t.id)
    toastIds.forEach(id => dismissToast(id, 'close_button'))
  }

  // Handle Escape key for dismissing focused toast
  const handleEscapeKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && toasts.value.length > 0) {
      // Dismiss the most recent toast (last in array)
      const latestToast = toasts.value[toasts.value.length - 1]
      if (latestToast) {
        dismissToast(latestToast.id, 'escape_key')
      }
    }
  }

  // Reactive computed for active toasts (for easier filtering if needed)
  const activeToasts = computed(() =>
    toasts.value.filter(toast => toast.isVisible)
  )

  // Cleanup function
  const cleanup = (): void => {
    // Clear all timers
    timers.forEach((timer, toastId) => {
      clearTimeout(timer)
      timers.delete(toastId)
    })

    // Clear recent messages cache
    recentMessages.clear()

    // Clear toasts array
    toasts.value = []
  }

  // Auto-cleanup on component unmount (only when in a component context)
  const instance = getCurrentInstance()
  if (instance) {
    onUnmounted(() => {
      cleanup()
    })
  }

  return {
    // Methods
    success,
    error,
    warning,
    info,
    dismiss,
    dismissAll,
    handleEscapeKey,
    cleanup,

    // State
    toasts: activeToasts,
    config: computed(() => config.value)
  }
}