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
  { key: 'number', label: 'Número' },
  { key: 'fromBranch', label: 'Origem' },
  { key: 'toBranch', label: 'Destino' },
  { key: 'transferDate', label: 'Data Envio' },
  { key: 'itemCount', label: 'Qtd Itens' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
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
    console.error('Erro ao carregar transferências:', err);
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
    alert(err.response?.data?.message || 'Erro ao processar ação de transferência.');
  }
}

function statusBadge(status: string) {
  switch (status) {
    case 'pending':
      return { label: 'Pendente (Aguardando Envio)', class: 'bg-amber-50 text-amber-700' };
    case 'in_transit':
      return { label: 'Em Trânsito 🚚', class: 'bg-blue-50 text-blue-700 font-bold' };
    case 'completed':
      return { label: 'Concluída ✅', class: 'bg-emerald-50 text-emerald-700 font-bold' };
    case 'cancelled':
      return { label: 'Cancelada', class: 'bg-red-50 text-red-700' };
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
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Estoque</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Transferências entre Filiais</h1>
        <p class="text-sm text-slate-500">
          Remessas de produtos e aparelhos com rastreamento de envio, trânsito e conferência de destino.
        </p>
      </div>
      <RouterLink
        to="/erp/transferencias/nova"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
      >
        + Nova Transferência
      </RouterLink>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar transferência por número, produto..."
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
      empty-message="Nenhuma transferência registrada."
      @page-change="handlePageChange"
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900">{{ item.number }}</td>
        <td class="px-4 py-3 font-medium text-slate-800">{{ item.fromBranch?.name || '—' }}</td>
        <td class="px-4 py-3 font-medium text-slate-800">{{ item.toBranch?.name || '—' }}</td>
        <td class="px-4 py-3 text-slate-600 text-xs">{{ item.transferDate }}</td>
        <td class="px-4 py-3 text-xs text-slate-700 font-semibold">{{ item.items?.length || 0 }} produto(s)</td>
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
                Despachar
              </button>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="promptAction(item, 'cancel')"
              >
                Cancelar
              </button>
            </template>

            <!-- If In Transit -->
            <template v-else-if="item.status === 'in_transit'">
              <button
                type="button"
                class="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700"
                @click="promptAction(item, 'receive')"
              >
                Receber no Destino
              </button>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="promptAction(item, 'cancel')"
              >
                Cancelar
              </button>
            </template>

            <!-- Completed or Cancelled -->
            <template v-else>
              <span class="text-xs text-slate-400 font-medium">Finalizado</span>
            </template>
          </div>
        </td>
      </template>
    </DataGrid>

    <ConfirmationDialog
      :show="showActionDialog"
      :title="actionType === 'send' ? 'Despachar Transferência' : (actionType === 'receive' ? 'Receber Transferência' : 'Cancelar Transferência')"
      :message="actionType === 'send'
        ? `Confirmar envio da transferência ${activeTransfer?.number}? O estoque será debitado da filial de origem.`
        : (actionType === 'receive'
          ? `Confirmar recebimento da transferência ${activeTransfer?.number}? O saldo será creditado na filial de destino.`
          : `Deseja realmente cancelar a transferência ${activeTransfer?.number}? Se já estiver em trânsito, o saldo de origem será estornado.`)"
      :confirm-label="actionType === 'send' ? 'Sim, Despachar' : (actionType === 'receive' ? 'Sim, Receber' : 'Sim, Cancelar')"
      :danger="actionType === 'cancel'"
      @confirm="executeAction"
      @cancel="showActionDialog = false"
    />
  </div>
</template>
