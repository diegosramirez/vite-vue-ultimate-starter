import type { Ref } from 'vue'

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'warning'
  timestamp: number
  isVisible: boolean
}

export interface UseToast {
  show(message: string, type: 'success' | 'error' | 'warning'): string
  clear(): void
  toasts: Readonly<Ref<Toast[]>>
}

export interface ToastVariant {
  color: string
  icon: string
  duration: number
  ariaLive: 'polite' | 'assertive'
}

export const TOAST_VARIANTS: Record<string, ToastVariant> = {
  success: {
    color: '#10B981',
    icon: '✓',
    duration: 3500, // 3-4s range
    ariaLive: 'polite'
  },
  error: {
    color: '#EF4444',
    icon: '✕',
    duration: 7500, // 7-8s range
    ariaLive: 'assertive'
  },
  warning: {
    color: '#F59E0B',
    icon: '⚠',
    duration: 5000, // 5s
    ariaLive: 'polite'
  }
}

export const TOAST_CONFIG = {
  MAX_STACK: 5,
  ANIMATION_DURATION: 300,
  FADE_DURATION: 200,
  STACK_GAP: 8
}

export interface TrackingEvent {
  name: string
  properties: Record<string, any>
}