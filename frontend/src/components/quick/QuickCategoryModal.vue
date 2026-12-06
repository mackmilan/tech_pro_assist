<script setup lang="ts">
import { ref } from 'vue';
import Modal from '../Modal.vue';
import api from '../../api/client';
import type { Category } from '../../types';

defineProps<{
  show: boolean;
}>();

const emit = defineEmits<{
  close: [];
  created: [category: Category];
}>();

const name = ref('');
const loading = ref(false);
const error = ref('');

async function save() {
  if (!name.value.trim()) {
    error.value = 'Category name is required.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const res = await api.post('/categories', { name: name.value.trim() });
    emit('created', res.data);
    name.value = '';
    emit('close');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to create category.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Modal :show="show" title="Create New Category" max-width="md" @close="emit('close')">
    <div class="space-y-4">
      <div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</div>
      <div>
        <label class="block text-sm font-medium text-slate-700">Category Name *</label>
        <input
          v-model="name"
          type="text"
          placeholder="e.g. Cables and Connectors"
          class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          @keydown.enter.prevent="save"
        />
      </div>
    </div>
    <template #footer>
      <button
        type="button"
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        @click="emit('close')"
      >
        Cancel
      </button>
      <button
        type="button"
        :disabled="loading"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        @click="save"
      >
        {{ loading ? 'Saving...' : 'Save Category' }}
      </button>
    </template>
  </Modal>
</template>
