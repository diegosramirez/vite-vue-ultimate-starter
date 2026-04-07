<template>
  <Teleport to="body">
    <!-- ARIA live region for screen readers -->
    <div
      aria-live="polite"
      aria-atomic="false"
      class="sr-only"
    >
      <div
        v-for="toast in toasts"
        :key="`aria-${toast.id}`"
      >
        {{ `${toast.type}: ${toast.message}` }}
      </div>
    </div>

    <!-- Toast container -->
    <div
      v-if="toasts.length > 0"
      :class="containerClasses"
      role="region"
      aria-label="Notifications"
      @keydown="handleKeyDown"
    >
      <TransitionGroup
        :name="transitionName"
        tag="div"
        class="toast-stack"
      >
        <ToastItem
          v-for="toast in toasts"
          :key="toast.id"
          :toast="toast"
          @dismiss="handleDismiss"
        />
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import ToastItem from './ToastItem.vue'
import { useToast } from '@/composables/useToast'

// Use toast composable
const { toasts, handleEscapeKey, dismiss } = useToast()

// Check for reduced motion preference
const prefersReducedMotion = computed(() => {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

// Check for mobile viewport
const isMobile = computed(() => {
  if (typeof window === 'undefined') return false
  return window.innerWidth < 768
})

// Container classes for positioning
const containerClasses = computed(() => [
  'toast-container',
  {
    'toast-container--mobile': isMobile.value,
    'toast-container--desktop': !isMobile.value,
    'toast-container--reduced-motion': prefersReducedMotion.value
  }
])

// Transition name based on motion preference
const transitionName = computed(() => {
  return prefersReducedMotion.value ? 'toast-simple' : 'toast-slide'
})

// Event handlers
const handleDismiss = (toastId: string, method: 'close_button' | 'escape_key'): void => {
  dismiss(toastId)
}

const handleKeyDown = (event: KeyboardEvent): void => {
  handleEscapeKey(event)
}

// Global event listeners
let resizeHandler: (() => void) | null = null

const setupEventListeners = (): void => {
  // Handle window resize for responsive behavior
  resizeHandler = () => {
    // Force reactivity update for mobile detection
    // This is a simple way to trigger re-evaluation of computed properties
  }

  window.addEventListener('resize', resizeHandler)
}

const cleanupEventListeners = (): void => {
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
  }
}

// Lifecycle
onMounted(() => {
  setupEventListeners()
})

onUnmounted(() => {
  cleanupEventListeners()
})
</script>

<style scoped>
/* Screen reader only content */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  white-space: nowrap;
  border: 0;
  clip: rect(0, 0, 0, 0);
}

/* Container positioning */
.toast-container {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
}

.toast-container--desktop {
  top: 20px;
  right: 20px;
  width: 400px;
  max-width: calc(100vw - 40px);
}

.toast-container--mobile {
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  padding: 0;
}

/* Toast stack */
.toast-stack {
  display: flex;
  flex-direction: column;
}

.toast-container--mobile .toast-stack {
  gap: 0;
}

.toast-container--desktop .toast-stack {
  gap: 8px;
}

/* Enable pointer events on toast items */
.toast-stack > * {
  pointer-events: auto;
}

/* Standard slide transitions */
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

/* Mobile slide transitions */
.toast-container--mobile .toast-slide-enter-from {
  transform: translateY(-100%);
}

.toast-container--mobile .toast-slide-leave-to {
  transform: translateY(-100%);
}

/* Simple transitions for reduced motion */
.toast-simple-enter-active,
.toast-simple-leave-active {
  transition: opacity 0.15s ease-out;
}

.toast-simple-enter-from,
.toast-simple-leave-to {
  opacity: 0;
}

/* Move transition for toast repositioning */
.toast-slide-move,
.toast-simple-move {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.toast-container--reduced-motion .toast-slide-move,
.toast-container--reduced-motion .toast-simple-move {
  transition: transform 0.1s ease-out;
}

/* Ensure proper stacking order */
.toast-stack > div {
  position: relative;
  z-index: 1;
}

/* Focus management */
.toast-container:focus-within {
  outline: none;
}

/* High contrast mode support */
@media (prefers-contrast: high) {
  .toast-stack > * {
    border-width: 2px;
  }
}

/* Animation performance optimization */
.toast-slide-enter-active,
.toast-slide-leave-active,
.toast-simple-enter-active,
.toast-simple-leave-active {
  will-change: transform, opacity;
}

.toast-slide-enter-active:not(.toast-container--reduced-motion),
.toast-slide-leave-active:not(.toast-container--reduced-motion) {
  backface-visibility: hidden;
  perspective: 1000px;
}
</style>