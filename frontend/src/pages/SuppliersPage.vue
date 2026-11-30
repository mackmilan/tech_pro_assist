<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { Supplier } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';

const suppliers = ref<Supplier[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingSupplier = ref<Supplier | null>(null);
const form = ref({ name: '', document: '', email: '', phone: '' });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const supplierToDelete = ref<Supplier | null>(null);

const columns = [
  { key: 'name', label: 'Fornecedor / Razão Social' },
  { key: 'document', label: 'CNPJ / CPF' },
  { key: 'email', label: 'E-mail' },
  { key: 'phone', label: 'Telefone' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadSuppliers() {
  loading.value = true;
  try {
    const res = await api.get('/suppliers', { params: { search: search.value || undefined } });
    suppliers.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar fornecedores:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingSupplier.value = null;
  form.value = { name: '', document: '', email: '', phone: '' };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(supplier: Supplier) {
  editingSupplier.value = supplier;
  form.value = {
    name: supplier.name,
    document: supplier.document || '',
    email: supplier.email || '',
    phone: supplier.phone || '',
  };
  modalError.value = '';
  showModal.value = true;
}

async function saveSupplier() {
  if (!form.value.name.trim()) {
    modalError.value = 'Nome do fornecedor é obrigatório.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    if (editingSupplier.value) {
      await api.put(`/suppliers/${editingSupplier.value.id}`, form.value);
    } else {
      await api.post('/suppliers', form.value);
    }
    showModal.value = false;
    loadSuppliers();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar fornecedor.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(supplier: Supplier) {
  supplierToDelete.value = supplier;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!supplierToDelete.value) return;
  try {
    await api.delete(`/suppliers/${supplierToDelete.value.id}`);
    showDeleteDialog.value = false;
    supplierToDelete.value = null;
    loadSuppliers();
  } catch (err) {
    console.error('Erro ao excluir fornecedor:', err);
  }
}

onMounted(loadSuppliers);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Cadastros</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Fornecedores</h1>
        <p class="text-sm text-slate-500">Distribuidores e parceiros de compra de aparelhos e peças.</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Novo Fornecedor
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar fornecedores por nome, CNPJ, e-mail..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadSuppliers"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="suppliers"
      :loading="loading"
      empty-message="Nenhum fornecedor cadastrado."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">{{ item.name }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ item.document || '—' }}</td>
        <td class="px-4 py-3 text-slate-600">{{ item.email || '—' }}</td>
        <td class="px-4 py-3 text-slate-600">{{ item.phone || '—' }}</td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <button
              type="button"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-900"
              @click="openEditModal(item)"
            >
              Editar
            </button>
            <span class="text-slate-300">|</span>
            <button
              type="button"
              class="text-xs font-semibold text-red-600 hover:text-red-900"
              @click="confirmDelete(item)"
            >
              Excluir
            </button>
          </div>
        </td>
      </template>
    </DataGrid>

    <Modal
      :show="showModal"
      :title="editingSupplier ? 'Editar Fornecedor' : 'Novo Fornecedor'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Razão Social / Nome Fantasia *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: Tech Mobile Distribuidora Ltda"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">CNPJ ou CPF</label>
          <input
            v-model="form.document"
            type="text"
            placeholder="00.000.000/0000-00"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700">E-mail</label>
            <input
              v-model="form.email"
              type="email"
              placeholder="contato@fornecedor.com"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Telefone / WhatsApp</label>
            <input
              v-model="form.phone"
              type="text"
              placeholder="(11) 98765-4321"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <button
          type="button"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          @click="showModal = false"
        >
          Cancelar
        </button>
        <button
          type="button"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          @click="saveSupplier"
        >
          {{ saving ? 'Salvando...' : 'Salvar' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Fornecedor"
      :message="`Tem certeza que deseja excluir o fornecedor '${supplierToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
