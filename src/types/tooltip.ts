export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'

export type TooltipTrigger = 'hover' | 'focus' | 'click' | 'manual'

export type TooltipInteractionType = 'hover' | 'keyboard' | 'touch' | 'programmatic'

export interface TooltipProps {
  content: string
  position?: TooltipPosition
  delay?: number
  disabled?: boolean
  maxWidth?: string | number
  trigger?: TooltipTrigger
  showDelay?: number
  hideDelay?: number
}

export interface TooltipDirectiveOptions {
  content: string
  position?: TooltipPosition
  delay?: number
  disabled?: boolean
  maxWidth?: string | number
  trigger?: TooltipTrigger
}

export interface TooltipPosition2D {
  x: number
  y: number
}

export interface TooltipBoundingBox {
  width: number
  height: number
  top: number
  right: number
  bottom: number
  left: number
}

export interface PositionCalculationOptions {
  targetRect: DOMRect
  tooltipRect: { width: number; height: number }
  preferredPosition: TooltipPosition
  offset?: number
  viewport?: { width: number; height: number }
}

export interface PositionCalculationResult {
  position: TooltipPosition2D
  finalPosition: TooltipPosition
  flipped: boolean
}

export interface TooltipInstance {
  id: string
  element: HTMLElement
  show: () => void
  hide: () => void
  destroy: () => void
  isVisible: boolean
}

export interface UseTooltipOptions {
  content: string
  position?: TooltipPosition
  delay?: number
  disabled?: boolean
  trigger?: TooltipTrigger
}

export interface UseTooltipReturn {
  isVisible: Readonly<Ref<boolean>>
  show: () => void
  hide: () => void
  toggle: () => void
  destroy: () => void
}

export interface TooltipEvent {
  tooltip_displayed: {
    position: string
    content_length: number
    interaction_type: TooltipInteractionType
  }
  tooltip_hidden: {
    display_duration: number
    dismissal_method: string
  }
  tooltip_position_flipped: {
    original_position: TooltipPosition
    final_position: TooltipPosition
  }
}

export interface TooltipManagerInterface {
  currentTooltip: TooltipInstance | null
  showTooltip: (tooltip: TooltipInstance) => void
  hideTooltip: (tooltip?: TooltipInstance) => void
  hideAll: () => void
  register: (tooltip: TooltipInstance) => void
  unregister: (tooltip: TooltipInstance) => void
  destroy: () => void
}

// Import Ref type from Vue
import type { Ref } from 'vue'