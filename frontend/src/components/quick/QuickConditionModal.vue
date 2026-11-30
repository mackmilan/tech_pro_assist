<script setup lang="ts">
import { ref } from 'vue';
import Modal from '../Modal.vue';
import api from '../../api/client';
import type { ProductCondition } from '../../types';

defineProps<{
  show: boolean;
}>();

const emit = defineEmits<{
  close: [];
  created: [condition: ProductCondition];
}>();

const name = ref('');
const loading = ref(false);
const error = ref('');

async function save() {
  if (!name.value.trim()) {
    error.value = 'Nome da condição é obrigatório.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const res = await api.post('/product-conditions', { name: name.value.trim(), active: true });
    emit('created', res.data);
    name.value = '';
    emit('close');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao criar condição.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Modal :show="show" title="Criar Condição de Produto" max-width="md" @close="emit('close')">
    <div class="space-y-4">
      <div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</div>
      <div>
        <label class="block text-sm font-medium text-slate-700">Nome da Condição *</label>
        <input
          v-model="name"
          type="text"
          placeholder="Ex: Seminovo Grau A+"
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
        Cancelar
      </button>
      <button
        type="button"
        :disabled="loading"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        @click="save"
      >
        {{ loading ? 'Salvando...' : 'Salvar Condição' }}
      </button>
    </template>
  </Modal>
</template>
