<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import api from '../api/client';
import type { StockLocation } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const locations = ref<StockLocation[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingLocation = ref<StockLocation | null>(null);
const form = ref({ name: '', code: '', type: 'storage' });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const locationToDelete = ref<StockLocation | null>(null);

const columns = [
  { key: 'code', label: 'Código' },
  { key: 'name', label: 'Nome da Localização' },
  { key: 'type', label: 'Tipo' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadLocations() {
  if (!authStore.activeBranch?.id) return;
  loading.value = true;
  try {
    const res = await api.get('/stock-locations', {
      params: {
        branch_id: authStore.activeBranch.id,
        search: search.value || undefined,
      },
    });
    locations.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar localizações:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingLocation.value = null;
  form.value = { name: '', code: '', type: 'storage' };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(loc: StockLocation) {
  editingLocation.value = loc;
  form.value = { name: loc.name, code: loc.code, type: loc.type };
  modalError.value = '';
  showModal.value = true;
}

async function saveLocation() {
  if (!form.value.name.trim() || !form.value.code.trim()) {
    modalError.value = 'Nome e código da localização são obrigatórios.';
    return;
  }
  if (!authStore.activeBranch?.id) {
    modalError.value = 'Nenhuma filial selecionada.';
    return;
  }

  saving.value = true;
  modalError.value = '';

  try {
    if (editingLocation.value) {
      await api.put(`/stock-locations/${editingLocation.value.id}`, form.value);
    } else {
      await api.post('/stock-locations', {
        branch_id: authStore.activeBranch.id,
        ...form.value,
      });
    }
    showModal.value = false;
    loadLocations();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar localização.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(loc: StockLocation) {
  locationToDelete.value = loc;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!locationToDelete.value) return;
  try {
    await api.delete(`/stock-locations/${locationToDelete.value.id}`);
    showDeleteDialog.value = false;
    locationToDelete.value = null;
    loadLocations();
  } catch (err) {
    console.error('Erro ao excluir localização:', err);
  }
}

function typeLabel(type: string) {
  switch (type) {
    case 'storage':
      return { label: 'Depósito / Almoxarifado', class: 'bg-indigo-50 text-indigo-700' };
    case 'showcase':
      return { label: 'Vitrine / Loja', class: 'bg-emerald-50 text-emerald-700' };
    case 'counter':
      return { label: 'Balcão de Atendimento', class: 'bg-amber-50 text-amber-700' };
    case 'technical_bench':
      return { label: 'Bancada Técnica', class: 'bg-purple-50 text-purple-700' };
    default:
      return { label: type, class: 'bg-slate-100 text-slate-700' };
  }
}

watch(() => authStore.activeBranch?.id, loadLocations);

onMounted(loadLocations);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Estoque</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Localizações Físicas de Estoque</h1>
        <p class="text-sm text-slate-500">
          Depósitos, corredores, vitrines e bancadas técnicas na filial
          <strong class="text-slate-800">{{ authStore.activeBranch?.name }}</strong>.
        </p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Nova Localização
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar localizações por nome ou código..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadLocations"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="locations"
      :loading="loading"
      empty-message="Nenhuma localização cadastrada para esta filial."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900">{{ item.code }}</td>
        <td class="px-4 py-3 font-semibold text-slate-800">{{ item.name }}</td>
        <td class="px-4 py-3">
          <span class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium" :class="typeLabel(item.type).class">
            {{ typeLabel(item.type).label }}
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
      :title="editingLocation ? 'Editar Localização' : 'Nova Localização de Estoque'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome da Localização *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: Armário Superior de Peças"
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
              placeholder="Ex: ARM-01"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Tipo de Área</label>
            <select
              v-model="form.type"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="storage">Depósito Principal</option>
              <option value="showcase">Vitrine / Balcão</option>
              <option value="counter">Balcão de Vendas</option>
              <option value="technical_bench">Bancada Técnica</option>
            </select>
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
          @click="saveLocation"
        >
          {{ saving ? 'Salvando...' : 'Salvar Localização' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Localização"
      :message="`Tem certeza que deseja excluir a localização '${locationToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
