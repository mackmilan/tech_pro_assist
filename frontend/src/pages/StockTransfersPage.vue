<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import type { StockTransfer } from '../types';
import DataGrid from '../components/DataGrid.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const transfers = ref<StockTransfer[]>([]);
const search = ref('');
const loading = ref(true);
const page = ref(1);
const perPage = ref(15);
const total = ref(0);

const showActionDialog = ref(false);
const actionType = ref<'send' | 'receive' | 'cancel'>('send');
const activeTransfer = ref<StockTransfer | null>(null);

const columns = [
  { key: 'number', label: 'Number' },
  { key: 'fromBranch', label: 'Source' },
  { key: 'toBranch', label: 'Destination' },
  { key: 'transferDate', label: 'Transfer Date' },
  { key: 'itemCount', label: 'Item Count' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
];

async function loadTransfers() {
  loading.value = true;
  try {
    const res = await api.get('/stock-transfers', {
      params: {
        page: page.value,
        per_page: perPage.value,
        search: search.value || undefined,
      },
    });
    transfers.value = res.data.data || [];
    total.value = res.data.total || 0;
  } catch (err) {
    console.error('Failed to load transfers:', err);
  } finally {
    loading.value = false;
  }
}

function handlePageChange(newPage: number) {
  page.value = newPage;
  loadTransfers();
}

function promptAction(transfer: StockTransfer, action: 'send' | 'receive' | 'cancel') {
  activeTransfer.value = transfer;
  actionType.value = action;
  showActionDialog.value = true;
}

async function executeAction() {
  if (!activeTransfer.value) return;
  try {
    if (actionType.value === 'send') {
      await api.post(`/stock-transfers/${activeTransfer.value.id}/send`);
    } else if (actionType.value === 'receive') {
      await api.post(`/stock-transfers/${activeTransfer.value.id}/receive`);
    } else if (actionType.value === 'cancel') {
      await api.post(`/stock-transfers/${activeTransfer.value.id}/cancel`);
    }
    showActionDialog.value = false;
    activeTransfer.value = null;
    loadTransfers();
  } catch (err: any) {
    alert(err.response?.data?.message || 'Failed to process transfer action.');
  }
}

function statusBadge(status: string) {
  switch (status) {
    case 'pending':
      return { label: 'Pending (Awaiting Dispatch)', class: 'bg-amber-50 text-amber-700' };
    case 'in_transit':
      return { label: 'In Transit 🚚', class: 'bg-blue-50 text-blue-700 font-bold' };
    case 'completed':
      return { label: 'Completed ✅', class: 'bg-emerald-50 text-emerald-700 font-bold' };
    case 'cancelled':
      return { label: 'Cancelled', class: 'bg-red-50 text-red-700' };
    default:
      return { label: status, class: 'bg-slate-100 text-slate-700' };
  }
}

onMounted(loadTransfers);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Inventory</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Transfers Between Branches</h1>
        <p class="text-sm text-slate-500">
          Ship products and devices with tracking for dispatch, transit, and destination verification.
        </p>
      </div>
      <RouterLink
        to="/erp/stock-transfers/new"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
      >
        + New Transfer
      </RouterLink>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Search transfers by number or product..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="page = 1; loadTransfers()"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="transfers"
      :loading="loading"
      :total="total"
      :page="page"
      :per-page="perPage"
      empty-message="No transfers found."
      @page-change="handlePageChange"
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900">{{ item.number }}</td>
        <td class="px-4 py-3 font-medium text-slate-800">{{ item.fromBranch?.name || '—' }}</td>
        <td class="px-4 py-3 font-medium text-slate-800">{{ item.toBranch?.name || '—' }}</td>
        <td class="px-4 py-3 text-slate-600 text-xs">{{ item.transferDate }}</td>
        <td class="px-4 py-3 text-xs text-slate-700 font-semibold">{{ item.items?.length || 0 }} item(s)</td>
        <td class="px-4 py-3">
          <span class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="statusBadge(item.status).class">
            {{ statusBadge(item.status).label }}
          </span>
        </td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <!-- If Pending -->
            <template v-if="item.status === 'pending'">
              <button
                type="button"
                class="rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700"
                @click="promptAction(item, 'send')"
              >
                Dispatch
              </button>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="promptAction(item, 'cancel')"
              >
                Cancel
              </button>
            </template>

            <!-- If In Transit -->
            <template v-else-if="item.status === 'in_transit'">
              <button
                type="button"
                class="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700"
                @click="promptAction(item, 'receive')"
              >
                Receive at Destination
              </button>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="promptAction(item, 'cancel')"
              >
                Cancel
              </button>
            </template>

            <!-- Completed or Cancelled -->
            <template v-else>
              <span class="text-xs text-slate-400 font-medium">Completed</span>
            </template>
          </div>
        </td>
      </template>
    </DataGrid>

    <ConfirmationDialog
      :show="showActionDialog"
      :title="actionType === 'send' ? 'Dispatch Transfer' : (actionType === 'receive' ? 'Receive Transfer' : 'Cancel Transfer')"
      :message="actionType === 'send'
        ? `Confirm dispatch of transfer ${activeTransfer?.number}? Stock will be deducted from the source branch.`
        : (actionType === 'receive'
          ? `Confirm receipt of transfer ${activeTransfer?.number}? Stock will be added to the destination branch.`
          : `Are you sure you want to cancel transfer ${activeTransfer?.number}? If it is already in transit, the source stock will be restored.`)"
      :confirm-label="actionType === 'send' ? 'Yes, Dispatch' : (actionType === 'receive' ? 'Yes, Receive' : 'Yes, Cancel')"
      :danger="actionType === 'cancel'"
      @confirm="executeAction"
      @cancel="showActionDialog = false"
    />
  </div>
</template>
