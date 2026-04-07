export type ToastType = 'success' | 'error' | 'warning' | 'info'

export type ToastPosition = 'top-right' | 'top-center' | 'top-left' | 'bottom-right' | 'bottom-center' | 'bottom-left'

export interface ToastOptions {
  /** Duration in milliseconds before auto-dismiss. Set to 0 for manual dismiss only */
  duration?: number
  /** Whether the toast should persist until manually dismissed */
  persistent?: boolean
  /** Custom position override */
  position?: ToastPosition
}

export interface Toast {
  /** Unique identifier for the toast */
  id: string
  /** Toast type affecting styling and icon */
  type: ToastType
  /** Message content to display */
  message: string
  /** Timestamp when toast was created */
  timestamp: number
  /** Whether the toast is currently visible */
  isVisible: boolean
  /** Duration before auto-dismiss (0 means manual only) */
  duration: number
  /** Whether this toast persists until manually dismissed */
  persistent: boolean
}

export interface ToastTrackingEvent {
  /** Event name for analytics */
  event_name: 'toast_shown' | 'toast_dismissed_manual' | 'toast_dismissed_auto' | 'toast_system_error'
  /** Toast type */
  type: ToastType
  /** Toast message content */
  message?: string
  /** Event timestamp */
  timestamp: number
  /** User identifier */
  user_id?: string
  /** Duration the toast was shown before dismissal */
  duration_shown?: number
  /** Method used to dismiss (close_button, escape_key, auto) */
  dismiss_method?: 'close_button' | 'escape_key' | 'auto'
  /** Whether full duration elapsed for auto-dismiss */
  full_duration?: boolean
  /** Whether user interacted with toast before dismiss */
  user_interaction?: boolean
  /** Error type for system errors */
  error_type?: string
  /** Additional context for errors */
  context?: string
}

export interface ToastConfig {
  /** Maximum number of toasts to display simultaneously */
  maxToasts: number
  /** Default duration for auto-dismiss in milliseconds */
  defaultDuration: number
  /** Debounce window for identical messages in milliseconds */
  debounceWindow: number
  /** Default position for toast container */
  defaultPosition: ToastPosition
  /** Whether to respect user's reduced motion preference */
  respectReducedMotion: boolean
}

export const DEFAULT_TOAST_CONFIG: ToastConfig = {
  maxToasts: 5,
  defaultDuration: 5000,
  debounceWindow: 500,
  defaultPosition: 'top-right',
  respectReducedMotion: true
}

export const TOAST_ICONS = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ'
} as const

export const TOAST_ARIA_LABELS = {
  success: 'Success notification',
  error: 'Error notification',
  warning: 'Warning notification',
  info: 'Information notification'
} as const