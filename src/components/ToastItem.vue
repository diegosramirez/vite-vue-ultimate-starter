<template>
  <div
    :class="toastClasses"
    :aria-label="ariaLabel"
    role="alert"
    :aria-live="ariaLive"
    tabindex="0"
    @keydown="handleKeyDown"
  >
    <!-- Toast content -->
    <div class="toast-content">
      <!-- Icon -->
      <div class="toast-icon" :aria-hidden="true">
        {{ icon }}
      </div>

      <!-- Message -->
      <div class="toast-message">
        {{ toast.message }}
      </div>

      <!-- Close button -->
      <button
        class="toast-close"
        type="button"
        :aria-label="`Close ${toast.type} notification`"
        @click="handleClose"
      >
        ×
      </button>
    </div>

    <!-- Progress bar for auto-dismiss -->
    <div
      v-if="showProgress"
      class="toast-progress"
      :class="{ 'reduced-motion': prefersReducedMotion }"
      :style="progressStyle"
      :aria-hidden="true"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Toast } from '@/composables/toast.types'
import { TOAST_ICONS, TOAST_ARIA_LABELS } from '@/composables/toast.types'

interface Props {
  toast: Toast
}

interface Emits {
  (e: 'dismiss', toastId: string, method: 'close_button' | 'escape_key'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// Check for reduced motion preference
const prefersReducedMotion = computed(() => {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

// Computed properties
const icon = computed(() => TOAST_ICONS[props.toast.type])

const ariaLabel = computed(() => TOAST_ARIA_LABELS[props.toast.type])

const ariaLive = computed(() => {
  // Error toasts are more urgent
  return props.toast.type === 'error' ? 'assertive' : 'polite'
})

const toastClasses = computed(() => [
  'toast-item',
  `toast-item--${props.toast.type}`,
  {
    'toast-item--reduced-motion': prefersReducedMotion.value
  }
])

const showProgress = computed(() => {
  return !props.toast.persistent && props.toast.duration > 0
})

const progressStyle = computed(() => {
  if (!showProgress.value) return {}

  const duration = props.toast.duration
  const animationDuration = prefersReducedMotion.value ? '0s' : `${duration}ms`

  return {
    '--progress-duration': animationDuration
  }
})

// Event handlers
const handleClose = (): void => {
  emit('dismiss', props.toast.id, 'close_button')
}

const handleKeyDown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') {
    emit('dismiss', props.toast.id, 'escape_key')
  }
}

// No lifecycle hooks needed - progress animation is handled via CSS
</script>

<style scoped>
.toast-item {
  position: relative;
  display: flex;
  flex-direction: column;
  background-color: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  min-height: 64px;
  margin-bottom: 8px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.toast-item:focus {
  outline: none;
  box-shadow: 0 0 0 2px #3b82f6, 0 0 0 4px rgba(59, 130, 246, 0.3);
}

.toast-item--reduced-motion {
  transition: opacity 0.15s ease-out;
}

/* Toast type variants */
.toast-item--success {
  border-color: #86efac;
}

.toast-item--success .toast-icon {
  color: #16a34a;
  background-color: #f0fdf4;
}

.toast-item--error {
  border-color: #fca5a5;
}

.toast-item--error .toast-icon {
  color: #dc2626;
  background-color: #fef2f2;
}

.toast-item--warning {
  border-color: #fde047;
}

.toast-item--warning .toast-icon {
  color: #ca8a04;
  background-color: #fefce8;
}

.toast-item--info {
  border-color: #93c5fd;
}

.toast-item--info .toast-icon {
  color: #2563eb;
  background-color: #eff6ff;
}

/* Content layout */
.toast-content {
  display: flex;
  align-items: flex-start;
  padding: 16px;
  gap: 12px;
  flex: 1;
}

.toast-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 600;
}

.toast-message {
  flex: 1;
  color: #111827;
  font-size: 14px;
  line-height: 1.6;
  word-wrap: break-word;
}

.toast-close {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: #9ca3af;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 20px;
  line-height: 1;
  transition: all 0.2s ease;
}

.toast-close:hover {
  color: #374151;
  background-color: #f3f4f6;
}

.toast-close:focus {
  outline: none;
  box-shadow: 0 0 0 2px #3b82f6;
}

/* Progress bar */
.toast-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 4px;
  width: 100%;
  background: linear-gradient(90deg, #d1d5db 0%, #9ca3af 100%);
  transform-origin: left center;
  animation: toast-progress var(--progress-duration, 5s) linear forwards;
}

.toast-item--success .toast-progress {
  background: linear-gradient(90deg, #4ade80 0%, #16a34a 100%);
}

.toast-item--error .toast-progress {
  background: linear-gradient(90deg, #f87171 0%, #dc2626 100%);
}

.toast-item--warning .toast-progress {
  background: linear-gradient(90deg, #facc15 0%, #ca8a04 100%);
}

.toast-item--info .toast-progress {
  background: linear-gradient(90deg, #60a5fa 0%, #2563eb 100%);
}

.toast-progress.reduced-motion {
  animation: none;
  opacity: 0.5;
}

/* Animations */
@keyframes toast-progress {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

/* Mobile responsive */
@media (max-width: 767px) {
  .toast-item {
    margin-bottom: 4px;
    border-radius: 0;
    border-left: none;
    border-right: none;
  }

  .toast-content {
    padding: 12px;
  }

  .toast-message {
    font-size: 12px;
  }
}

/* Dark mode support */
@media (prefers-color-scheme: dark) {
  .toast-item {
    background-color: #1f2937;
    border-color: #374151;
  }

  .toast-message {
    color: #f9fafb;
  }

  .toast-close {
    color: #6b7280;
  }

  .toast-close:hover {
    color: #d1d5db;
    background-color: #374151;
  }

  .toast-item--success {
    border-color: #16a34a;
  }

  .toast-item--error {
    border-color: #dc2626;
  }

  .toast-item--warning {
    border-color: #ca8a04;
  }

  .toast-item--info {
    border-color: #2563eb;
  }
}
</style>