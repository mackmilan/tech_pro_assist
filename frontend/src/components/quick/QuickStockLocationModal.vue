<script setup lang="ts">
import { ref } from 'vue';
import Modal from '../Modal.vue';
import api from '../../api/client';
import type { StockLocation } from '../../types';

const props = defineProps<{
  show: boolean;
  branchId: string;
}>();

const emit = defineEmits<{
  close: [];
  created: [location: StockLocation];
}>();

const form = ref({
  name: '',
  code: '',
  type: 'storage',
});
const loading = ref(false);
const error = ref('');

async function save() {
  if (!form.value.name.trim() || !form.value.code.trim()) {
    error.value = 'Nome e código da localização são obrigatórios.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const res = await api.post('/stock-locations', {
      branch_id: props.branchId,
      ...form.value,
    });
    emit('created', res.data);
    form.value = { name: '', code: '', type: 'storage' };
    emit('close');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao criar localização de estoque.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Modal :show="show" title="Criar Localização de Estoque" max-width="md" @close="emit('close')">
    <div class="space-y-4">
      <div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</div>
      <div>
        <label class="block text-sm font-medium text-slate-700">Nome da Localização *</label>
        <input
          v-model="form.name"
          type="text"
          placeholder="Ex: Prateleira B - Sala 2"
          class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-medium text-slate-700">Código / Identificador *</label>
          <input
            v-model="form.code"
            type="text"
            placeholder="Ex: PRAT-B2"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Tipo</label>
          <select
            v-model="form.type"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="storage">Depósito / Estoque</option>
            <option value="showcase">Vitrine / Exposição</option>
            <option value="counter">Balcão de Atendimento</option>
            <option value="technical_bench">Bancada Técnica</option>
          </select>
        </div>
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
        {{ loading ? 'Salvando...' : 'Salvar Localização' }}
      </button>
    </template>
  </Modal>
</template>
