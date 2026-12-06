<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import type { ProductFiscalAttribute } from '../types';
import DataGrid from '../components/DataGrid.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';

const fiscalAttributes = ref<ProductFiscalAttribute[]>([]);
const search = ref('');
const loading = ref(true);

const showDeleteDialog = ref(false);
const itemToDelete = ref<ProductFiscalAttribute | null>(null);

const columns = [
  { key: 'target', label: 'Applies To (Product / Category)' },
  { key: 'ncm', label: 'NCM' },
  { key: 'cest', label: 'CEST' },
  { key: 'cfop', label: 'CFOP' },
  { key: 'icmsCst', label: 'CST ICMS' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
];

async function loadData() {
  loading.value = true;
  try {
    const res = await api.get('/product-fiscal-attributes', { params: { search: search.value || undefined } });
    fiscalAttributes.value = res.data.data || [];
  } catch (err) {
    console.error('Failed to load tax settings:', err);
  } finally {
    loading.value = false;
  }
}

function confirmDelete(item: ProductFiscalAttribute) {
  itemToDelete.value = item;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!itemToDelete.value) return;
  try {
    await api.delete(`/product-fiscal-attributes/${itemToDelete.value.id}`);
    showDeleteDialog.value = false;
    itemToDelete.value = null;
    loadData();
  } catch (err) {
    console.error('Failed to delete tax attribute:', err);
  }
}

onMounted(loadData);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Tax</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Product Tax Attributes</h1>
        <p class="text-sm text-slate-500">Default tax settings by product or category for invoicing.</p>
      </div>
      <RouterLink
        to="/erp/product-fiscal-attributes/new"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
      >
        + New Tax Setting
      </RouterLink>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Search by product, category, or NCM..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadData"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="fiscalAttributes"
      :loading="loading"
      empty-message="No tax settings found."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">
          <span v-if="item.product" class="text-indigo-700">📦 Product: {{ item.product.name }}</span>
          <span v-else-if="item.category" class="text-purple-700">🏷️ Category: {{ item.category.name }}</span>
          <span v-else class="text-slate-500">General</span>
        </td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.ncm || '—' }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.cest || '—' }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.cfop || '—' }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.icmsCst || '—' }}</td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <RouterLink
              :to="`/erp/product-fiscal-attributes/${item.id}/edit`"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-900"
            >
              Edit
            </RouterLink>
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

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Delete Tax Setting"
      message="Are you sure you want to remove this tax rule?"
      confirm-label="Yes, Delete"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
