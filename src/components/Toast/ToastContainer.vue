<template>
  <Teleport to="body">
    <div
      class="toast-container"
      role="region"
      aria-label="Notifications"
    >
      <Toast
        v-for="toast in toasts"
        :key="toast.id"
        :id="toast.id"
        :message="toast.message"
        :type="toast.type"
        :on-dismiss="handleDismiss"
        :on-pause="handlePause"
      />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { toast as toastService } from '../../composables/useToast'
import Toast from './Toast.vue'

const { toasts, dismiss, pause } = toastService

function handleDismiss(id: string, method: string = 'manual') {
  dismiss(id, method)
}

function handlePause(id: string, method: string) {
  pause(id, method)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && toasts.value.length > 0) {
    // Dismiss the most recent toast
    const latestToast = toasts.value[toasts.value.length - 1]
    if (latestToast) {
      handleDismiss(latestToast.id, 'escape_key')
    }
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 16px;
  right: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 10000;
  pointer-events: none;
}

.toast-container > * {
  pointer-events: auto;
}

@media (max-width: 768px) {
  .toast-container {
    top: 8px;
    right: 8px;
    left: 8px;
    align-items: center;
  }
}

@media (max-width: 480px) {
  .toast-container {
    top: 4px;
    right: 4px;
    left: 4px;
  }
}
</style>