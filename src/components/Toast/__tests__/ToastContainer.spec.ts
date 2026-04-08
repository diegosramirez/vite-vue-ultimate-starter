import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { nextTick, ref } from 'vue'
import ToastContainer from '../ToastContainer.vue'

// Mock the useToast composable with factory function to avoid hoisting issues
vi.mock('../../../composables/useToast', () => {
  const mockToasts = ref([])
  const mockDismiss = vi.fn()
  const mockPause = vi.fn()

  return {
    toast: {
      toasts: mockToasts,
      dismiss: mockDismiss,
      pause: mockPause
    }
  }
})

// Mock Toast component to avoid prop validation issues
const MockToast = {
  name: 'Toast',
  props: ['id', 'message', 'type', 'onDismiss', 'onPause'],
  template: '<div class="mock-toast">{{ message }}</div>'
}

describe('ToastContainer', () => {
  let mockToasts: any
  let mockDismiss: any

  beforeEach(async () => {
    vi.clearAllMocks()
    // Get the mocked composable to access the mocks
    const { toast } = await import('../../../composables/useToast')
    mockToasts = toast.toasts
    mockDismiss = toast.dismiss
    mockToasts.value = []
  })

  afterEach(() => {
    // Clean up teleported content from document body
    const containers = document.querySelectorAll('.toast-container')
    containers.forEach(container => container.remove())
  })

  it('renders empty container when no toasts', () => {
    mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })
    // Since the component uses Teleport to body, we need to look in the document
    const container = document.querySelector('.toast-container')
    expect(container).toBeTruthy()
    expect(container?.querySelectorAll('.mock-toast')).toHaveLength(0)
  })

  it('renders toasts when present', async () => {
    mockToasts.value = [
      {
        id: 'toast-1',
        message: 'Success message',
        type: 'success',
        timestamp: Date.now(),
        isVisible: true
      },
      {
        id: 'toast-2',
        message: 'Error message',
        type: 'error',
        timestamp: Date.now(),
        isVisible: true
      }
    ]

    mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })
    await nextTick()

    // Since the component uses Teleport to body, we need to look in the document
    const toastElements = document.querySelectorAll('.mock-toast')
    expect(toastElements).toHaveLength(2)
  })

  it('handles escape key to dismiss latest toast', async () => {
    mockToasts.value = [
      {
        id: 'toast-1',
        message: 'First toast',
        type: 'success',
        timestamp: Date.now(),
        isVisible: true
      },
      {
        id: 'toast-2',
        message: 'Latest toast',
        type: 'error',
        timestamp: Date.now(),
        isVisible: true
      }
    ]

    mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })

    // Simulate Escape key press
    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' })
    document.dispatchEvent(escapeEvent)

    expect(mockDismiss).toHaveBeenCalledWith('toast-2', 'escape_key')
  })

  it('does not handle escape key when no toasts', async () => {
    mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })

    // Simulate Escape key press
    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' })
    document.dispatchEvent(escapeEvent)

    expect(mockDismiss).not.toHaveBeenCalled()
  })

  it('ignores non-escape keys', async () => {
    mockToasts.value = [
      {
        id: 'toast-1',
        message: 'Test toast',
        type: 'success',
        timestamp: Date.now(),
        isVisible: true
      }
    ]

    mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })

    // Simulate other key press
    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' })
    document.dispatchEvent(enterEvent)

    expect(mockDismiss).not.toHaveBeenCalled()
  })

  it('has correct accessibility attributes', () => {
    mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })
    // Since the component uses Teleport to body, we need to look in the document
    const container = document.querySelector('.toast-container') as HTMLElement

    expect(container?.getAttribute('role')).toBe('region')
    expect(container?.getAttribute('aria-label')).toBe('Notifications')
  })

  it('cleans up event listeners on unmount', () => {
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = mount(ToastContainer, {
      global: {
        stubs: {
          Toast: MockToast
        }
      }
    })

    wrapper.unmount()

    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
  })
})