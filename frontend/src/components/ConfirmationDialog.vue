<script setup lang="ts">
import Modal from './Modal.vue';

defineProps<{
  show: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}>();

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();
</script>

<template>
  <Modal :show="show" :title="title" max-width="md" @close="emit('cancel')">
    <p class="text-sm text-slate-600">{{ message }}</p>

    <template #footer>
      <button
        type="button"
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        @click="emit('cancel')"
      >
        {{ cancelLabel || 'Cancelar' }}
      </button>
      <button
        type="button"
        class="rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors"
        :class="danger ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'"
        @click="emit('confirm')"
      >
        {{ confirmLabel || 'Confirmar' }}
      </button>
    </template>
  </Modal>
</template>
