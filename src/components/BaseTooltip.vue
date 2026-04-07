<template>
  <Teleport to="body">
    <div
      v-if="isVisible"
      ref="tooltipElement"
      class="base-tooltip"
      :class="{
        [`base-tooltip--${finalPosition}`]: true,
        'base-tooltip--no-animation': prefersReducedMotion
      }"
      :style="tooltipStyle"
      role="tooltip"
      :aria-describedby="ariaId"
      :data-tooltip-visible="isVisible"
      :data-tooltip-position="finalPosition"
      :data-tooltip-content="content"
      @mouseenter="onTooltipMouseEnter"
      @mouseleave="onTooltipMouseLeave"
    >
      <div class="base-tooltip__content">
        {{ content }}
      </div>
      <div class="base-tooltip__arrow" :class="`base-tooltip__arrow--${finalPosition}`"></div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  watch,
  type CSSProperties
} from 'vue'
import { tooltipManager } from '../services/TooltipManager'
import { calculateTooltipPosition, prefersReducedMotion, debounce } from '../utils/tooltipPositioning'
import type { TooltipProps, TooltipPosition, TooltipInstance } from '../types/tooltip'

interface Props extends TooltipProps {
  targetElement?: HTMLElement
  isVisible?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  content: '',
  position: 'top',
  delay: 500,
  disabled: false,
  maxWidth: '300px',
  trigger: 'hover',
  showDelay: 500,
  hideDelay: 200,
  isVisible: false
})

const emit = defineEmits<{
  show: []
  hide: []
  positionFlipped: [originalPosition: TooltipPosition, finalPosition: TooltipPosition]
}>()

// Refs
const tooltipElement = ref<HTMLElement>()
const finalPosition = ref<TooltipPosition>(props.position)
const calculatedPosition = ref({ x: 0, y: 0 })
const ariaId = ref(`tooltip-${Math.random().toString(36).substr(2, 9)}`)

// Computed
const tooltipStyle = computed((): CSSProperties => ({
  position: 'absolute',
  left: `${calculatedPosition.value.x}px`,
  top: `${calculatedPosition.value.y}px`,
  maxWidth: typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth,
  zIndex: 9999,
  pointerEvents: 'auto'
}))

const isVisible = computed(() => props.isVisible && !props.disabled)

// Instance management
let tooltipInstance: TooltipInstance | null = null
let showTimeoutId: number | null = null
let hideTimeoutId: number | null = null
let resizeHandler: (() => void) | null = null

// Methods
const calculatePosition = async (): Promise<void> => {
  if (!props.targetElement || !tooltipElement.value) return

  await nextTick()

  const targetRect = props.targetElement.getBoundingClientRect()
  const tooltipRect = {
    width: tooltipElement.value.offsetWidth,
    height: tooltipElement.value.offsetHeight
  }

  const result = calculateTooltipPosition({
    targetRect,
    tooltipRect,
    preferredPosition: props.position,
    offset: 8
  })

  calculatedPosition.value = result.position
  finalPosition.value = result.finalPosition

  if (result.flipped) {
    emit('positionFlipped', props.position, result.finalPosition)
  }
}

const show = (): void => {
  if (props.disabled) return

  // Clear any pending hide timeout
  if (hideTimeoutId) {
    clearTimeout(hideTimeoutId)
    hideTimeoutId = null
  }

  if (tooltipInstance) {
    tooltipManager.showTooltip(tooltipInstance)
    emit('show')
  }
}

const hide = (): void => {
  // Clear any pending show timeout
  if (showTimeoutId) {
    clearTimeout(showTimeoutId)
    showTimeoutId = null
  }

  if (tooltipInstance) {
    tooltipManager.hideTooltip(tooltipInstance)
    emit('hide')
  }
}

const toggle = (): void => {
  if (isVisible.value) {
    hide()
  } else {
    show()
  }
}

const destroy = (): void => {
  if (showTimeoutId) {
    clearTimeout(showTimeoutId)
    showTimeoutId = null
  }
  if (hideTimeoutId) {
    clearTimeout(hideTimeoutId)
    hideTimeoutId = null
  }
  if (tooltipInstance) {
    tooltipManager.unregister(tooltipInstance)
    tooltipInstance = null
  }
  cleanupResizeHandler()
}

const onTooltipMouseEnter = (): void => {
  // Keep tooltip visible when hovering over it
  if (hideTimeoutId) {
    clearTimeout(hideTimeoutId)
    hideTimeoutId = null
  }
}

const onTooltipMouseLeave = (): void => {
  // Hide tooltip when mouse leaves tooltip area
  hideTimeoutId = window.setTimeout(() => {
    hide()
  }, props.hideDelay)
}

const setupResizeHandler = (): void => {
  if (resizeHandler) return

  resizeHandler = debounce(() => {
    if (isVisible.value) {
      calculatePosition()
    }
  }, 16) // ~60fps

  window.addEventListener('resize', resizeHandler)
  window.addEventListener('scroll', resizeHandler, { passive: true })
}

const cleanupResizeHandler = (): void => {
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
    window.removeEventListener('scroll', resizeHandler)
    resizeHandler = null
  }
}

// Watchers
watch(isVisible, async (newValue) => {
  if (newValue) {
    await nextTick()
    await calculatePosition()
    setupResizeHandler()
  } else {
    cleanupResizeHandler()
  }
})

// Lifecycle
onMounted(() => {
  if (props.targetElement) {
    tooltipInstance = {
      id: ariaId.value,
      element: props.targetElement,
      show,
      hide,
      destroy,
      isVisible: isVisible.value
    }

    tooltipManager.register(tooltipInstance)
  }
})

onUnmounted(() => {
  destroy()
})

// Expose methods for external use
defineExpose({
  show,
  hide,
  toggle,
  calculatePosition,
  destroy
})
</script>

<style scoped>
.base-tooltip {
  background: var(--tooltip-bg, #333);
  color: var(--tooltip-color, #fff);
  padding: 8px 12px;
  border-radius: var(--tooltip-border-radius, 4px);
  font-size: 14px;
  line-height: 1.4;
  box-shadow: var(--tooltip-shadow, 0 4px 6px rgba(0, 0, 0, 0.1));
  word-wrap: break-word;
  hyphens: auto;
  transform: translateZ(0);
  opacity: 0;
  transition: opacity 0.2s ease-out;
  animation: tooltip-fade-in 0.2s ease-out forwards;
}

.base-tooltip--no-animation {
  animation: none !important;
  transition: none !important;
  opacity: 1;
}

.base-tooltip__content {
  position: relative;
  z-index: 1;
}

.base-tooltip__arrow {
  position: absolute;
  width: 0;
  height: 0;
  border: 6px solid transparent;
}

.base-tooltip__arrow--top {
  bottom: -12px;
  left: 50%;
  transform: translateX(-50%);
  border-top-color: var(--tooltip-bg, #333);
  border-bottom: none;
}

.base-tooltip__arrow--bottom {
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  border-bottom-color: var(--tooltip-bg, #333);
  border-top: none;
}

.base-tooltip__arrow--left {
  right: -12px;
  top: 50%;
  transform: translateY(-50%);
  border-left-color: var(--tooltip-bg, #333);
  border-right: none;
}

.base-tooltip__arrow--right {
  left: -12px;
  top: 50%;
  transform: translateY(-50%);
  border-right-color: var(--tooltip-bg, #333);
  border-left: none;
}

@keyframes tooltip-fade-in {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .base-tooltip {
    animation: none !important;
    transition: none !important;
  }
}

/* High contrast mode support */
@media (prefers-contrast: high) {
  .base-tooltip {
    border: 1px solid currentColor;
  }
}
</style>