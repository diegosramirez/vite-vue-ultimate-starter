<template>
  <div class="tooltip-demo">
    <h2>Tooltip Component Demo</h2>

    <!-- Basic string tooltip with directive -->
    <div class="demo-section">
      <h3>Basic Tooltips (v-tooltip directive)</h3>
      <div class="demo-grid">
        <button
          v-tooltip="'This is a simple tooltip on top'"
          class="demo-button"
        >
          Top Tooltip
        </button>

        <button
          v-tooltip="{ content: 'Tooltip positioned at bottom', position: 'bottom' }"
          class="demo-button"
        >
          Bottom Tooltip
        </button>

        <button
          v-tooltip="{ content: 'Left side tooltip with longer text content', position: 'left' }"
          class="demo-button"
        >
          Left Tooltip
        </button>

        <button
          v-tooltip="{ content: 'Right side tooltip', position: 'right' }"
          class="demo-button"
        >
          Right Tooltip
        </button>
      </div>
    </div>

    <!-- Click trigger tooltip -->
    <div class="demo-section">
      <h3>Click Trigger</h3>
      <button
        v-tooltip="{
          content: 'This tooltip appears on click, not hover',
          trigger: 'click',
          position: 'bottom'
        }"
        class="demo-button demo-button--click"
      >
        Click for Tooltip
      </button>
    </div>

    <!-- Disabled tooltip -->
    <div class="demo-section">
      <h3>Conditional Tooltip</h3>
      <div class="demo-controls">
        <label>
          <input
            type="checkbox"
            v-model="tooltipEnabled"
          />
          Enable tooltip
        </label>
      </div>
      <button
        v-tooltip="{
          content: 'This tooltip can be enabled/disabled',
          disabled: !tooltipEnabled
        }"
        class="demo-button"
      >
        Conditional Tooltip
      </button>
    </div>

    <!-- Long content tooltip -->
    <div class="demo-section">
      <h3>Long Content Tooltip</h3>
      <button
        v-tooltip="{
          content: longTooltipContent,
          position: 'top',
          maxWidth: '300px'
        }"
        class="demo-button"
      >
        Long Content Tooltip
      </button>
    </div>

    <!-- Composable usage -->
    <div class="demo-section">
      <h3>Composable Usage (useTooltip)</h3>
      <div class="demo-controls">
        <button @click="composableTooltip.show()" class="control-button">
          Show
        </button>
        <button @click="composableTooltip.hide()" class="control-button">
          Hide
        </button>
        <button @click="composableTooltip.toggle()" class="control-button">
          Toggle
        </button>
      </div>
      <div
        ref="composableTarget"
        class="demo-target"
        :class="{ 'demo-target--active': composableTooltip.isVisible.value }"
      >
        Programmatically controlled tooltip
      </div>
    </div>

    <!-- Accessibility demonstration -->
    <div class="demo-section">
      <h3>Accessibility Features</h3>
      <p class="demo-note">
        Try navigating with Tab key, pressing Escape, or using a screen reader
      </p>
      <div class="demo-grid">
        <button
          v-tooltip="'Navigate here with Tab key for immediate display'"
          class="demo-button"
        >
          Tab Navigation
        </button>

        <a
          href="#"
          @click.prevent
          v-tooltip="{
            content: 'Links with tooltips are fully accessible',
            position: 'bottom'
          }"
          class="demo-link"
        >
          Accessible Link
        </a>

        <input
          type="text"
          placeholder="Focus me"
          v-tooltip="{
            content: 'Form inputs work great with tooltips',
            position: 'top',
            trigger: 'focus'
          }"
          class="demo-input"
        />
      </div>
    </div>

    <!-- Performance test -->
    <div class="demo-section">
      <h3>Performance Test</h3>
      <p class="demo-note">
        Multiple tooltips with automatic position adjustment
      </p>
      <div class="performance-grid">
        <div
          v-for="i in 20"
          :key="i"
          v-tooltip="`Performance tooltip ${i} - position adjusts automatically`"
          class="performance-item"
        >
          Item {{ i }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useTooltip } from '../composables/useTooltip'

// Reactive state
const tooltipEnabled = ref(true)

const longTooltipContent = `This is a very long tooltip content that demonstrates how the tooltip component handles text wrapping and maximum width constraints. It should wrap properly within the specified width limits and remain readable even with lengthy descriptions. The tooltip system automatically handles overflow and positioning to ensure the best user experience.`

// Composable usage example
const composableTarget = ref<HTMLElement>()
const composableTooltip = useTooltip(composableTarget, {
  content: 'This tooltip is controlled programmatically using the useTooltip composable',
  position: 'top'
})
</script>

<style scoped>
.tooltip-demo {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
  font-family: system-ui, -apple-system, sans-serif;
}

.demo-section {
  margin-bottom: 3rem;
}

.demo-section h3 {
  margin-bottom: 1rem;
  color: #333;
  font-weight: 600;
}

.demo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.demo-button {
  padding: 0.75rem 1.5rem;
  border: 2px solid #007acc;
  background: white;
  color: #007acc;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.demo-button:hover {
  background: #007acc;
  color: white;
}

.demo-button--click {
  border-color: #ff6b35;
  color: #ff6b35;
}

.demo-button--click:hover {
  background: #ff6b35;
  color: white;
}

.demo-controls {
  margin-bottom: 1rem;
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.control-button {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: #f8f9fa;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
}

.control-button:hover {
  background: #e9ecef;
}

.demo-target {
  padding: 1rem;
  border: 2px dashed #ddd;
  border-radius: 8px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.demo-target--active {
  border-color: #007acc;
  background: #f0f8ff;
}

.demo-link {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  color: #007acc;
  text-decoration: none;
  border: 2px solid #007acc;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.demo-link:hover {
  background: #007acc;
  color: white;
}

.demo-input {
  padding: 0.75rem;
  border: 2px solid #ddd;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
}

.demo-input:focus {
  outline: none;
  border-color: #007acc;
}

.demo-note {
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: #f8f9fa;
  border-left: 4px solid #007acc;
  border-radius: 4px;
  font-style: italic;
  color: #666;
}

.performance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 0.5rem;
}

.performance-item {
  padding: 1rem 0.5rem;
  text-align: center;
  background: #f8f9fa;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.2s ease;
}

.performance-item:hover {
  background: #e9ecef;
}

/* Responsive design */
@media (max-width: 768px) {
  .tooltip-demo {
    padding: 1rem;
  }

  .demo-grid {
    grid-template-columns: 1fr;
  }

  .performance-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }

  .demo-controls {
    flex-direction: column;
    align-items: flex-start;
  }
}

/* High contrast mode support */
@media (prefers-contrast: high) {
  .demo-button,
  .demo-link,
  .demo-input {
    border-width: 3px;
  }
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}
</style>