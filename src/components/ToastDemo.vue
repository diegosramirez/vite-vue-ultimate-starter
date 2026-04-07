<template>
  <div class="toast-demo">
    <h2>Toast Notification Demo</h2>
    <p>Try out the different toast notification types:</p>

    <div class="demo-buttons">
      <button
        type="button"
        class="demo-button demo-button--success"
        @click="showSuccess"
      >
        Success Toast
      </button>

      <button
        type="button"
        class="demo-button demo-button--error"
        @click="showError"
      >
        Error Toast
      </button>

      <button
        type="button"
        class="demo-button demo-button--warning"
        @click="showWarning"
      >
        Warning Toast
      </button>

      <button
        type="button"
        class="demo-button demo-button--info"
        @click="showInfo"
      >
        Info Toast
      </button>

      <button
        type="button"
        class="demo-button demo-button--persistent"
        @click="showPersistent"
      >
        Persistent Toast
      </button>

      <button
        type="button"
        class="demo-button demo-button--multiple"
        @click="showMultiple"
      >
        Multiple Toasts
      </button>

      <button
        type="button"
        class="demo-button demo-button--duplicate"
        @click="showDuplicate"
      >
        Duplicate Toast (debounced)
      </button>

      <button
        type="button"
        class="demo-button demo-button--dismiss"
        @click="dismissAll"
      >
        Dismiss All
      </button>
    </div>

    <div class="demo-info">
      <h3>Features:</h3>
      <ul>
        <li>✅ Auto-dismiss after 5 seconds (except persistent toasts)</li>
        <li>✅ Manual dismiss with close button or Escape key</li>
        <li>✅ Duplicate message prevention (500ms debounce)</li>
        <li>✅ Maximum 5 toasts visible at once</li>
        <li>✅ Screen reader accessible with ARIA live regions</li>
        <li>✅ Responsive design (full-width on mobile)</li>
        <li>✅ Reduced motion support</li>
        <li>✅ Smart stacking with smooth animations</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useToast } from '@/composables/useToast'

const toast = useToast()

const showSuccess = () => {
  toast.success('Operation completed successfully! Your changes have been saved.')
}

const showError = () => {
  toast.error('An error occurred while processing your request. Please try again.')
}

const showWarning = () => {
  toast.warning('Your session will expire in 5 minutes. Please save your work.')
}

const showInfo = () => {
  toast.info('New features are available! Check out the latest updates in settings.')
}

const showPersistent = () => {
  toast.success('This toast will stay until you dismiss it manually.', { persistent: true })
}

const showMultiple = () => {
  toast.success('First toast message')
  setTimeout(() => toast.error('Second toast message'), 100)
  setTimeout(() => toast.warning('Third toast message'), 200)
  setTimeout(() => toast.info('Fourth toast message'), 300)
}

const showDuplicate = () => {
  toast.info('This message will be debounced if clicked rapidly')
}

const dismissAll = () => {
  toast.dismissAll()
}
</script>

<style scoped>
.toast-demo {
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem;
}

.toast-demo h2 {
  color: var(--color-heading);
  margin-bottom: 1rem;
}

.toast-demo p {
  color: var(--color-text);
  margin-bottom: 2rem;
}

.demo-buttons {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 3rem;
}

.demo-button {
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.demo-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.demo-button:focus {
  outline: none;
  box-shadow: 0 0 0 2px #3b82f6;
}

.demo-button:active {
  transform: translateY(0);
}

.demo-button--success {
  background-color: #16a34a;
  color: white;
}

.demo-button--success:hover {
  background-color: #15803d;
}

.demo-button--error {
  background-color: #dc2626;
  color: white;
}

.demo-button--error:hover {
  background-color: #b91c1c;
}

.demo-button--warning {
  background-color: #ca8a04;
  color: white;
}

.demo-button--warning:hover {
  background-color: #a16207;
}

.demo-button--info {
  background-color: #2563eb;
  color: white;
}

.demo-button--info:hover {
  background-color: #1d4ed8;
}

.demo-button--persistent {
  background-color: #7c3aed;
  color: white;
}

.demo-button--persistent:hover {
  background-color: #6d28d9;
}

.demo-button--multiple {
  background-color: #059669;
  color: white;
}

.demo-button--multiple:hover {
  background-color: #047857;
}

.demo-button--duplicate {
  background-color: #0891b2;
  color: white;
}

.demo-button--duplicate:hover {
  background-color: #0e7490;
}

.demo-button--dismiss {
  background-color: #64748b;
  color: white;
}

.demo-button--dismiss:hover {
  background-color: #475569;
}

.demo-info {
  background-color: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
}

.demo-info h3 {
  color: var(--color-heading);
  margin-bottom: 1rem;
}

.demo-info ul {
  color: var(--color-text);
  line-height: 1.6;
}

.demo-info li {
  margin-bottom: 0.5rem;
}

/* Mobile responsive */
@media (max-width: 767px) {
  .toast-demo {
    padding: 1rem;
  }

  .demo-buttons {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }

  .demo-button {
    padding: 14px 16px;
    font-size: 16px;
  }
}
</style>