import type {
  TooltipPosition,
  TooltipPosition2D,
  PositionCalculationOptions,
  PositionCalculationResult
} from '../types/tooltip'

const DEFAULT_OFFSET = 8

/**
 * Calculates the optimal position for a tooltip relative to its target element
 * with automatic viewport boundary detection and position flipping
 */
export function calculateTooltipPosition(
  options: PositionCalculationOptions
): PositionCalculationResult {
  const {
    targetRect,
    tooltipRect,
    preferredPosition,
    offset = DEFAULT_OFFSET,
    viewport = {
      width: window.innerWidth,
      height: window.innerHeight
    }
  } = options

  let finalPosition = preferredPosition
  let flipped = false

  // Calculate initial position based on preferred direction
  let position = getPositionForDirection(
    targetRect,
    tooltipRect,
    preferredPosition,
    offset
  )

  // Check if tooltip would be clipped and flip if necessary
  const clippingInfo = getClippingInfo(position, tooltipRect, viewport)

  if (clippingInfo.isClipped) {
    const flippedPosition = getFlippedPosition(preferredPosition)
    const flippedCoordinates = getPositionForDirection(
      targetRect,
      tooltipRect,
      flippedPosition,
      offset
    )

    const flippedClippingInfo = getClippingInfo(
      flippedCoordinates,
      tooltipRect,
      viewport
    )

    // Use flipped position if it has less clipping
    if (flippedClippingInfo.clippedArea < clippingInfo.clippedArea) {
      position = flippedCoordinates
      finalPosition = flippedPosition
      flipped = true
    }
  }

  // Final boundary adjustment to ensure tooltip stays within viewport
  position = adjustPositionToBounds(position, tooltipRect, viewport)

  return {
    position,
    finalPosition,
    flipped
  }
}

/**
 * Calculates position coordinates for a specific direction
 */
function getPositionForDirection(
  targetRect: DOMRect,
  tooltipRect: { width: number; height: number },
  direction: TooltipPosition,
  offset: number
): TooltipPosition2D {
  const scrollX = window.scrollX
  const scrollY = window.scrollY

  switch (direction) {
    case 'top':
      return {
        x: targetRect.left + scrollX + (targetRect.width - tooltipRect.width) / 2,
        y: targetRect.top + scrollY - tooltipRect.height - offset
      }

    case 'bottom':
      return {
        x: targetRect.left + scrollX + (targetRect.width - tooltipRect.width) / 2,
        y: targetRect.bottom + scrollY + offset
      }

    case 'left':
      return {
        x: targetRect.left + scrollX - tooltipRect.width - offset,
        y: targetRect.top + scrollY + (targetRect.height - tooltipRect.height) / 2
      }

    case 'right':
      return {
        x: targetRect.right + scrollX + offset,
        y: targetRect.top + scrollY + (targetRect.height - tooltipRect.height) / 2
      }

    default:
      throw new Error(`Invalid tooltip position: ${direction}`)
  }
}

/**
 * Returns the opposite position for flipping
 */
function getFlippedPosition(position: TooltipPosition): TooltipPosition {
  const flipMap: Record<TooltipPosition, TooltipPosition> = {
    top: 'bottom',
    bottom: 'top',
    left: 'right',
    right: 'left'
  }
  return flipMap[position]
}

/**
 * Checks if tooltip would be clipped by viewport boundaries
 */
function getClippingInfo(
  position: TooltipPosition2D,
  tooltipRect: { width: number; height: number },
  viewport: { width: number; height: number }
) {
  const right = position.x + tooltipRect.width
  const bottom = position.y + tooltipRect.height

  const clippedLeft = Math.max(0, -position.x)
  const clippedRight = Math.max(0, right - viewport.width)
  const clippedTop = Math.max(0, -position.y)
  const clippedBottom = Math.max(0, bottom - viewport.height)

  const clippedArea =
    (clippedLeft + clippedRight) * tooltipRect.height +
    (clippedTop + clippedBottom) * tooltipRect.width

  return {
    isClipped: clippedArea > 0,
    clippedArea,
    clippedLeft,
    clippedRight,
    clippedTop,
    clippedBottom
  }
}

/**
 * Adjusts position to ensure tooltip stays within viewport bounds
 */
function adjustPositionToBounds(
  position: TooltipPosition2D,
  tooltipRect: { width: number; height: number },
  viewport: { width: number; height: number }
): TooltipPosition2D {
  return {
    x: Math.max(0, Math.min(position.x, viewport.width - tooltipRect.width)),
    y: Math.max(0, Math.min(position.y, viewport.height - tooltipRect.height))
  }
}

/**
 * Debounces a function to prevent excessive calls during scroll/resize events
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: number | null = null

  return (...args: Parameters<T>) => {
    if (timeout !== null) {
      clearTimeout(timeout)
    }

    timeout = window.setTimeout(() => {
      func(...args)
      timeout = null
    }, wait)
  }
}

/**
 * Gets the highest z-index in the current stacking context
 */
export function getHighestZIndex(): number {
  const elements = document.querySelectorAll('*')
  let highest = 0

  Array.from(elements).forEach((element) => {
    const style = window.getComputedStyle(element)
    const zIndex = parseInt(style.zIndex, 10)

    if (!isNaN(zIndex) && zIndex > highest) {
      highest = zIndex
    }
  })

  return highest + 1
}

/**
 * Detects if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}