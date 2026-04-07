import { ref, computed, onMounted, onUnmounted, nextTick, type Ref } from 'vue'
import type { VirtualScrollOptions } from '@/types/datatable'

export function useVirtualScroll<T = any>(
  data: Ref<T[]>,
  containerRef: Ref<HTMLElement | null>,
  options: VirtualScrollOptions = {
    enabled: true,
    itemHeight: 56,
    overscan: 5,
    threshold: 100
  }
) {
  const scrollTop = ref(0)
  const containerHeight = ref(0)
  const isScrolling = ref(false)
  let scrollTimer: NodeJS.Timeout | null = null

  const shouldUseVirtualScrolling = computed(() => {
    return options.enabled && data.value.length >= options.threshold
  })

  const visibleStartIndex = computed(() => {
    if (!shouldUseVirtualScrolling.value) return 0
    return Math.max(0, Math.floor(scrollTop.value / options.itemHeight) - options.overscan)
  })

  const visibleEndIndex = computed(() => {
    if (!shouldUseVirtualScrolling.value) return data.value.length

    const visibleCount = Math.ceil(containerHeight.value / options.itemHeight)
    return Math.min(
      data.value.length,
      visibleStartIndex.value + visibleCount + options.overscan * 2
    )
  })

  const visibleItems = computed(() => {
    if (!shouldUseVirtualScrolling.value) {
      return data.value.map((item, index) => ({ item, index }))
    }

    return data.value
      .slice(visibleStartIndex.value, visibleEndIndex.value)
      .map((item, i) => ({
        item,
        index: visibleStartIndex.value + i
      }))
  })

  const totalHeight = computed(() => {
    return data.value.length * options.itemHeight
  })

  const offsetY = computed(() => {
    if (!shouldUseVirtualScrolling.value) return 0
    return visibleStartIndex.value * options.itemHeight
  })

  const handleScroll = (event: Event) => {
    const target = event.target as HTMLElement
    scrollTop.value = target.scrollTop

    // Update scrolling state
    isScrolling.value = true
    if (scrollTimer) {
      clearTimeout(scrollTimer)
    }
    scrollTimer = setTimeout(() => {
      isScrolling.value = false
    }, 150)
  }

  const updateContainerHeight = () => {
    if (containerRef.value) {
      containerHeight.value = containerRef.value.clientHeight
    }
  }

  const scrollToIndex = async (index: number) => {
    if (!containerRef.value || !shouldUseVirtualScrolling.value) return

    const targetScrollTop = index * options.itemHeight
    containerRef.value.scrollTop = targetScrollTop

    await nextTick()
    scrollTop.value = targetScrollTop
  }

  const scrollToTop = () => {
    if (containerRef.value) {
      containerRef.value.scrollTop = 0
      scrollTop.value = 0
    }
  }

  const getItemStyle = (index: number) => {
    if (!shouldUseVirtualScrolling.value) {
      return {}
    }

    return {
      position: 'absolute' as const,
      top: `${index * options.itemHeight}px`,
      height: `${options.itemHeight}px`,
      width: '100%'
    }
  }

  const getItemProps = (index: number) => {
    const actualIndex = shouldUseVirtualScrolling.value
      ? visibleStartIndex.value + index
      : index

    return {
      'data-index': actualIndex,
      'data-virtual': shouldUseVirtualScrolling.value,
      style: getItemStyle(actualIndex)
    }
  }

  // ResizeObserver for container size changes
  let resizeObserver: ResizeObserver | null = null

  onMounted(() => {
    updateContainerHeight()

    // Set up ResizeObserver
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateContainerHeight()
      })

      if (containerRef.value) {
        resizeObserver.observe(containerRef.value)
      }
    }

    // Fallback for window resize
    window.addEventListener('resize', updateContainerHeight)
  })

  onUnmounted(() => {
    if (scrollTimer) {
      clearTimeout(scrollTimer)
    }

    if (resizeObserver) {
      resizeObserver.disconnect()
    }

    window.removeEventListener('resize', updateContainerHeight)
  })

  return {
    shouldUseVirtualScrolling,
    visibleItems,
    totalHeight,
    offsetY,
    isScrolling,
    handleScroll,
    scrollToIndex,
    scrollToTop,
    getItemStyle,
    getItemProps,
    updateContainerHeight
  }
}