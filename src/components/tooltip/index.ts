// Main component
export { default as BaseTooltip } from '../BaseTooltip.vue'

// Composables
export { useTooltip, createTooltip } from '../../composables/useTooltip'
export type { UseTooltipOptions, UseTooltipReturn } from '../../composables/useTooltip'

// Directives
export { vTooltip, install as tooltipDirectivePlugin } from '../../directives/tooltip'

// Services
export { tooltipManager } from '../../services/TooltipManager'

// Utilities
export {
  calculateTooltipPosition,
  debounce,
  getHighestZIndex,
  prefersReducedMotion
} from '../../utils/tooltipPositioning'

// Types
export type {
  TooltipPosition,
  TooltipTrigger,
  TooltipInteractionType,
  TooltipProps,
  TooltipDirectiveOptions,
  TooltipPosition2D,
  TooltipBoundingBox,
  PositionCalculationOptions,
  PositionCalculationResult,
  TooltipInstance,
  TooltipEvent,
  TooltipManagerInterface
} from '../../types/tooltip'

// Vue plugin for easy installation
import type { App } from 'vue'
import { install as tooltipDirective } from '../../directives/tooltip'

export function install(app: App): void {
  tooltipDirective(app)
}

// Default export for plugin installation
export default {
  install
}