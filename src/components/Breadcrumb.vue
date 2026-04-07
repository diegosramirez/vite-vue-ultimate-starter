<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <nav
    v-if="validItems.length > 0"
    :class="$style.breadcrumb"
    role="navigation"
    aria-label="Breadcrumb"
  >
    <ol :class="$style.breadcrumbList">
      <li
        v-for="(item, index) in validItems"
        :key="`breadcrumb-${index}`"
        :class="$style.breadcrumbItem"
      >
        <a
          v-if="item.href && index < validItems.length - 1"
          :href="item.href"
          :class="$style.breadcrumbLink"
          :title="item.label"
          @click="handleNavigation($event, item, index)"
        >
          {{ item.label }}
        </a>
        <span
          v-else
          :class="[$style.breadcrumbText, $style.current]"
          :aria-current="'page'"
          :title="item.label"
        >
          {{ item.label }}
        </span>
        <span
          v-if="index < validItems.length - 1"
          :class="$style.separator"
          aria-hidden="true"
        >
          <span :class="$style.separatorDesktop">/</span>
          <span :class="$style.separatorMobile">〉</span>
        </span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import type { BreadcrumbItem, NavigationEvent, BreadcrumbDisplayEvent } from '../types/breadcrumb';

// Props with validation
const props = withDefaults(defineProps<{
  items: BreadcrumbItem[];
}>(), {
  items: () => []
});

// Emits with proper typing
const emit = defineEmits<{
  navigate: [event: NavigationEvent];
  displayed: [event: BreadcrumbDisplayEvent];
}>();

// Validate and filter items
const validItems = computed<BreadcrumbItem[]>(() => {
  if (!props.items || !Array.isArray(props.items)) {
    return [];
  }

  return props.items.filter((item): item is BreadcrumbItem => {
    return (
      typeof item === 'object' &&
      item !== null &&
      typeof item.label === 'string' &&
      item.label.trim().length > 0 &&
      (item.href === undefined || typeof item.href === 'string')
    );
  });
});

// Handle navigation events
const handleNavigation = (event: MouseEvent, item: BreadcrumbItem, index: number) => {
  if (!item.href) return;

  const navigationEvent: NavigationEvent = {
    page: window.location.pathname,
    target_href: item.href,
    position: index,
    label: item.label
  };

  emit('navigate', navigationEvent);
};

// Emit displayed event when component mounts
onMounted(() => {
  if (validItems.value.length > 0) {
    const displayEvent: BreadcrumbDisplayEvent = {
      page: window.location.pathname,
      item_count: validItems.value.length,
      hierarchy_depth: validItems.value.length
    };

    emit('displayed', displayEvent);
  }
});
</script>

<style module>
.breadcrumb {
  --breadcrumb-font-size: 0.875rem;
  --breadcrumb-line-height: 1.25rem;
  --breadcrumb-color: #6b7280;
  --breadcrumb-link-color: #3b82f6;
  --breadcrumb-link-hover-color: #1d4ed8;
  --breadcrumb-current-color: #374151;
  --breadcrumb-separator-color: #9ca3af;
  --breadcrumb-focus-color: #2563eb;
  --breadcrumb-focus-ring: 0 0 0 2px rgba(59, 130, 246, 0.5);

  font-size: var(--breadcrumb-font-size);
  line-height: var(--breadcrumb-line-height);
  color: var(--breadcrumb-color);
}

.breadcrumbList {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 0.25rem;
}

.breadcrumbItem {
  display: flex;
  align-items: center;
  max-width: 100%;
}

.breadcrumbLink {
  color: var(--breadcrumb-link-color);
  text-decoration: none;
  border-radius: 0.25rem;
  padding: 0.125rem 0.25rem;
  transition: color 0.15s ease-in-out, background-color 0.15s ease-in-out;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
}

.breadcrumbLink:hover {
  color: var(--breadcrumb-link-hover-color);
  background-color: rgba(59, 130, 246, 0.1);
}

.breadcrumbLink:focus {
  outline: none;
  box-shadow: var(--breadcrumb-focus-ring);
  color: var(--breadcrumb-focus-color);
}

.breadcrumbText {
  padding: 0.125rem 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
}

.current {
  color: var(--breadcrumb-current-color);
  font-weight: 500;
}

.separator {
  margin: 0 0.25rem;
  color: var(--breadcrumb-separator-color);
  user-select: none;
}

.separatorDesktop {
  display: inline;
}

.separatorMobile {
  display: none;
}

/* Mobile responsive design */
@media (max-width: 640px) {
  .breadcrumb {
    --breadcrumb-font-size: 0.8125rem;
  }

  .breadcrumbLink,
  .breadcrumbText {
    max-width: 120px;
  }

  .separatorDesktop {
    display: none;
  }

  .separatorMobile {
    display: inline;
    font-size: 0.75rem;
  }
}

/* Reduced motion accessibility */
@media (prefers-reduced-motion: reduce) {
  .breadcrumbLink {
    transition: none;
  }
}

/* High contrast mode support */
@media (prefers-contrast: high) {
  .breadcrumb {
    --breadcrumb-color: #000000;
    --breadcrumb-link-color: #0000ff;
    --breadcrumb-link-hover-color: #0000cc;
    --breadcrumb-current-color: #000000;
    --breadcrumb-separator-color: #666666;
  }

  .breadcrumbLink {
    border: 1px solid transparent;
  }

  .breadcrumbLink:focus {
    border-color: #0000ff;
    box-shadow: none;
  }
}
</style>