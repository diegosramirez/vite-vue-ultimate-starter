import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import Toast from '../Toast.vue'

describe('Toast', () => {
  const defaultProps = {
    id: 'test-toast-1',
    message: 'Test message',
    type: 'success' as const,
    onDismiss: vi.fn()
  }

  beforeEach(() => {
    vi.clearAllTimers()
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders properly with success variant', () => {
    const wrapper = mount(Toast, { props: defaultProps })

    expect(wrapper.find('.toast').exists()).toBe(true)
    expect(wrapper.find('.toast--success').exists()).toBe(true)
    expect(wrapper.text()).toContain('Test message')
    expect(wrapper.find('.toast-icon').text()).toBe('✓')
  })

  it('renders properly with error variant', () => {
    const wrapper = mount(Toast, {
      props: { ...defaultProps, type: 'error' }
    })

    expect(wrapper.find('.toast--error').exists()).toBe(true)
    expect(wrapper.find('.toast-icon').text()).toBe('✕')
  })

  it('renders properly with warning variant', () => {
    const wrapper = mount(Toast, {
      props: { ...defaultProps, type: 'warning' }
    })

    expect(wrapper.find('.toast--warning').exists()).toBe(true)
    expect(wrapper.find('.toast-icon').text()).toBe('⚠')
  })

  it('auto-dismisses after correct timeout for success', async () => {
    const onDismiss = vi.fn()
    mount(Toast, {
      props: { ...defaultProps, onDismiss }
    })

    expect(onDismiss).not.toHaveBeenCalled()

    vi.advanceTimersByTime(3500)
    expect(onDismiss).toHaveBeenCalledWith('test-toast-1', 'auto')
  })

  it('auto-dismisses after correct timeout for error', async () => {
    const onDismiss = vi.fn()
    mount(Toast, {
      props: { ...defaultProps, type: 'error', onDismiss }
    })

    expect(onDismiss).not.toHaveBeenCalled()

    vi.advanceTimersByTime(7500)
    expect(onDismiss).toHaveBeenCalledWith('test-toast-1', 'auto')
  })

  it('auto-dismisses after correct timeout for warning', async () => {
    const onDismiss = vi.fn()
    mount(Toast, {
      props: { ...defaultProps, type: 'warning', onDismiss }
    })

    expect(onDismiss).not.toHaveBeenCalled()

    vi.advanceTimersByTime(5000)
    expect(onDismiss).toHaveBeenCalledWith('test-toast-1', 'auto')
  })

  it('dismisses manually when close button clicked', async () => {
    const onDismiss = vi.fn()
    const wrapper = mount(Toast, {
      props: { ...defaultProps, onDismiss }
    })

    await wrapper.find('.toast-close').trigger('click')
    expect(onDismiss).toHaveBeenCalledWith('test-toast-1', 'close_button')
  })

  it('pauses timer on mouseenter and resumes on mouseleave', async () => {
    const onDismiss = vi.fn()
    const onPause = vi.fn()
    const wrapper = mount(Toast, {
      props: { ...defaultProps, onDismiss, onPause }
    })

    // Advance partway through timer
    vi.advanceTimersByTime(1000)

    // Pause on mouseenter
    await wrapper.find('.toast').trigger('mouseenter')
    expect(onPause).toHaveBeenCalledWith('test-toast-1', 'hover')

    // Timer should be paused, so advancing shouldn't dismiss
    vi.advanceTimersByTime(5000)
    expect(onDismiss).not.toHaveBeenCalled()

    // Resume on mouseleave
    await wrapper.find('.toast').trigger('mouseleave')

    // Now timer should continue from remaining time
    vi.advanceTimersByTime(2500) // Remaining time for success toast
    expect(onDismiss).toHaveBeenCalledWith('test-toast-1', 'auto')
  })

  it('handles touch and hold for mobile', async () => {
    const onPause = vi.fn()
    const wrapper = mount(Toast, {
      props: { ...defaultProps, onPause }
    })

    // Start touch
    await wrapper.find('.toast').trigger('touchstart')

    // Advance to trigger touch-and-hold
    vi.advanceTimersByTime(500)
    expect(onPause).toHaveBeenCalledWith('test-toast-1', 'touch')

    // End touch
    await wrapper.find('.toast').trigger('touchend')
  })

  it('sets correct aria attributes', () => {
    const wrapper = mount(Toast, { props: defaultProps })
    const toast = wrapper.find('.toast')

    expect(toast.attributes('role')).toBe('alert')
    expect(toast.attributes('aria-live')).toBe('polite')
  })

  it('sets aria-live to assertive for error toasts', () => {
    const wrapper = mount(Toast, {
      props: { ...defaultProps, type: 'error' }
    })
    const toast = wrapper.find('.toast')

    expect(toast.attributes('aria-live')).toBe('assertive')
  })

  it('applies correct background color for each variant', () => {
    const successWrapper = mount(Toast, { props: defaultProps })
    const errorWrapper = mount(Toast, { props: { ...defaultProps, type: 'error' } })
    const warningWrapper = mount(Toast, { props: { ...defaultProps, type: 'warning' } })

    expect(successWrapper.find('.toast').element.style.backgroundColor).toBe('#10B981')
    expect(errorWrapper.find('.toast').element.style.backgroundColor).toBe('#EF4444')
    expect(warningWrapper.find('.toast').element.style.backgroundColor).toBe('#F59E0B')
  })

  it('cleans up timers on unmount', () => {
    const wrapper = mount(Toast, { props: defaultProps })
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout')

    wrapper.unmount()
    expect(clearTimeoutSpy).toHaveBeenCalled()
  })
})