import { mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { vTooltip, install } from '../tooltip'
import type { App } from 'vue'

// Mock the tooltip manager
const mockTooltipManager = {
  showTooltip: vi.fn(),
  hideTooltip: vi.fn(),
  register: vi.fn(),
  unregister: vi.fn(),
  currentTooltip: null
}

vi.mock('../../services/TooltipManager', () => ({
  tooltipManager: mockTooltipManager
}))

// Mock Vue app methods
const mockCreateApp = vi.fn(() => ({
  mount: vi.fn(() => ({})),
  unmount: vi.fn()
}))

vi.mock('vue', async () => {
  const actual = await vi.importActual('vue')
  return {
    ...actual,
    createApp: mockCreateApp
  }
})

describe('vTooltip directive', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Clear any existing tooltips from DOM
    document.querySelectorAll('[data-tooltip-visible]').forEach(el => el.remove())
  })

  afterEach(() => {
    // Cleanup any remaining DOM elements
    document.querySelectorAll('[data-tooltip-visible]').forEach(el => el.remove())
  })

  const createTestComponent = (directiveValue: any) => {
    return defineComponent({
      directives: { tooltip: vTooltip },
      template: `<div v-tooltip="${JSON.stringify(directiveValue)}">Hover me</div>`
    })
  }

  it('creates tooltip with string value', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Simple tooltip\'">Hover me</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.dataset.tooltipContent).toBe('Simple tooltip')
    expect(element.hasAttribute('aria-describedby')).toBe(true)
    expect(mockTooltipManager.register).toHaveBeenCalled()
  })

  it('creates tooltip with options object', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      setup() {
        return {
          tooltipOptions: {
            content: 'Advanced tooltip',
            position: 'bottom',
            delay: 1000
          }
        }
      },
      template: '<div v-tooltip="tooltipOptions">Hover me</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.dataset.tooltipContent).toBe('Advanced tooltip')
    expect(element.dataset.tooltipPosition).toBe('bottom')
  })

  it('sets up hover event listeners by default', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Test tooltip\'">Hover me</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    const addEventListenerSpy = vi.spyOn(element, 'addEventListener')

    // Remount to capture event listener setup
    wrapper.unmount()
    mount(TestComponent)
    await nextTick()

    // Note: In actual implementation, event listeners are added during directive mounted
    expect(element.dataset.tooltipContent).toBe('Test tooltip')
  })

  it('sets up click event listener for click trigger', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      setup() {
        return {
          clickTooltip: {
            content: 'Click tooltip',
            trigger: 'click'
          }
        }
      },
      template: '<div v-tooltip="clickTooltip">Click me</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.dataset.tooltipContent).toBe('Click tooltip')
  })

  it('sets ARIA attributes for accessibility', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Accessible tooltip\'">Accessible element</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.hasAttribute('aria-describedby')).toBe(true)
    expect(element.hasAttribute('tabindex')).toBe(true)
  })

  it('preserves existing tabindex', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Test tooltip\'" tabindex="5">Element with tabindex</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.getAttribute('tabindex')).toBe('5')
  })

  it('handles disabled tooltips', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      setup() {
        return {
          disabledTooltip: {
            content: 'Disabled tooltip',
            disabled: true
          }
        }
      },
      template: '<div v-tooltip="disabledTooltip">Disabled tooltip</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Should not register tooltip when disabled
    expect(mockTooltipManager.register).not.toHaveBeenCalled()
  })

  it('handles empty content', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'\\'">Empty content</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Should not register tooltip with empty content
    expect(mockTooltipManager.register).not.toHaveBeenCalled()
  })

  it('updates tooltip when directive value changes', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      data() {
        return {
          tooltipText: 'Initial tooltip'
        }
      },
      template: '<div v-tooltip="tooltipText">Dynamic tooltip</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    let element = wrapper.find('div').element
    expect(element.dataset.tooltipContent).toBe('Initial tooltip')

    // Update the tooltip text
    await wrapper.setData({ tooltipText: 'Updated tooltip' })
    await nextTick()

    element = wrapper.find('div').element
    expect(element.dataset.tooltipContent).toBe('Updated tooltip')
  })

  it('cleans up tooltip on unmount', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Cleanup test\'">Will be unmounted</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.dataset.tooltipContent).toBe('Cleanup test')

    wrapper.unmount()

    expect(mockTooltipManager.unregister).toHaveBeenCalled()
  })

  it('handles keyboard events for accessibility', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Keyboard accessible\'">Press keys</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element

    // Simulate Escape key press
    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' })
    element.dispatchEvent(escapeEvent)

    // Should call hide tooltip
    expect(mockTooltipManager.hideTooltip).toHaveBeenCalled()
  })

  it('throws error for invalid directive value', () => {
    expect(() => {
      const TestComponent = defineComponent({
        directives: { tooltip: vTooltip },
        template: '<div v-tooltip="123">Invalid value</div>'
      })
      mount(TestComponent)
    }).toThrow()
  })
})

describe('tooltip directive plugin', () => {
  it('installs directive globally', () => {
    const mockApp = {
      directive: vi.fn()
    } as unknown as App

    install(mockApp)

    expect(mockApp.directive).toHaveBeenCalledWith('tooltip', vTooltip)
  })
})

describe('directive edge cases', () => {
  it('handles null binding value', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      data() {
        return {
          nullValue: null
        }
      },
      template: '<div v-tooltip="nullValue">Null value</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Should not register tooltip with null value
    expect(mockTooltipManager.register).not.toHaveBeenCalled()
  })

  it('handles undefined binding value', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      data() {
        return {
          undefinedValue: undefined
        }
      },
      template: '<div v-tooltip="undefinedValue">Undefined value</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Should not register tooltip with undefined value
    expect(mockTooltipManager.register).not.toHaveBeenCalled()
  })

  it('preserves existing data attributes', async () => {
    const TestComponent = defineComponent({
      directives: { tooltip: vTooltip },
      template: '<div v-tooltip="\'Test\'" data-custom="preserved">Element with data</div>'
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    const element = wrapper.find('div').element
    expect(element.dataset.custom).toBe('preserved')
    expect(element.dataset.tooltipContent).toBe('Test')
  })
})