<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { Branch } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const branches = ref<Branch[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingBranch = ref<Branch | null>(null);
const form = ref({ name: '', code: '', document: '', active: true });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const branchToDelete = ref<Branch | null>(null);

const columns = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Nome da Filial' },
  { key: 'document', label: 'CNPJ / Documento' },
  { key: 'active', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadBranches() {
  loading.value = true;
  try {
    const res = await api.get('/branches', { params: { search: search.value || undefined } });
    branches.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar filiais:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingBranch.value = null;
  form.value = { name: '', code: '', document: '', active: true };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(branch: Branch) {
  editingBranch.value = branch;
  form.value = {
    name: branch.name,
    code: branch.code,
    document: branch.document || '',
    active: branch.active,
  };
  modalError.value = '';
  showModal.value = true;
}

async function saveBranch() {
  if (!form.value.name.trim() || !form.value.code.trim()) {
    modalError.value = 'Nome e código da filial são obrigatórios.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    if (editingBranch.value) {
      await api.put(`/branches/${editingBranch.value.id}`, form.value);
    } else {
      await api.post('/branches', form.value);
    }
    showModal.value = false;
    await loadBranches();
    await authStore.loadBranches();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar filial.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(branch: Branch) {
  branchToDelete.value = branch;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!branchToDelete.value) return;
  try {
    await api.delete(`/branches/${branchToDelete.value.id}`);
    showDeleteDialog.value = false;
    branchToDelete.value = null;
    await loadBranches();
    await authStore.loadBranches();
  } catch (err) {
    console.error('Erro ao excluir filial:', err);
  }
}

onMounted(loadBranches);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">Configurações</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Filiais & Unidades</h1>
        <p class="text-sm text-slate-500">Gestão de filiais para controle de estoque multi-loja e transferências.</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Nova Filial
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar filiais por nome, código ou CNPJ..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadBranches"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="branches"
      :loading="loading"
      empty-message="Nenhuma filial cadastrada."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900">{{ item.code }}</td>
        <td class="px-4 py-3 font-semibold text-slate-800">{{ item.name }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ item.document || '—' }}</td>
        <td class="px-4 py-3">
          <span
            class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ item.active ? 'Ativa' : 'Inativa' }}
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
      :title="editingBranch ? 'Editar Filial' : 'Nova Filial'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome da Filial *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: Filial Shopping Norte"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700">Código / Sigla *</label>
            <input
              v-model="form.code"
              type="text"
              required
              placeholder="Ex: SHOP-N"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">CNPJ</label>
            <input
              v-model="form.document"
              type="text"
              placeholder="00.000.000/0000-00"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
        <div>
          <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.active" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Filial Ativa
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
          @click="saveBranch"
        >
          {{ saving ? 'Salvando...' : 'Salvar Filial' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Filial"
      :message="`Tem certeza que deseja excluir a filial '${branchToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
