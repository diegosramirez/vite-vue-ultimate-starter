<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <Transition
    name="toast-slide"
    @enter="onEnter"
    @leave="onLeave"
  >
    <div
      v-if="isVisible"
      :class="toastClasses"
      :style="toastStyle"
      role="alert"
      :aria-live="variant.ariaLive"
      @mouseenter="pauseTimer"
      @mouseleave="resumeTimer"
      @touchstart="handleTouchStart"
      @touchend="handleTouchEnd"
      @touchcancel="handleTouchEnd"
    >
      <div class="toast-icon">
        {{ variant.icon }}
      </div>
      <div class="toast-message">
        {{ message }}
      </div>
      <button
        class="toast-close"
        @click="handleClose"
        aria-label="Close notification"
        type="button"
      >
        ×
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { TOAST_VARIANTS } from '../../types/toast'

interface Props {
  id: string
  message: string
  type: 'success' | 'error' | 'warning'
  onDismiss: (id: string, method?: string) => void
  onPause?: (id: string, method: string) => void
}

const props = defineProps<Props>()
const isVisible = ref(true)
const timer = ref<number | null>(null)
const startTime = ref<number>(0)
const remainingTime = ref<number>(0)
const isPaused = ref(false)
const touchTimeout = ref<number | null>(null)

const variant = computed(() => TOAST_VARIANTS[props.type])

const toastClasses = computed(() => [
  'toast',
  `toast--${props.type}`,
  { 'toast--paused': isPaused.value }
])

const toastStyle = computed(() => ({
  backgroundColor: variant.value.color,
  color: '#ffffff'
}))

function startTimer() {
  if (isPaused.value) return

  startTime.value = Date.now()
  remainingTime.value = variant.value.duration

  timer.value = setTimeout(() => {
    props.onDismiss(props.id, 'auto')
  }, variant.value.duration)
}

function clearTimer() {
  if (timer.value) {
    clearTimeout(timer.value)
    timer.value = null
  }
}

function pauseTimer() {
  if (!timer.value || isPaused.value) return

  isPaused.value = true
  clearTimer()
  remainingTime.value = Math.max(0, remainingTime.value - (Date.now() - startTime.value))
  props.onPause?.(props.id, 'hover')
}

function resumeTimer() {
  if (!isPaused.value) return

  isPaused.value = false
  if (remainingTime.value > 0) {
    timer.value = setTimeout(() => {
      props.onDismiss(props.id, 'auto')
    }, remainingTime.value)
  }
}

function handleTouchStart() {
  touchTimeout.value = setTimeout(() => {
    pauseTimer()
    props.onPause?.(props.id, 'touch')
  }, 500) // 500ms touch-and-hold threshold
}

function handleTouchEnd() {
  if (touchTimeout.value) {
    clearTimeout(touchTimeout.value)
    touchTimeout.value = null
  }
  resumeTimer()
}

function handleClose() {
  props.onDismiss(props.id, 'close_button')
}

function onEnter(el: Element) {
  const element = el as HTMLElement
  element.style.transform = 'translateX(100%)'
  element.style.opacity = '0'

  requestAnimationFrame(() => {
    element.style.transition = 'transform 300ms ease-out, opacity 300ms ease-out'
    element.style.transform = 'translateX(0)'
    element.style.opacity = '1'
  })
}

function onLeave(el: Element) {
  const element = el as HTMLElement
  element.style.transition = 'opacity 200ms ease-out'
  element.style.opacity = '0'
}

onMounted(() => {
  startTimer()
})

onUnmounted(() => {
  clearTimer()
  if (touchTimeout.value) {
    clearTimeout(touchTimeout.value)
  }
})
</script>

<style scoped>
.toast {
  min-width: 320px;
  max-width: 480px;
  padding: 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  font-size: 14px;
  line-height: 1.4;
  position: relative;
  z-index: 9999;
}

.toast-icon {
  font-size: 16px;
  font-weight: bold;
  flex-shrink: 0;
}

.toast-message {
  flex: 1;
  word-break: break-word;
}

.toast-close {
  background: none;
  border: none;
  color: inherit;
  font-size: 20px;
  line-height: 1;
  padding: 0;
  margin: 0;
  cursor: pointer;
  opacity: 0.7;
  transition: opacity 0.2s;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toast-close:hover {
  opacity: 1;
}

.toast--paused {
  filter: brightness(1.1);
}

@media (max-width: 768px) {
  .toast {
    min-width: 280px;
    max-width: calc(100vw - 32px);
    font-size: 13px;
  }
}
</style>