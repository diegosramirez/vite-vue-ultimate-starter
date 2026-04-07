import { mount } from '@vue/test-utils'
import { defineComponent, ref, nextTick } from 'vue'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useTooltip, createTooltip } from '../useTooltip'
import type { UseTooltipOptions } from '../../types/tooltip'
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

// Mock DOM methods
Object.defineProperty(window, 'setTimeout', {
  value: vi.fn((fn) => {
    fn()
    return 123
  }),
  writable: true
})

Object.defineProperty(window, 'clearTimeout', {
  value: vi.fn(),
  writable: true
})

describe('useTooltip', () => {
  let targetElement: HTMLElement

  beforeEach(() => {
    targetElement = document.createElement('div')
    document.body.appendChild(targetElement)
    vi.clearAllMocks()
    vi.mocked(tooltipManager.showTooltip).mockClear()
    vi.mocked(tooltipManager.hideTooltip).mockClear()
    vi.mocked(tooltipManager.register).mockClear()
    vi.mocked(tooltipManager.unregister).mockClear()
  })

  afterEach(() => {
    document.body.removeChild(targetElement)
  })

  const createTestComponent = (options: UseTooltipOptions) => {
    return defineComponent({
      setup() {
        const targetRef = ref(targetElement)
        const tooltip = useTooltip(targetRef, options)
        return { tooltip, targetRef }
      },
      template: '<div ref="targetRef">Test content</div>'
    })
  }

  it('initializes with correct default state', () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip'
    })

    const wrapper = mount(TestComponent)
    const { tooltip } = wrapper.vm as any

    expect(tooltip.isVisible.value).toBe(false)
    expect(typeof tooltip.show).toBe('function')
    expect(typeof tooltip.hide).toBe('function')
    expect(typeof tooltip.toggle).toBe('function')
    expect(typeof tooltip.destroy).toBe('function')
  })

  it('shows tooltip when show() is called', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'manual'
    })

    const wrapper = mount(TestComponent)
    const { tooltip } = wrapper.vm as any

    tooltip.show()
    await nextTick()

    expect(mockTooltipManager.showTooltip).toHaveBeenCalled()
  })

  it('hides tooltip when hide() is called', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'manual'
    })

    const wrapper = mount(TestComponent)
    const { tooltip } = wrapper.vm as any

    tooltip.show()
    await nextTick()

    tooltip.hide()
    await nextTick()

    expect(mockTooltipManager.hideTooltip).toHaveBeenCalled()
  })

  it('toggles tooltip visibility', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'manual'
    })

    const wrapper = mount(TestComponent)
    const { tooltip } = wrapper.vm as any

    // First toggle should show
    tooltip.toggle()
    await nextTick()
    expect(mockTooltipManager.showTooltip).toHaveBeenCalled()

    // Reset mocks to verify second call
    vi.clearAllMocks()

    // Second toggle should hide
    tooltip.toggle()
    await nextTick()
    expect(mockTooltipManager.hideTooltip).toHaveBeenCalled()
  })

  it('does not show when disabled', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      disabled: true
    })

    const wrapper = mount(TestComponent)
    const { tooltip } = wrapper.vm as any

    tooltip.show()
    await nextTick()

    expect(mockTooltipManager.showTooltip).not.toHaveBeenCalled()
  })

  it('sets up hover event listeners for hover trigger', async () => {
    const addEventListenerSpy = vi.spyOn(targetElement, 'addEventListener')

    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'hover'
    })

    mount(TestComponent)
    await nextTick()

    expect(addEventListenerSpy).toHaveBeenCalledWith('mouseenter', expect.any(Function))
    expect(addEventListenerSpy).toHaveBeenCalledWith('mouseleave', expect.any(Function))
    expect(addEventListenerSpy).toHaveBeenCalledWith('focus', expect.any(Function))
    expect(addEventListenerSpy).toHaveBeenCalledWith('blur', expect.any(Function))
  })

  it('sets up click event listener for click trigger', async () => {
    const addEventListenerSpy = vi.spyOn(targetElement, 'addEventListener')

    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'click'
    })

    mount(TestComponent)
    await nextTick()

    expect(addEventListenerSpy).toHaveBeenCalledWith('click', expect.any(Function))
  })

  it('sets ARIA attributes on target element', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip'
    })

    mount(TestComponent)
    await nextTick()

    expect(targetElement.hasAttribute('aria-describedby')).toBe(true)
    expect(targetElement.hasAttribute('tabindex')).toBe(true)
  })

  it('stores tooltip data on element', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      position: 'bottom'
    })

    mount(TestComponent)
    await nextTick()

    expect(targetElement.dataset.tooltipContent).toBe('Test tooltip')
    expect(targetElement.dataset.tooltipPosition).toBe('bottom')
  })

  it('cleans up event listeners on unmount', async () => {
    const removeEventListenerSpy = vi.spyOn(targetElement, 'removeEventListener')

    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'hover'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    wrapper.unmount()

    expect(removeEventListenerSpy).toHaveBeenCalledWith('mouseenter', expect.any(Function))
    expect(removeEventListenerSpy).toHaveBeenCalledWith('mouseleave', expect.any(Function))
    expect(removeEventListenerSpy).toHaveBeenCalledWith('focus', expect.any(Function))
    expect(removeEventListenerSpy).toHaveBeenCalledWith('blur', expect.any(Function))
  })

  it('removes ARIA attributes on cleanup', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Verify attributes are set
    expect(targetElement.hasAttribute('aria-describedby')).toBe(true)

    wrapper.unmount()

    // Verify attributes are removed
    expect(targetElement.hasAttribute('aria-describedby')).toBe(false)
  })

  it('unregisters from tooltip manager on destroy', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    wrapper.unmount()

    expect(mockTooltipManager.unregister).toHaveBeenCalled()
  })

  it('shows immediately for focus trigger', async () => {
    // Mock setTimeout to capture the delay
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout')

    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'focus',
      delay: 500
    })

    const wrapper = mount(TestComponent)
    const { tooltip } = wrapper.vm as any

    tooltip.show()

    // For focus trigger, should not use delay
    expect(setTimeoutSpy).not.toHaveBeenCalledWith(expect.any(Function), 500)
  })

  it('handles keyboard events for accessibility', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'click'
    })

    mount(TestComponent)
    await nextTick()

    // Simulate keyboard events
    const keydownEvent = new KeyboardEvent('keydown', { key: 'Escape' })
    targetElement.dispatchEvent(keydownEvent)

    // Should call hide when escape is pressed
    expect(mockTooltipManager.hideTooltip).toHaveBeenCalled()
  })

  it('prevents event default for Enter and Space keys with click trigger', async () => {
    const TestComponent = createTestComponent({
      content: 'Test tooltip',
      trigger: 'click'
    })

    mount(TestComponent)
    await nextTick()

    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' })
    const preventDefaultSpy = vi.spyOn(enterEvent, 'preventDefault')
    targetElement.dispatchEvent(enterEvent)

    expect(preventDefaultSpy).toHaveBeenCalled()
  })
})

describe('createTooltip', () => {
  let targetElement: HTMLElement

  beforeEach(() => {
    targetElement = document.createElement('div')
    document.body.appendChild(targetElement)
    vi.clearAllMocks()
  })

  afterEach(() => {
    document.body.removeChild(targetElement)
  })

  it('creates tooltip with basic configuration', () => {
    const tooltip = createTooltip(targetElement, 'Simple tooltip')

    expect(tooltip.isVisible.value).toBe(false)
    expect(typeof tooltip.show).toBe('function')
    expect(typeof tooltip.hide).toBe('function')
  })

  it('accepts optional configuration', () => {
    const tooltip = createTooltip(targetElement, 'Configured tooltip', {
      position: 'bottom',
      delay: 1000,
      trigger: 'click'
    })

    expect(tooltip).toBeDefined()
    expect(targetElement.dataset.tooltipContent).toBe('Configured tooltip')
    expect(targetElement.dataset.tooltipPosition).toBe('bottom')
  })
})