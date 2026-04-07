import type {
  TooltipInstance,
  TooltipManagerInterface,
  TooltipEvent,
  TooltipInteractionType
} from '../types/tooltip'

/**
 * Global tooltip manager singleton that ensures only one tooltip displays at a time
 * and handles global event listeners for proper cleanup and accessibility
 */
class TooltipManager implements TooltipManagerInterface {
  private static instance: TooltipManager | null = null

  public currentTooltip: TooltipInstance | null = null
  private registeredTooltips = new Set<TooltipInstance>()
  private keydownHandler: ((event: KeyboardEvent) => void) | null = null
  private clickOutsideHandler: ((event: MouseEvent) => void) | null = null
  private startTime: number | null = null

  private constructor() {
    this.setupGlobalEventListeners()
  }

  /**
   * Get the singleton instance
   */
  public static getInstance(): TooltipManager {
    if (!TooltipManager.instance) {
      TooltipManager.instance = new TooltipManager()
    }
    return TooltipManager.instance
  }

  /**
   * Show a tooltip, hiding any currently visible tooltip
   */
  public showTooltip(tooltip: TooltipInstance): void {
    // Hide current tooltip if different from the one being shown
    if (this.currentTooltip && this.currentTooltip !== tooltip) {
      this.hideTooltip(this.currentTooltip)
    }

    this.currentTooltip = tooltip
    this.startTime = Date.now()

    // Track tooltip display event
    this.trackEvent('tooltip_displayed', {
      position: tooltip.element.dataset.tooltipPosition || 'unknown',
      content_length: tooltip.element.dataset.tooltipContent?.length || 0,
      interaction_type: this.getInteractionType()
    })
  }

  /**
   * Hide a specific tooltip or the current tooltip
   */
  public hideTooltip(tooltip?: TooltipInstance): void {
    const targetTooltip = tooltip || this.currentTooltip

    if (targetTooltip && this.currentTooltip === targetTooltip) {
      const displayDuration = this.startTime ? Date.now() - this.startTime : 0

      // Track tooltip hide event
      this.trackEvent('tooltip_hidden', {
        display_duration: displayDuration,
        dismissal_method: this.getDismissalMethod()
      })

      this.currentTooltip = null
      this.startTime = null
    }
  }

  /**
   * Hide all tooltips
   */
  public hideAll(): void {
    this.hideTooltip()
  }

  /**
   * Register a tooltip instance with the manager
   */
  public register(tooltip: TooltipInstance): void {
    this.registeredTooltips.add(tooltip)
  }

  /**
   * Unregister a tooltip instance from the manager
   */
  public unregister(tooltip: TooltipInstance): void {
    this.registeredTooltips.delete(tooltip)

    // Hide tooltip if it's currently visible
    if (this.currentTooltip === tooltip) {
      this.hideTooltip(tooltip)
    }
  }

  /**
   * Destroy the manager and cleanup all event listeners
   */
  public destroy(): void {
    this.hideAll()
    this.cleanupGlobalEventListeners()
    this.registeredTooltips.clear()
    TooltipManager.instance = null
  }

  /**
   * Setup global event listeners for keyboard navigation and click outside
   */
  private setupGlobalEventListeners(): void {
    this.keydownHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.currentTooltip) {
        this.hideAll()
      }
    }

    this.clickOutsideHandler = (event: MouseEvent) => {
      if (!this.currentTooltip) return

      const target = event.target as Element
      const tooltipElement = document.querySelector('[data-tooltip-visible="true"]')
      const triggerElement = this.currentTooltip.element

      // Hide tooltip if click is outside both trigger and tooltip elements
      if (
        tooltipElement &&
        !tooltipElement.contains(target) &&
        !triggerElement.contains(target)
      ) {
        this.hideAll()
      }
    }

    document.addEventListener('keydown', this.keydownHandler)
    document.addEventListener('click', this.clickOutsideHandler)
  }

  /**
   * Cleanup global event listeners
   */
  private cleanupGlobalEventListeners(): void {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler)
      this.keydownHandler = null
    }

    if (this.clickOutsideHandler) {
      document.removeEventListener('click', this.clickOutsideHandler)
      this.clickOutsideHandler = null
    }
  }

  /**
   * Determine the interaction type based on recent events
   */
  private getInteractionType(): TooltipInteractionType {
    // This is a simplified implementation
    // In a real application, you might want to track recent events
    const hasRecentTouch = 'ontouchstart' in window
    const hasRecentKeyboard = document.activeElement === this.currentTooltip?.element

    if (hasRecentKeyboard) return 'keyboard'
    if (hasRecentTouch) return 'touch'
    return 'hover'
  }

  /**
   * Determine how the tooltip was dismissed
   */
  private getDismissalMethod(): string {
    // This is a simplified implementation
    // In a real application, you would track the actual dismissal event
    return 'unknown'
  }

  /**
   * Track tooltip events for analytics
   */
  private trackEvent<K extends keyof TooltipEvent>(
    eventName: K,
    properties: TooltipEvent[K]
  ): void {
    // In a real application, you would send this to your analytics service
    if (process.env.NODE_ENV === 'development') {
      console.log(`Tooltip Event: ${eventName}`, properties)
    }

    // Dispatch custom event for external tracking
    const customEvent = new CustomEvent(`tooltip:${eventName}`, {
      detail: properties
    })
    document.dispatchEvent(customEvent)
  }

  /**
   * Get all registered tooltip instances
   */
  public getRegisteredTooltips(): Set<TooltipInstance> {
    return new Set(this.registeredTooltips)
  }

  /**
   * Check if a tooltip is currently visible
   */
  public isTooltipVisible(tooltip: TooltipInstance): boolean {
    return this.currentTooltip === tooltip
  }
}

// Export singleton instance
export const tooltipManager = TooltipManager.getInstance()