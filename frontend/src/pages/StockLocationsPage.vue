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
  { key: 'code', label: 'Code' },
  { key: 'name', label: 'Location Name' },
  { key: 'type', label: 'Type' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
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
    console.error('Failed to load locations:', err);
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
    modalError.value = 'Location name and code are required.';
    return;
  }
  if (!authStore.activeBranch?.id) {
    modalError.value = 'No branch selected.';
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
    modalError.value = err.response?.data?.message || 'Failed to save location.';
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
    console.error('Failed to delete location:', err);
  }
}

function typeLabel(type: string) {
  switch (type) {
    case 'storage':
      return { label: 'Warehouse / Storage', class: 'bg-indigo-50 text-indigo-700' };
    case 'showcase':
      return { label: 'Showcase / Store', class: 'bg-emerald-50 text-emerald-700' };
    case 'counter':
      return { label: 'Service Counter', class: 'bg-amber-50 text-amber-700' };
    case 'technical_bench':
      return { label: 'Repair Bench', class: 'bg-purple-50 text-purple-700' };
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
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Inventory</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Physical Stock Locations</h1>
        <p class="text-sm text-slate-500">
          Warehouses, aisles, showcases, and service benches at
          <strong class="text-slate-800">{{ authStore.activeBranch?.name }}</strong>.
        </p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + New Location
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Search locations by name or code..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadLocations"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="locations"
      :loading="loading"
      empty-message="No locations found for this branch."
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
              Edit
            </button>
            <span class="text-slate-300">|</span>
            <button
              type="button"
              class="text-xs font-semibold text-red-600 hover:text-red-900"
              @click="confirmDelete(item)"
            >
              Delete
            </button>
          </div>
        </td>
      </template>
    </DataGrid>

    <Modal
      :show="showModal"
      :title="editingLocation ? 'Edit Location' : 'New Stock Location'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Location Name *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="e.g. Upper Parts Cabinet"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700">Code / Abbreviation *</label>
            <input
              v-model="form.code"
              type="text"
              required
              placeholder="e.g. ARM-01"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Location Type</label>
            <select
              v-model="form.type"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="storage">Main Warehouse</option>
              <option value="showcase">Showcase / Counter</option>
              <option value="counter">Sales Counter</option>
              <option value="technical_bench">Repair Bench</option>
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
          Cancel
        </button>
        <button
          type="button"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          @click="saveLocation"
        >
          {{ saving ? 'Saving...' : 'Save Location' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Delete Location"
      :message="`Are you sure you want to delete location '${locationToDelete?.name}'?`"
      confirm-label="Yes, Delete"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
