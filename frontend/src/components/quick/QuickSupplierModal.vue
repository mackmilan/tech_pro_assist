<script setup lang="ts">
import { ref } from 'vue';
import Modal from '../Modal.vue';
import api from '../../api/client';
import type { Supplier } from '../../types';

defineProps<{
  show: boolean;
}>();

const emit = defineEmits<{
  close: [];
  created: [supplier: Supplier];
}>();

const form = ref({
  name: '',
  document: '',
  email: '',
  phone: '',
});
const loading = ref(false);
const error = ref('');

async function save() {
  if (!form.value.name.trim()) {
    error.value = 'Nome do fornecedor é obrigatório.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const res = await api.post('/suppliers', form.value);
    emit('created', res.data);
    form.value = { name: '', document: '', email: '', phone: '' };
    emit('close');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao criar fornecedor.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Modal :show="show" title="Criar Novo Fornecedor" max-width="md" @close="emit('close')">
    <div class="space-y-4">
      <div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</div>
      <div>
        <label class="block text-sm font-medium text-slate-700">Nome / Razão Social *</label>
        <input
          v-model="form.name"
          type="text"
          placeholder="Ex: Prime Distribuidora"
          class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700">CNPJ / CPF</label>
        <input
          v-model="form.document"
          type="text"
          placeholder="00.000.000/0000-00"
          class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-medium text-slate-700">E-mail</label>
          <input
            v-model="form.email"
            type="email"
            placeholder="vendas@fornecedor.com"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Telefone</label>
          <input
            v-model="form.phone"
            type="text"
            placeholder="(11) 99999-9999"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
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
        {{ loading ? 'Salvando...' : 'Salvar Fornecedor' }}
      </button>
    </template>
  </Modal>
</template>
