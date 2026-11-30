<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { ProductCondition } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';

const conditions = ref<ProductCondition[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingCondition = ref<ProductCondition | null>(null);
const form = ref({ name: '', active: true });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const conditionToDelete = ref<ProductCondition | null>(null);

const columns = [
  { key: 'name', label: 'Condição' },
  { key: 'active', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadConditions() {
  loading.value = true;
  try {
    const res = await api.get('/product-conditions', { params: { search: search.value || undefined } });
    conditions.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar condições:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingCondition.value = null;
  form.value = { name: '', active: true };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(condition: ProductCondition) {
  editingCondition.value = condition;
  form.value = { name: condition.name, active: condition.active };
  modalError.value = '';
  showModal.value = true;
}

async function saveCondition() {
  if (!form.value.name.trim()) {
    modalError.value = 'Nome da condição é obrigatório.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    if (editingCondition.value) {
      await api.put(`/product-conditions/${editingCondition.value.id}`, form.value);
    } else {
      await api.post('/product-conditions', form.value);
    }
    showModal.value = false;
    loadConditions();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar condição.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(condition: ProductCondition) {
  conditionToDelete.value = condition;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!conditionToDelete.value) return;
  try {
    await api.delete(`/product-conditions/${conditionToDelete.value.id}`);
    showDeleteDialog.value = false;
    conditionToDelete.value = null;
    loadConditions();
  } catch (err) {
    console.error('Erro ao excluir condição:', err);
  }
}

onMounted(loadConditions);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Cadastros</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Condições de Conservação</h1>
        <p class="text-sm text-slate-500">Graduações de estado físico para celulares novos e seminovos.</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Nova Condição
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar condições..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadConditions"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="conditions"
      :loading="loading"
      empty-message="Nenhuma condição cadastrada."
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
      :title="editingCondition ? 'Editar Condição' : 'Nova Condição'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome da Condição *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: Seminovo Excelente (Grau A)"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.active" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Condição Ativa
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
          @click="saveCondition"
        >
          {{ saving ? 'Salvando...' : 'Salvar' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Condição"
      :message="`Tem certeza que deseja excluir a condição '${conditionToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
