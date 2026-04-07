import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import BaseTooltip from '../BaseTooltip.vue'
import type { TooltipPosition } from '../../types/tooltip'
import { tooltipManager } from '../../services/TooltipManager'

// Mock the tooltip manager
vi.mock('../../services/TooltipManager', () => ({
  tooltipManager: {
    showTooltip: vi.fn(),
    hideTooltip: vi.fn(),
    register: vi.fn(),
    unregister: vi.fn(),
    currentTooltip: null
  }
}))

// Mock positioning utility
vi.mock('../../utils/tooltipPositioning', () => ({
  calculateTooltipPosition: vi.fn(() => ({
    position: { x: 100, y: 50 },
    finalPosition: 'top',
    flipped: false
  })),
  prefersReducedMotion: vi.fn(() => false),
  debounce: vi.fn((fn) => fn)
}))

describe('BaseTooltip', () => {
  let targetElement: HTMLElement

  beforeEach(() => {
    targetElement = document.createElement('div')
    targetElement.getBoundingClientRect = vi.fn(() => ({
      top: 100,
      left: 100,
      bottom: 120,
      right: 200,
      width: 100,
      height: 20,
      x: 100,
      y: 100,
      toJSON: () => ({})
    }))
    document.body.appendChild(targetElement)

    // Clear mocks
    vi.clearAllMocks()
    vi.mocked(tooltipManager.showTooltip).mockClear()
    vi.mocked(tooltipManager.hideTooltip).mockClear()
    vi.mocked(tooltipManager.register).mockClear()
    vi.mocked(tooltipManager.unregister).mockClear()
  })

  afterEach(() => {
    document.body.removeChild(targetElement)
  })

  it('renders tooltip when visible', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    expect(wrapper.find('.base-tooltip').exists()).toBe(true)
    expect(wrapper.find('.base-tooltip__content').text()).toBe('Test tooltip')
  })

  it('does not render tooltip when not visible', () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: false
      }
    })

    expect(wrapper.find('.base-tooltip').exists()).toBe(false)
  })

  it('applies correct position class', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        position: 'bottom' as TooltipPosition,
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    expect(wrapper.find('.base-tooltip--bottom').exists()).toBe(true)
    expect(wrapper.find('.base-tooltip__arrow--bottom').exists()).toBe(true)
  })

  it('applies no-animation class when reduced motion is preferred', async () => {
    const { prefersReducedMotion } = await import('../../utils/tooltipPositioning')
    vi.mocked(prefersReducedMotion).mockReturnValue(true)

    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    expect(wrapper.find('.base-tooltip--no-animation').exists()).toBe(true)
  })

  it('sets correct ARIA attributes', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    const tooltip = wrapper.find('.base-tooltip')
    expect(tooltip.attributes('role')).toBe('tooltip')
    expect(tooltip.attributes('aria-describedby')).toBeDefined()
  })

  it('applies custom max-width style', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        maxWidth: '250px',
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    const tooltip = wrapper.find('.base-tooltip')
    expect(tooltip.attributes('style')).toContain('max-width: 250px')
  })

  it('handles numeric max-width', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        maxWidth: 250,
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    const tooltip = wrapper.find('.base-tooltip')
    expect(tooltip.attributes('style')).toContain('max-width: 250px')
  })

  it('does not render when disabled', () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        disabled: true,
        targetElement,
        isVisible: true
      }
    })

    expect(wrapper.find('.base-tooltip').exists()).toBe(false)
  })

  it('emits show event when tooltip becomes visible', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: false
      }
    })

    await wrapper.setProps({ isVisible: true })
    await nextTick()

    // Access the component instance to call show method
    const componentInstance = wrapper.vm as any
    componentInstance.show()

    expect(wrapper.emitted('show')).toBeTruthy()
  })

  it('emits hide event when tooltip becomes hidden', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: true
      }
    })

    // Access the component instance to call hide method
    const componentInstance = wrapper.vm as any
    componentInstance.hide()

    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('emits positionFlipped event when position is flipped', async () => {
    const { calculateTooltipPosition } = await import('../../utils/tooltipPositioning')
    vi.mocked(calculateTooltipPosition).mockReturnValue({
      position: { x: 100, y: 50 },
      finalPosition: 'bottom',
      flipped: true
    })

    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        position: 'top' as TooltipPosition,
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    expect(wrapper.emitted('positionFlipped')).toBeTruthy()
    expect(wrapper.emitted('positionFlipped')?.[0]).toEqual(['top', 'bottom'])
  })

  it('registers with tooltip manager on mount', () => {
    mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: false
      }
    })

    expect(mockTooltipManager.register).toHaveBeenCalled()
  })

  it('unregisters from tooltip manager on unmount', () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: false
      }
    })

    wrapper.unmount()

    expect(mockTooltipManager.unregister).toHaveBeenCalled()
  })

  it('prevents mouse leave hide when hovering over tooltip', async () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: true
      }
    })

    await nextTick()

    const tooltip = wrapper.find('.base-tooltip')
    await tooltip.trigger('mouseenter')

    // Simulate that hide was called with delay before mouseenter
    const componentInstance = wrapper.vm as any
    componentInstance.hide()

    // Mouse enter should cancel the hide
    await tooltip.trigger('mouseenter')

    // The tooltip should still be visible
    expect(wrapper.find('.base-tooltip').exists()).toBe(true)
  })

  it('calculates position when becoming visible', async () => {
    const { calculateTooltipPosition } = await import('../../utils/tooltipPositioning')

    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: false
      }
    })

    await wrapper.setProps({ isVisible: true })
    await nextTick()

    expect(calculateTooltipPosition).toHaveBeenCalled()
  })

  it('exposes public methods', () => {
    const wrapper = mount(BaseTooltip, {
      props: {
        content: 'Test tooltip',
        targetElement,
        isVisible: false
      }
    })

    const exposed = wrapper.vm.$parent

    expect(typeof wrapper.vm.show).toBe('function')
    expect(typeof wrapper.vm.hide).toBe('function')
    expect(typeof wrapper.vm.toggle).toBe('function')
    expect(typeof wrapper.vm.calculatePosition).toBe('function')
    expect(typeof wrapper.vm.destroy).toBe('function')
  })
})