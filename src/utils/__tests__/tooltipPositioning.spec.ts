import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  calculateTooltipPosition,
  debounce,
  getHighestZIndex,
  prefersReducedMotion
} from '../tooltipPositioning'
import type { PositionCalculationOptions } from '../../types/tooltip'

// Mock window properties
Object.defineProperty(window, 'innerWidth', {
  writable: true,
  configurable: true,
  value: 1024
})

Object.defineProperty(window, 'innerHeight', {
  writable: true,
  configurable: true,
  value: 768
})

Object.defineProperty(window, 'scrollX', {
  writable: true,
  configurable: true,
  value: 0
})

Object.defineProperty(window, 'scrollY', {
  writable: true,
  configurable: true,
  value: 0
})

describe('calculateTooltipPosition', () => {
  const mockTargetRect: DOMRect = {
    top: 100,
    left: 100,
    bottom: 120,
    right: 200,
    width: 100,
    height: 20,
    x: 100,
    y: 100,
    toJSON: () => ({})
  }

  const mockTooltipRect = {
    width: 150,
    height: 40
  }

  beforeEach(() => {
    window.innerWidth = 1024
    window.innerHeight = 768
    window.scrollX = 0
    window.scrollY = 0
  })

  it('calculates top position correctly', () => {
    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'top'
    }

    const result = calculateTooltipPosition(options)

    expect(result.finalPosition).toBe('top')
    expect(result.position.x).toBe(75) // (100 + (100 - 150) / 2)
    expect(result.position.y).toBe(52) // (100 - 40 - 8)
    expect(result.flipped).toBe(false)
  })

  it('calculates bottom position correctly', () => {
    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'bottom'
    }

    const result = calculateTooltipPosition(options)

    expect(result.finalPosition).toBe('bottom')
    expect(result.position.x).toBe(75) // (100 + (100 - 150) / 2)
    expect(result.position.y).toBe(128) // (120 + 8)
    expect(result.flipped).toBe(false)
  })

  it('calculates left position correctly', () => {
    // Use a target rect that's far enough from the left edge to avoid flipping
    const leftTestRect: DOMRect = {
      ...mockTargetRect,
      left: 250,
      right: 350,
      x: 250
    }

    const options: PositionCalculationOptions = {
      targetRect: leftTestRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'left'
    }

    const result = calculateTooltipPosition(options)

    expect(result.finalPosition).toBe('left')
    expect(result.position.x).toBe(92) // (250 - 150 - 8)
    expect(result.position.y).toBe(90) // (100 + (20 - 40) / 2)
  })

  it('calculates right position correctly', () => {
    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'right'
    }

    const result = calculateTooltipPosition(options)

    expect(result.finalPosition).toBe('right')
    expect(result.position.x).toBe(208) // (200 + 8)
    expect(result.position.y).toBe(90) // (100 + (20 - 40) / 2)
  })

  it('flips position when tooltip would be clipped', () => {
    // Tooltip near top edge should flip from top to bottom
    const nearTopRect: DOMRect = {
      ...mockTargetRect,
      top: 30,
      bottom: 50,
      y: 30
    }

    const options: PositionCalculationOptions = {
      targetRect: nearTopRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'top'
    }

    const result = calculateTooltipPosition(options)

    expect(result.finalPosition).toBe('bottom')
    expect(result.flipped).toBe(true)
  })

  it('respects custom offset', () => {
    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'top',
      offset: 16
    }

    const result = calculateTooltipPosition(options)

    expect(result.position.y).toBe(44) // (100 - 40 - 16)
  })

  it('adjusts position to stay within viewport bounds', () => {
    // Tooltip extending beyond right edge
    const rightEdgeRect: DOMRect = {
      ...mockTargetRect,
      left: 950,
      right: 1000,
      x: 950
    }

    const options: PositionCalculationOptions = {
      targetRect: rightEdgeRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'top'
    }

    const result = calculateTooltipPosition(options)

    // Should be adjusted to fit within viewport
    expect(result.position.x).toBeLessThanOrEqual(1024 - 150)
  })

  it('handles scroll offset correctly', () => {
    window.scrollX = 50
    window.scrollY = 100

    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'top'
    }

    const result = calculateTooltipPosition(options)

    expect(result.position.x).toBe(125) // 75 + 50 (scrollX)
    expect(result.position.y).toBe(152) // 52 + 100 (scrollY)
  })

  it('uses custom viewport dimensions', () => {
    const customViewport = { width: 800, height: 600 }
    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'right',
      viewport: customViewport
    }

    const result = calculateTooltipPosition(options)

    // Position should be calculated based on custom viewport
    expect(result.position.x).toBeLessThanOrEqual(800 - 150)
  })

  it('throws error for invalid position', () => {
    const options: PositionCalculationOptions = {
      targetRect: mockTargetRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'invalid' as any
    }

    expect(() => calculateTooltipPosition(options)).toThrow('Invalid tooltip position: invalid')
  })
})

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('delays function execution', () => {
    const fn = vi.fn()
    const debouncedFn = debounce(fn, 100)

    debouncedFn()
    expect(fn).not.toHaveBeenCalled()

    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('cancels previous call when called again', () => {
    const fn = vi.fn()
    const debouncedFn = debounce(fn, 100)

    debouncedFn()
    debouncedFn()
    debouncedFn()

    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('passes arguments correctly', () => {
    const fn = vi.fn()
    const debouncedFn = debounce(fn, 100)

    debouncedFn('arg1', 'arg2')
    vi.advanceTimersByTime(100)

    expect(fn).toHaveBeenCalledWith('arg1', 'arg2')
  })

  it('handles multiple arguments', () => {
    const fn = vi.fn((a: number, b: string, c: boolean) => `${a}-${b}-${c}`)
    const debouncedFn = debounce(fn, 100)

    debouncedFn(1, 'test', true)
    vi.advanceTimersByTime(100)

    expect(fn).toHaveBeenCalledWith(1, 'test', true)
  })
})

describe('getHighestZIndex', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('returns default z-index when no elements have z-index', () => {
    const result = getHighestZIndex()
    expect(result).toBe(1) // 0 + 1
  })

  it('finds highest z-index among elements', () => {
    // Create elements with different z-index values
    const element1 = document.createElement('div')
    element1.style.zIndex = '100'
    document.body.appendChild(element1)

    const element2 = document.createElement('div')
    element2.style.zIndex = '200'
    document.body.appendChild(element2)

    const element3 = document.createElement('div')
    element3.style.zIndex = '50'
    document.body.appendChild(element3)

    const result = getHighestZIndex()
    expect(result).toBe(201) // 200 + 1
  })

  it('ignores elements with non-numeric z-index', () => {
    const element1 = document.createElement('div')
    element1.style.zIndex = 'auto'
    document.body.appendChild(element1)

    const element2 = document.createElement('div')
    element2.style.zIndex = '150'
    document.body.appendChild(element2)

    const result = getHighestZIndex()
    expect(result).toBe(151) // 150 + 1
  })
})

describe('prefersReducedMotion', () => {
  it('returns true when reduced motion is preferred', () => {
    // Mock matchMedia to return matches: true
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    })

    const result = prefersReducedMotion()
    expect(result).toBe(true)
  })

  it('returns false when reduced motion is not preferred', () => {
    // Mock matchMedia to return matches: false
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    })

    const result = prefersReducedMotion()
    expect(result).toBe(false)
  })
})

describe('positioning edge cases', () => {
  const mockTooltipRect = { width: 150, height: 40 }

  it('handles zero-sized target element', () => {
    const zeroSizeRect: DOMRect = {
      top: 100,
      left: 100,
      bottom: 100,
      right: 100,
      width: 0,
      height: 0,
      x: 100,
      y: 100,
      toJSON: () => ({})
    }

    const options: PositionCalculationOptions = {
      targetRect: zeroSizeRect,
      tooltipRect: mockTooltipRect,
      preferredPosition: 'top'
    }

    const result = calculateTooltipPosition(options)
    expect(result.position).toBeDefined()
    expect(typeof result.position.x).toBe('number')
    expect(typeof result.position.y).toBe('number')
  })

  it('handles very large tooltip', () => {
    const largeTooltipRect = { width: 2000, height: 1000 }

    const options: PositionCalculationOptions = {
      targetRect: {
        top: 100,
        left: 100,
        bottom: 120,
        right: 200,
        width: 100,
        height: 20,
        x: 100,
        y: 100,
        toJSON: () => ({})
      },
      tooltipRect: largeTooltipRect,
      preferredPosition: 'top'
    }

    const result = calculateTooltipPosition(options)

    // Should still return valid coordinates
    expect(result.position.x).toBeGreaterThanOrEqual(0)
    expect(result.position.y).toBeGreaterThanOrEqual(0)
  })
})