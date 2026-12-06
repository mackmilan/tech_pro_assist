<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import type { PurchaseOrder, Supplier } from '../types';
import DataGrid from '../components/DataGrid.vue';
import SearchableCombobox from '../components/SearchableCombobox.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const orders = ref<PurchaseOrder[]>([]);
const suppliers = ref<Supplier[]>([]);

const search = ref('');
const selectedSupplier = ref<string | null>(null);
const selectedStatus = ref<string | null>(null);

const loading = ref(true);
const page = ref(1);
const perPage = ref(15);
const total = ref(0);

const showCancelDialog = ref(false);
const orderToCancel = ref<PurchaseOrder | null>(null);

const columns = [
  { key: 'number', label: 'Number' },
  { key: 'supplier', label: 'Supplier' },
  { key: 'orderDate', label: 'Order Date' },
  { key: 'total', label: 'Total (R$)' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
];

async function loadSuppliers() {
  try {
    const res = await api.get('/suppliers');
    suppliers.value = res.data.data || [];
  } catch (err) {
    console.error(err);
  }
}

async function loadOrders() {
  loading.value = true;
  try {
    const res = await api.get('/purchase-orders', {
      params: {
        page: page.value,
        per_page: perPage.value,
        branch_id: authStore.activeBranch?.id || undefined,
        supplier_id: selectedSupplier.value || undefined,
        status: selectedStatus.value || undefined,
        search: search.value || undefined,
      },
    });
    orders.value = res.data.data || [];
    total.value = res.data.total || 0;
  } catch (err) {
    console.error('Failed to load purchase orders:', err);
  } finally {
    loading.value = false;
  }
}

function handlePageChange(newPage: number) {
  page.value = newPage;
  loadOrders();
}

async function approveOrder(order: PurchaseOrder) {
  try {
    await api.post(`/purchase-orders/${order.id}/approve`);
    loadOrders();
  } catch (err: any) {
    alert(err.response?.data?.message || 'Failed to approve purchase order.');
  }
}

function confirmCancel(order: PurchaseOrder) {
  orderToCancel.value = order;
  showCancelDialog.value = true;
}

async function executeCancel() {
  if (!orderToCancel.value) return;
  try {
    await api.post(`/purchase-orders/${orderToCancel.value.id}/cancel`);
    showCancelDialog.value = false;
    orderToCancel.value = null;
    loadOrders();
  } catch (err: any) {
    alert(err.response?.data?.message || 'Failed to cancel purchase order.');
  }
}

function formatCurrency(val?: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL' }).format(val || 0);
}

function statusBadge(status: string) {
  switch (status) {
    case 'draft':
      return { label: 'Draft', class: 'bg-slate-100 text-slate-700' };
    case 'approved':
      return { label: 'Approved / Awaiting Receipt', class: 'bg-blue-50 text-blue-700' };
    case 'received':
      return { label: 'Received into Stock', class: 'bg-emerald-50 text-emerald-700 font-bold' };
    case 'cancelled':
      return { label: 'Cancelled', class: 'bg-red-50 text-red-700' };
    default:
      return { label: status, class: 'bg-slate-100 text-slate-700' };
  }
}

onMounted(async () => {
  await loadSuppliers();
  await loadOrders();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Purchasing</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Purchase Orders</h1>
        <p class="text-sm text-slate-500">Manage supplier purchases and receive items with IMEI verification.</p>
      </div>
      <RouterLink
        to="/erp/purchase-orders/new"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
      >
        + New Purchase Order
      </RouterLink>
    </div>

    <!-- Filters Bar -->
    <div class="grid gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Search by order number or supplier</label>
        <input
          v-model="search"
          type="text"
          placeholder="e.g. PC-2026..."
          class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          @input="page = 1; loadOrders()"
        />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Supplier</label>
        <SearchableCombobox
          v-model="selectedSupplier"
          :options="[{ value: '', label: 'All suppliers' }, ...suppliers.map(s => ({ value: s.id, label: s.name }))]"
          placeholder="All suppliers"
          @update:model-value="page = 1; loadOrders()"
        />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Status</label>
        <SearchableCombobox
          v-model="selectedStatus"
          :options="[
            { value: '', label: 'All statuses' },
            { value: 'draft', label: 'Draft' },
            { value: 'approved', label: 'Approved' },
            { value: 'received', label: 'Received' },
            { value: 'cancelled', label: 'Cancelled' },
          ]"
          placeholder="All statuses"
          @update:model-value="page = 1; loadOrders()"
        />
      </div>
    </div>

    <!-- Table -->
    <DataGrid
      :columns="columns"
      :items="orders"
      :loading="loading"
      :total="total"
      :page="page"
      :per-page="perPage"
      empty-message="No purchase orders found."
      @page-change="handlePageChange"
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900">{{ item.number }}</td>
        <td class="px-4 py-3 font-medium text-slate-800">{{ item.supplier?.name || '—' }}</td>
        <td class="px-4 py-3 text-slate-600 text-xs">{{ item.orderDate }}</td>
        <td class="px-4 py-3 font-semibold text-slate-900">{{ formatCurrency(item.total) }}</td>
        <td class="px-4 py-3">
          <span class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold" :class="statusBadge(item.status).class">
            {{ statusBadge(item.status).label }}
          </span>
        </td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <!-- If Draft -->
            <template v-if="item.status === 'draft'">
              <button
                type="button"
                class="rounded bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                @click="approveOrder(item)"
              >
                Approve
              </button>
              <RouterLink
                :to="`/erp/purchase-orders/${item.id}/edit`"
                class="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Edit
              </RouterLink>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="confirmCancel(item)"
              >
                Cancel
              </button>
            </template>

            <!-- If Approved -->
            <template v-else-if="item.status === 'approved'">
              <RouterLink
                :to="`/erp/purchase-orders/${item.id}/receive`"
                class="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700"
              >
                Receive Goods
              </RouterLink>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="confirmCancel(item)"
              >
                Cancel
              </button>
            </template>

            <!-- If Received or Cancelled -->
            <template v-else>
              <RouterLink
                :to="`/erp/purchase-orders/${item.id}/edit`"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-900"
              >
                View
              </RouterLink>
            </template>
          </div>
        </td>
      </template>
    </DataGrid>

    <ConfirmationDialog
      :show="showCancelDialog"
      title="Cancel Purchase Order"
      :message="`Are you sure you want to cancel purchase order ${orderToCancel?.number}?`"
      confirm-label="Yes, Cancel"
      danger
      @confirm="executeCancel"
      @cancel="showCancelDialog = false"
    />
  </div>
</template>
