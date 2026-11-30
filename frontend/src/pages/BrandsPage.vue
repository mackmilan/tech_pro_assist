<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { Brand } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';

const brands = ref<Brand[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingBrand = ref<Brand | null>(null);
const form = ref({ name: '', active: true });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const brandToDelete = ref<Brand | null>(null);

const columns = [
  { key: 'name', label: 'Nome da Marca' },
  { key: 'active', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadBrands() {
  loading.value = true;
  try {
    const res = await api.get('/brands', { params: { search: search.value || undefined } });
    brands.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar marcas:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingBrand.value = null;
  form.value = { name: '', active: true };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(brand: Brand) {
  editingBrand.value = brand;
  form.value = { name: brand.name, active: brand.active };
  modalError.value = '';
  showModal.value = true;
}

async function saveBrand() {
  if (!form.value.name.trim()) {
    modalError.value = 'Nome da marca é obrigatório.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    if (editingBrand.value) {
      await api.put(`/brands/${editingBrand.value.id}`, form.value);
    } else {
      await api.post('/brands', form.value);
    }
    showModal.value = false;
    loadBrands();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar marca.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(brand: Brand) {
  brandToDelete.value = brand;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!brandToDelete.value) return;
  try {
    await api.delete(`/brands/${brandToDelete.value.id}`);
    showDeleteDialog.value = false;
    brandToDelete.value = null;
    loadBrands();
  } catch (err) {
    console.error('Erro ao excluir marca:', err);
  }
}

onMounted(loadBrands);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Cadastros</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Marcas e Fabricantes</h1>
        <p class="text-sm text-slate-500">Fabricantes e parceiros de dispositivos e acessórios.</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Nova Marca
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar marcas..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadBrands"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="brands"
      :loading="loading"
      empty-message="Nenhuma marca cadastrada."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">{{ item.name }}</td>
        <td class="px-4 py-3">
          <span
            class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ item.active ? 'Ativo' : 'Inativo' }}
          </span>
        </td>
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
      :title="editingBrand ? 'Editar Marca' : 'Nova Marca'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome da Marca *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: Apple"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.active" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Marca Ativa
          </label>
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
          @click="saveBrand"
        >
          {{ saving ? 'Salvando...' : 'Salvar' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Marca"
      :message="`Tem certeza que deseja excluir a marca '${brandToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
