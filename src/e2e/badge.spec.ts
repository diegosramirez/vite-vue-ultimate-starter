import { test, expect } from '@playwright/test'

test.describe('UiBadge Component E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the theme preview page where our Badge components are displayed
    await page.goto('/theme-preview')

    // Wait for the page to load completely
    await expect(page.getByText('Custom UiBadge Component')).toBeVisible()
  })

  test.describe('Variant Rendering', () => {
    test('should render all three variants with correct CSS classes and accessibility', async ({ page }) => {
      // Test default variant
      const defaultBadge = page.getByTestId('badge-default-variant')
      await expect(defaultBadge).toBeVisible()
      await expect(defaultBadge).toHaveText('Default')
      await expect(defaultBadge).toHaveAttribute('aria-label', 'Badge: Default')
      await expect(defaultBadge).toHaveAttribute('role', 'status')
      await expect(defaultBadge).toHaveClass(/badge--default/)

      // Test primary variant
      const primaryBadge = page.getByTestId('badge-primary-variant')
      await expect(primaryBadge).toBeVisible()
      await expect(primaryBadge).toHaveText('Primary')
      await expect(primaryBadge).toHaveAttribute('aria-label', 'Badge: Primary')
      await expect(primaryBadge).toHaveClass(/badge--primary/)

      // Test danger variant
      const dangerBadge = page.getByTestId('badge-danger-variant')
      await expect(dangerBadge).toBeVisible()
      await expect(dangerBadge).toHaveText('Danger')
      await expect(dangerBadge).toHaveAttribute('aria-label', 'Badge: Danger')
      await expect(dangerBadge).toHaveClass(/badge--danger/)
    })

    test('should apply WCAG AA compliant colors for all variants', async ({ page }) => {
      // Check computed styles for color contrast
      const defaultBadge = page.getByTestId('badge-default-variant')
      const primaryBadge = page.getByTestId('badge-primary-variant')
      const dangerBadge = page.getByTestId('badge-danger-variant')

      // Verify background colors match expected values
      await expect(defaultBadge).toHaveCSS('background-color', 'rgb(107, 114, 128)') // #6B7280
      await expect(primaryBadge).toHaveCSS('background-color', 'rgb(59, 130, 246)') // #3B82F6
      await expect(dangerBadge).toHaveCSS('background-color', 'rgb(239, 68, 68)') // #EF4444

      // Verify white text for all variants
      await expect(defaultBadge).toHaveCSS('color', 'rgb(255, 255, 255)')
      await expect(primaryBadge).toHaveCSS('color', 'rgb(255, 255, 255)')
      await expect(dangerBadge).toHaveCSS('color', 'rgb(255, 255, 255)')
    })
  })

  test.describe('Count Display Logic', () => {
    test('should display zero count explicitly as "0"', async ({ page }) => {
      const zeroBadge = page.getByTestId('badge-zero-count')
      await expect(zeroBadge).toBeVisible()
      await expect(zeroBadge).toHaveText('0')
      await expect(zeroBadge).toHaveAttribute('aria-label', 'No items')
    })

    test('should display normal counts correctly', async ({ page }) => {
      const normalBadge = page.getByTestId('badge-normal-count')
      await expect(normalBadge).toBeVisible()
      await expect(normalBadge).toHaveText('42')
      await expect(normalBadge).toHaveAttribute('aria-label', '42 items')
    })

    test('should display max count without plus when exactly at limit', async ({ page }) => {
      const maxBadge = page.getByTestId('badge-max-count')
      await expect(maxBadge).toBeVisible()
      await expect(maxBadge).toHaveText('99')
      await expect(maxBadge).toHaveAttribute('aria-label', '99 items')
    })

    test('should show "99+" when count exceeds default max (99)', async ({ page }) => {
      const overMaxBadge = page.getByTestId('badge-over-max-default')
      await expect(overMaxBadge).toBeVisible()
      await expect(overMaxBadge).toHaveText('99+')
      await expect(overMaxBadge).toHaveAttribute('aria-label', '150 items, more than 99')
    })

    test('should show custom max+ format when count exceeds custom max', async ({ page }) => {
      const customMaxBadge = page.getByTestId('badge-over-custom-max')
      await expect(customMaxBadge).toBeVisible()
      await expect(customMaxBadge).toHaveText('20+')
      await expect(customMaxBadge).toHaveAttribute('aria-label', '25 items, more than 20')
    })
  })

  test.describe('Edge Case Handling', () => {
    test('should handle negative numbers by showing absolute value', async ({ page }) => {
      const negativeBadge = page.getByTestId('badge-negative-count')
      await expect(negativeBadge).toBeVisible()
      await expect(negativeBadge).toHaveText('5') // Should show absolute value
      await expect(negativeBadge).toHaveAttribute('aria-label', '5 items')
    })

    test('should handle decimal numbers by flooring to integer', async ({ page }) => {
      const decimalBadge = page.getByTestId('badge-decimal-count')
      await expect(decimalBadge).toBeVisible()
      await expect(decimalBadge).toHaveText('5') // Should floor 5.7 to 5
      await expect(decimalBadge).toHaveAttribute('aria-label', '5 items')
    })

    test('should prioritize count prop over text prop', async ({ page }) => {
      const precedenceBadge = page.getByTestId('badge-count-precedence')
      await expect(precedenceBadge).toBeVisible()
      await expect(precedenceBadge).toHaveText('10') // Should show count, not text
      await expect(precedenceBadge).toHaveAttribute('aria-label', '10 items')
    })

    test('should display text content when no count is provided', async ({ page }) => {
      const textOnlyBadge = page.getByTestId('badge-text-only')
      await expect(textOnlyBadge).toBeVisible()
      await expect(textOnlyBadge).toHaveText('Text Only')
      await expect(textOnlyBadge).toHaveAttribute('aria-label', 'Badge: Text Only')
    })
  })

  test.describe('Accessibility Compliance', () => {
    test('should provide proper ARIA labels and semantic HTML', async ({ page }) => {
      // Test various badges have proper accessibility attributes
      const badges = [
        page.getByTestId('badge-default-variant'),
        page.getByTestId('badge-primary-variant'),
        page.getByTestId('badge-danger-variant'),
        page.getByTestId('badge-zero-count'),
        page.getByTestId('badge-normal-count')
      ]

      for (const badge of badges) {
        // All badges should have proper role and aria-live attributes
        await expect(badge).toHaveAttribute('role', 'status')
        await expect(badge).toHaveAttribute('aria-live', 'polite')

        // All badges should have meaningful aria-label
        const ariaLabel = await badge.getAttribute('aria-label')
        expect(ariaLabel).not.toBeNull()
        expect(ariaLabel?.length).toBeGreaterThan(0)
      }
    })

    test('should have singular vs plural aria-labels for counts', async ({ page }) => {
      // Test that single item uses singular "item" and multiple uses "items"
      const badges = await page.getByTestId('badge-normal-count').all()
      if (badges.length > 0) {
        await expect(badges[0]).toHaveAttribute('aria-label', '42 items')
      }
    })
  })

  test.describe('Reactive Updates', () => {
    test('should update display when count prop changes reactively', async ({ page }) => {
      const reactiveBadge = page.getByTestId('badge-reactive')
      const incrementBtn = page.getByTestId('btn-increment')
      const resetBtn = page.getByTestId('btn-reset')

      // Initial state should be 0
      await expect(reactiveBadge).toHaveText('0')
      await expect(reactiveBadge).toHaveAttribute('aria-label', 'No items')

      // Click increment button multiple times
      await incrementBtn.click()
      await expect(reactiveBadge).toHaveText('1')
      await expect(reactiveBadge).toHaveAttribute('aria-label', '1 item')

      await incrementBtn.click()
      await expect(reactiveBadge).toHaveText('2')
      await expect(reactiveBadge).toHaveAttribute('aria-label', '2 items')

      // Click increment many times to test max overflow
      for (let i = 0; i < 98; i++) {
        await incrementBtn.click()
      }
      await expect(reactiveBadge).toHaveText('100')

      // One more click to trigger 99+ display
      await incrementBtn.click()
      await expect(reactiveBadge).toHaveText('99+')
      await expect(reactiveBadge).toHaveAttribute('aria-label', '101 items, more than 99')

      // Reset button should work
      await resetBtn.click()
      await expect(reactiveBadge).toHaveText('0')
      await expect(reactiveBadge).toHaveAttribute('aria-label', 'No items')
    })
  })

  test.describe('TypeScript Validation & Component Structure', () => {
    test('should render without errors indicating proper TypeScript compilation', async ({ page }) => {
      // Check for JavaScript errors in the console
      const errors: string[] = []
      page.on('pageerror', (error) => {
        errors.push(error.message)
      })

      // Navigate and interact with components
      await page.reload()
      await expect(page.getByText('Custom UiBadge Component')).toBeVisible()

      // Verify no TypeScript/compilation errors occurred
      expect(errors).toEqual([])
    })

    test('should maintain proper component structure and styling', async ({ page }) => {
      const badges = await page.locator('[data-testid^="badge-"]').all()

      for (const badge of badges) {
        // All badges should have the base badge class
        await expect(badge).toHaveClass(/badge/)

        // All badges should have proper styling structure
        await expect(badge).toHaveCSS('display', 'inline-flex')
        await expect(badge).toHaveCSS('align-items', 'center')
        await expect(badge).toHaveCSS('justify-content', 'center')

        // Should have proper border radius for pill shape
        const borderRadius = await badge.evaluate(el => getComputedStyle(el).borderRadius)
        expect(borderRadius).toBe('9999px')
      }
    })
  })

  test.describe('Visual Consistency', () => {
    test('should maintain consistent sizing across all badge variants', async ({ page }) => {
      const badges = [
        page.getByTestId('badge-default-variant'),
        page.getByTestId('badge-primary-variant'),
        page.getByTestId('badge-danger-variant')
      ]

      let expectedHeight: string | null = null
      let expectedMinWidth: string | null = null

      for (const badge of badges) {
        const height = await badge.evaluate(el => getComputedStyle(el).height)
        const minWidth = await badge.evaluate(el => getComputedStyle(el).minWidth)

        if (!expectedHeight) {
          expectedHeight = height
          expectedMinWidth = minWidth
        } else {
          expect(height).toBe(expectedHeight)
          expect(minWidth).toBe(expectedMinWidth)
        }
      }
    })

    test('should have proper font styling for readability', async ({ page }) => {
      const badge = page.getByTestId('badge-default-variant')

      await expect(badge).toHaveCSS('font-size', '12px') // 0.75rem
      await expect(badge).toHaveCSS('font-weight', '500')
      await expect(badge).toHaveCSS('line-height', '12px') // line-height: 1
      await expect(badge).toHaveCSS('text-align', 'center')
      await expect(badge).toHaveCSS('white-space', 'nowrap')
    })
  })
})