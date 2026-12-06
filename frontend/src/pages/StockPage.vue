<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import DataGrid from '../components/DataGrid.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const stockItems = ref<any[]>([]);
const search = ref('');
const loading = ref(true);
const page = ref(1);
const perPage = ref(15);
const total = ref(0);

const columns = [
  { key: 'sku', label: 'SKU / Code' },
  { key: 'product', label: 'Product' },
  { key: 'category', label: 'Category' },
  { key: 'quantity', label: 'Available Balance' },
  { key: 'unitCount', label: 'Units with IMEI' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
];

async function loadStock() {
  if (!authStore.activeBranch?.id) return;
  loading.value = true;
  try {
    const res = await api.get('/stock/balance', {
      params: {
        branch_id: authStore.activeBranch.id,
        search: search.value || undefined,
        page: page.value,
        per_page: perPage.value,
      },
    });
    stockItems.value = res.data.data || [];
    total.value = res.data.total || 0;
  } catch (err) {
    console.error('Failed to load stock:', err);
  } finally {
    loading.value = false;
  }
}

function handlePageChange(newPage: number) {
  page.value = newPage;
  loadStock();
}

watch(() => authStore.activeBranch?.id, loadStock);

onMounted(loadStock);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Inventory</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Stock by Branch</h1>
        <p class="text-sm text-slate-500">
          Real-time stock balances at
          <strong class="text-indigo-700">{{ authStore.activeBranch?.name }}</strong>.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <RouterLink
          to="/erp/inventory"
          class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Inventory Audit
        </RouterLink>
        <RouterLink
          to="/erp/stock/entry"
          class="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        >
          + New Entry (Stock In/Adjustment)
        </RouterLink>
      </div>
    </div>

    <!-- Search input -->
    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Search stock by product or SKU..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="page = 1; loadStock()"
      />
    </div>

    <!-- Stock DataGrid -->
    <DataGrid
      :columns="columns"
      :items="stockItems"
      :loading="loading"
      :total="total"
      :page="page"
      :per-page="perPage"
      empty-message="No stock items recorded for this branch."
      @page-change="handlePageChange"
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
          {{ item.product?.sku || '—' }}
        </td>
        <td class="px-4 py-3">
          <p class="font-medium text-slate-900">{{ item.product?.name }}</p>
          <span v-if="item.product?.barcode" class="text-xs text-slate-400 font-mono">
            EAN: {{ item.product.barcode }}
          </span>
        </td>
        <td class="px-4 py-3 text-slate-600 text-xs">{{ item.product?.category?.name || '—' }}</td>
        <td class="px-4 py-3">
          <span
            class="inline-flex rounded-full px-2.5 py-1 text-xs font-bold"
            :class="item.quantity > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'"
          >
            {{ item.quantity }} units
          </span>
        </td>
        <td class="px-4 py-3 text-xs text-slate-600">
          <span v-if="item.units?.length > 0" class="rounded bg-purple-50 px-2 py-0.5 text-purple-700 font-semibold">
            {{ item.units.length }} devices
          </span>
          <span v-else class="text-slate-400">—</span>
        </td>
        <td class="px-4 py-3 text-right">
          <RouterLink
            :to="`/erp/stock/entry?product_id=${item.productId}`"
            class="text-xs font-semibold text-indigo-600 hover:text-indigo-900"
          >
            Adjust Balance →
          </RouterLink>
        </td>
      </template>
    </DataGrid>
  </div>
</template>
