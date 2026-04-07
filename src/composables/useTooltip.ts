import {
  ref,
  readonly,
  onMounted,
  onUnmounted,
  nextTick,
  getCurrentInstance,
  type ComponentInternalInstance,
  type Ref
} from 'vue'
import { tooltipManager } from '../services/TooltipManager'
import type {
  UseTooltipOptions,
  UseTooltipReturn,
  TooltipInstance,
  TooltipTrigger
} from '../types/tooltip'

/**
 * Composable for programmatic tooltip control with Vue 3 Composition API
 * Provides reactive state and methods for tooltip management
 */
export function useTooltip(
  targetElementRef: Ref<HTMLElement | undefined>,
  options: UseTooltipOptions
): UseTooltipReturn {
  const isVisible = ref(false)
  const instance = getCurrentInstance()

  let tooltipInstance: TooltipInstance | null = null
  let showTimeoutId: number | null = null
  let hideTimeoutId: number | null = null
  let hoverListeners: {
    mouseenter: () => void
    mouseleave: () => void
    focus: () => void
    blur: () => void
    click: () => void
  } | null = null

  const {
    content,
    position = 'top',
    delay = 500,
    disabled = false,
    trigger = 'hover'
  } = options

  /**
   * Show the tooltip with optional delay
   */
  const show = (): void => {
    if (disabled || !tooltipInstance) return

    // Clear any pending hide timeout
    if (hideTimeoutId) {
      clearTimeout(hideTimeoutId)
      hideTimeoutId = null
    }

    const showDelay = trigger === 'focus' ? 0 : delay

    if (showDelay > 0) {
      showTimeoutId = window.setTimeout(() => {
        showImmediate()
        showTimeoutId = null
      }, showDelay)
    } else {
      showImmediate()
    }
  }

  /**
   * Show the tooltip immediately without delay
   */
  const showImmediate = (): void => {
    if (disabled || !tooltipInstance) return

    isVisible.value = true
    tooltipManager.showTooltip(tooltipInstance)
  }

  /**
   * Hide the tooltip with optional delay
   */
  const hide = (): void => {
    if (!tooltipInstance) return

    // Clear any pending show timeout
    if (showTimeoutId) {
      clearTimeout(showTimeoutId)
      showTimeoutId = null
    }

    const hideDelay = trigger === 'focus' ? 0 : 200

    if (hideDelay > 0) {
      hideTimeoutId = window.setTimeout(() => {
        hideImmediate()
        hideTimeoutId = null
      }, hideDelay)
    } else {
      hideImmediate()
    }
  }

  /**
   * Hide the tooltip immediately without delay
   */
  const hideImmediate = (): void => {
    if (!tooltipInstance) return

    isVisible.value = false
    tooltipManager.hideTooltip(tooltipInstance)
  }

  /**
   * Toggle tooltip visibility
   */
  const toggle = (): void => {
    if (isVisible.value) {
      hide()
    } else {
      show()
    }
  }

  /**
   * Setup event listeners based on trigger type
   */
  const setupEventListeners = (element: HTMLElement): void => {
    if (disabled) return

    const listeners = createEventListeners()
    hoverListeners = listeners

    if (trigger === 'hover' || trigger === 'focus') {
      element.addEventListener('mouseenter', listeners.mouseenter)
      element.addEventListener('mouseleave', listeners.mouseleave)
      element.addEventListener('focus', listeners.focus)
      element.addEventListener('blur', listeners.blur)
    }

    if (trigger === 'click') {
      element.addEventListener('click', listeners.click)
    }

    // Add keyboard support for accessibility
    element.addEventListener('keydown', handleKeydown)

    // Set ARIA attributes for accessibility
    element.setAttribute('aria-describedby', tooltipInstance?.id || '')
    element.setAttribute('tabindex', element.tabIndex >= 0 ? element.tabIndex.toString() : '0')
  }

  /**
   * Create event listener functions
   */
  const createEventListeners = () => {
    return {
      mouseenter: () => {
        if (trigger === 'hover' || trigger === 'focus') {
          show()
        }
      },
      mouseleave: () => {
        if (trigger === 'hover' || trigger === 'focus') {
          hide()
        }
      },
      focus: () => {
        if (trigger === 'focus' || trigger === 'hover') {
          showImmediate()
        }
      },
      blur: () => {
        if (trigger === 'focus' || trigger === 'hover') {
          hide()
        }
      },
      click: () => {
        if (trigger === 'click') {
          toggle()
        }
      }
    }
  }

  /**
   * Handle keyboard events for accessibility
   */
  const handleKeydown = (event: KeyboardEvent): void => {
    switch (event.key) {
      case 'Escape':
        if (isVisible.value) {
          hide()
          event.preventDefault()
        }
        break
      case 'Enter':
      case ' ':
        if (trigger === 'click') {
          toggle()
          event.preventDefault()
        }
        break
    }
  }

  /**
   * Cleanup event listeners
   */
  const cleanupEventListeners = (element: HTMLElement): void => {
    if (hoverListeners) {
      element.removeEventListener('mouseenter', hoverListeners.mouseenter)
      element.removeEventListener('mouseleave', hoverListeners.mouseleave)
      element.removeEventListener('focus', hoverListeners.focus)
      element.removeEventListener('blur', hoverListeners.blur)
      element.removeEventListener('click', hoverListeners.click)
    }

    element.removeEventListener('keydown', handleKeydown)

    // Clean up ARIA attributes
    element.removeAttribute('aria-describedby')
  }

  /**
   * Initialize tooltip instance and setup
   */
  const initialize = async (): Promise<void> => {
    const targetElement = targetElementRef.value
    if (!targetElement) return

    await nextTick()

    // Create tooltip instance
    const id = `tooltip-${Math.random().toString(36).substr(2, 9)}`

    tooltipInstance = {
      id,
      element: targetElement,
      show: showImmediate,
      hide: hideImmediate,
      destroy,
      get isVisible() {
        return isVisible.value
      }
    }

    // Register with tooltip manager
    tooltipManager.register(tooltipInstance)

    // Setup event listeners
    setupEventListeners(targetElement)

    // Store tooltip data on element for debugging
    targetElement.dataset.tooltipId = id
    targetElement.dataset.tooltipContent = content
    targetElement.dataset.tooltipPosition = position
  }

  /**
   * Destroy tooltip and cleanup
   */
  const destroy = (): void => {
    // Clear timeouts
    if (showTimeoutId) {
      clearTimeout(showTimeoutId)
      showTimeoutId = null
    }
    if (hideTimeoutId) {
      clearTimeout(hideTimeoutId)
      hideTimeoutId = null
    }

    // Cleanup event listeners
    const targetElement = targetElementRef.value
    if (targetElement) {
      cleanupEventListeners(targetElement)

      // Remove data attributes
      delete targetElement.dataset.tooltipId
      delete targetElement.dataset.tooltipContent
      delete targetElement.dataset.tooltipPosition
    }

    // Unregister from tooltip manager
    if (tooltipInstance) {
      tooltipManager.unregister(tooltipInstance)
      tooltipInstance = null
    }

    isVisible.value = false
  }

  // Lifecycle management
  onMounted(() => {
    if (targetElementRef.value) {
      initialize()
    }
  })

  onUnmounted(() => {
    destroy()
  })

  // Return reactive interface
  return {
    isVisible: readonly(isVisible),
    show,
    hide,
    toggle,
    destroy
  }
}

/**
 * Simple utility for creating tooltip on elements with basic configuration
 */
export function createTooltip(
  element: HTMLElement,
  content: string,
  options: Partial<UseTooltipOptions> = {}
): UseTooltipReturn {
  const targetElementRef = ref(element)

  return useTooltip(targetElementRef, {
    content,
    ...options
  })
}

export type { UseTooltipOptions, UseTooltipReturn }