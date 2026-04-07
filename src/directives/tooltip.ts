import { createApp, h, nextTick, type Directive, type App } from 'vue'
import BaseTooltip from '../components/BaseTooltip.vue'
import { tooltipManager } from '../services/TooltipManager'
import type {
  TooltipDirectiveOptions,
  TooltipInstance,
  TooltipPosition,
  TooltipTrigger
} from '../types/tooltip'

// WeakMap to store tooltip instances for each element
const elementTooltipMap = new WeakMap<HTMLElement, {
  app: App
  tooltipInstance: TooltipInstance
  cleanup: () => void
}>()

/**
 * Parse directive value to extract options
 */
function parseDirectiveValue(
  value: string | TooltipDirectiveOptions
): TooltipDirectiveOptions {
  if (typeof value === 'string') {
    return { content: value }
  }

  if (typeof value === 'object' && value !== null) {
    return value
  }

  throw new Error('v-tooltip value must be a string or options object')
}

/**
 * Create and mount tooltip component for an element
 */
async function createTooltipForElement(
  element: HTMLElement,
  options: TooltipDirectiveOptions
): Promise<void> {
  const {
    content,
    position = 'top',
    delay = 500,
    disabled = false,
    maxWidth = '300px',
    trigger = 'hover'
  } = options

  if (!content || disabled) return

  // Create a new Vue app instance for the tooltip
  const tooltipApp = createApp({
    render() {
      return h(BaseTooltip, {
        content,
        position,
        delay,
        disabled,
        maxWidth,
        trigger,
        targetElement: element,
        isVisible: tooltipInstance.isVisible,
        onShow: () => {
          tooltipInstance.isVisible = true
        },
        onHide: () => {
          tooltipInstance.isVisible = false
        }
      })
    }
  })

  // Create container for the tooltip
  const tooltipContainer = document.createElement('div')
  document.body.appendChild(tooltipContainer)

  // Mount the tooltip
  const vm = tooltipApp.mount(tooltipContainer)

  // Create tooltip instance
  const id = `tooltip-${Math.random().toString(36).substr(2, 9)}`

  let showTimeoutId: number | null = null
  let hideTimeoutId: number | null = null

  const tooltipInstance: TooltipInstance = {
    id,
    element,
    isVisible: false,
    show() {
      if (disabled) return

      // Clear any pending hide timeout
      if (hideTimeoutId) {
        clearTimeout(hideTimeoutId)
        hideTimeoutId = null
      }

      const showDelay = trigger === 'focus' ? 0 : delay

      if (showDelay > 0) {
        showTimeoutId = window.setTimeout(() => {
          this.isVisible = true
          tooltipManager.showTooltip(this)
          showTimeoutId = null
        }, showDelay)
      } else {
        this.isVisible = true
        tooltipManager.showTooltip(this)
      }
    },
    hide() {
      // Clear any pending show timeout
      if (showTimeoutId) {
        clearTimeout(showTimeoutId)
        showTimeoutId = null
      }

      const hideDelay = trigger === 'focus' ? 0 : 200

      if (hideDelay > 0) {
        hideTimeoutId = window.setTimeout(() => {
          this.isVisible = false
          tooltipManager.hideTooltip(this)
          hideTimeoutId = null
        }, hideDelay)
      } else {
        this.isVisible = false
        tooltipManager.hideTooltip(this)
      }
    },
    destroy() {
      if (showTimeoutId) {
        clearTimeout(showTimeoutId)
        showTimeoutId = null
      }
      if (hideTimeoutId) {
        clearTimeout(hideTimeoutId)
        hideTimeoutId = null
      }

      // Cleanup component
      tooltipApp.unmount()
      if (tooltipContainer.parentNode) {
        tooltipContainer.parentNode.removeChild(tooltipContainer)
      }

      // Unregister from manager
      tooltipManager.unregister(this)
    }
  }

  // Setup event listeners based on trigger type
  const eventListeners = createEventListeners(tooltipInstance, trigger)

  if (trigger === 'hover' || trigger === 'focus') {
    element.addEventListener('mouseenter', eventListeners.mouseenter)
    element.addEventListener('mouseleave', eventListeners.mouseleave)
    element.addEventListener('focus', eventListeners.focus)
    element.addEventListener('blur', eventListeners.blur)
  }

  if (trigger === 'click') {
    element.addEventListener('click', eventListeners.click)
  }

  // Add keyboard support for accessibility
  element.addEventListener('keydown', eventListeners.keydown)

  // Set ARIA attributes for accessibility
  element.setAttribute('aria-describedby', id)
  element.setAttribute('tabindex', element.tabIndex >= 0 ? element.tabIndex.toString() : '0')

  // Store data attributes
  element.dataset.tooltipId = id
  element.dataset.tooltipContent = content
  element.dataset.tooltipPosition = position

  // Register with tooltip manager
  tooltipManager.register(tooltipInstance)

  // Store instance for cleanup
  elementTooltipMap.set(element, {
    app: tooltipApp,
    tooltipInstance,
    cleanup: () => {
      // Remove event listeners
      element.removeEventListener('mouseenter', eventListeners.mouseenter)
      element.removeEventListener('mouseleave', eventListeners.mouseleave)
      element.removeEventListener('focus', eventListeners.focus)
      element.removeEventListener('blur', eventListeners.blur)
      element.removeEventListener('click', eventListeners.click)
      element.removeEventListener('keydown', eventListeners.keydown)

      // Remove ARIA attributes
      element.removeAttribute('aria-describedby')

      // Remove data attributes
      delete element.dataset.tooltipId
      delete element.dataset.tooltipContent
      delete element.dataset.tooltipPosition

      // Destroy tooltip instance
      tooltipInstance.destroy()
    }
  })

  await nextTick()
}

/**
 * Create event listeners for tooltip triggers
 */
function createEventListeners(
  tooltipInstance: TooltipInstance,
  trigger: TooltipTrigger
) {
  return {
    mouseenter: () => {
      if (trigger === 'hover' || trigger === 'focus') {
        tooltipInstance.show()
      }
    },
    mouseleave: () => {
      if (trigger === 'hover' || trigger === 'focus') {
        tooltipInstance.hide()
      }
    },
    focus: () => {
      if (trigger === 'focus' || trigger === 'hover') {
        tooltipInstance.show()
      }
    },
    blur: () => {
      if (trigger === 'focus' || trigger === 'hover') {
        tooltipInstance.hide()
      }
    },
    click: (event: MouseEvent) => {
      if (trigger === 'click') {
        event.preventDefault()
        if (tooltipInstance.isVisible) {
          tooltipInstance.hide()
        } else {
          tooltipInstance.show()
        }
      }
    },
    keydown: (event: KeyboardEvent) => {
      switch (event.key) {
        case 'Escape':
          if (tooltipInstance.isVisible) {
            tooltipInstance.hide()
            event.preventDefault()
          }
          break
        case 'Enter':
        case ' ':
          if (trigger === 'click') {
            if (tooltipInstance.isVisible) {
              tooltipInstance.hide()
            } else {
              tooltipInstance.show()
            }
            event.preventDefault()
          }
          break
      }
    }
  }
}

/**
 * Cleanup tooltip for an element
 */
function cleanupTooltip(element: HTMLElement): void {
  const tooltipData = elementTooltipMap.get(element)
  if (tooltipData) {
    tooltipData.cleanup()
    elementTooltipMap.delete(element)
  }
}

/**
 * Update existing tooltip options
 */
async function updateTooltip(
  element: HTMLElement,
  options: TooltipDirectiveOptions
): Promise<void> {
  cleanupTooltip(element)
  await createTooltipForElement(element, options)
}

/**
 * Vue 3 Tooltip Directive
 */
export const vTooltip: Directive<HTMLElement, string | TooltipDirectiveOptions> = {
  async mounted(element, binding) {
    if (!binding.value) return

    try {
      const options = parseDirectiveValue(binding.value)
      await createTooltipForElement(element, options)
    } catch (error) {
      console.error('v-tooltip: Error creating tooltip:', error)
    }
  },

  async updated(element, binding) {
    if (!binding.value) {
      cleanupTooltip(element)
      return
    }

    // Only update if value actually changed
    if (binding.value !== binding.oldValue) {
      try {
        const options = parseDirectiveValue(binding.value)
        await updateTooltip(element, options)
      } catch (error) {
        console.error('v-tooltip: Error updating tooltip:', error)
      }
    }
  },

  unmounted(element) {
    cleanupTooltip(element)
  }
}

/**
 * Plugin installation function
 */
export function install(app: App): void {
  app.directive('tooltip', vTooltip)
}

// Default export for plugin installation
export default {
  install
}