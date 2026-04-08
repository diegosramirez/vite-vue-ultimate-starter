import { TOAST_VARIANTS, TOAST_CONFIG } from '../toast'

describe('Toast Types', () => {
  describe('TOAST_VARIANTS', () => {
    it('contains all three variants with correct properties', () => {
      expect(TOAST_VARIANTS).toHaveProperty('success')
      expect(TOAST_VARIANTS).toHaveProperty('error')
      expect(TOAST_VARIANTS).toHaveProperty('warning')

      // Check success variant
      expect(TOAST_VARIANTS.success).toEqual({
        color: '#10B981',
        icon: '✓',
        duration: 3500,
        ariaLive: 'polite'
      })

      // Check error variant
      expect(TOAST_VARIANTS.error).toEqual({
        color: '#EF4444',
        icon: '✕',
        duration: 7500,
        ariaLive: 'assertive'
      })

      // Check warning variant
      expect(TOAST_VARIANTS.warning).toEqual({
        color: '#F59E0B',
        icon: '⚠',
        duration: 5000,
        ariaLive: 'polite'
      })
    })

    it('has correct duration ranges', () => {
      expect(TOAST_VARIANTS.success.duration).toBeGreaterThanOrEqual(3000)
      expect(TOAST_VARIANTS.success.duration).toBeLessThanOrEqual(4000)

      expect(TOAST_VARIANTS.error.duration).toBeGreaterThanOrEqual(7000)
      expect(TOAST_VARIANTS.error.duration).toBeLessThanOrEqual(8000)

      expect(TOAST_VARIANTS.warning.duration).toBe(5000)
    })

    it('has proper accessibility settings', () => {
      expect(TOAST_VARIANTS.success.ariaLive).toBe('polite')
      expect(TOAST_VARIANTS.error.ariaLive).toBe('assertive')
      expect(TOAST_VARIANTS.warning.ariaLive).toBe('polite')
    })
  })

  describe('TOAST_CONFIG', () => {
    it('contains correct configuration values', () => {
      expect(TOAST_CONFIG).toEqual({
        MAX_STACK: 5,
        ANIMATION_DURATION: 300,
        FADE_DURATION: 200,
        STACK_GAP: 8
      })
    })

    it('has reasonable timing values', () => {
      expect(TOAST_CONFIG.ANIMATION_DURATION).toBeGreaterThan(0)
      expect(TOAST_CONFIG.FADE_DURATION).toBeGreaterThan(0)
      expect(TOAST_CONFIG.FADE_DURATION).toBeLessThan(TOAST_CONFIG.ANIMATION_DURATION)
    })

    it('has reasonable stack configuration', () => {
      expect(TOAST_CONFIG.MAX_STACK).toBeGreaterThan(1)
      expect(TOAST_CONFIG.STACK_GAP).toBeGreaterThan(0)
    })
  })
})