<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import api from '../api/client';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const search = ref('');
const stockItems = ref<any[]>([]);
const loading = ref(true);

const showAdjustModal = ref(false);
const activeItem = ref<any | null>(null);
const countedQuantity = ref(0);
const adjustNotes = ref('');
const adjusting = ref(false);
const adjustError = ref('');

const columns = [
  { key: 'sku', label: 'SKU / Código' },
  { key: 'product', label: 'Produto' },
  { key: 'barcode', label: 'Código de Barras' },
  { key: 'systemQty', label: 'Saldo Sistema' },
  { key: 'imeis', label: 'Unidades / IMEIs' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadInventory() {
  if (!authStore.activeBranch?.id) return;
  loading.value = true;
  try {
    const res = await api.get('/stock/balance', {
      params: {
        branch_id: authStore.activeBranch.id,
        search: search.value || undefined,
        per_page: 50,
      },
    });
    stockItems.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar inventário:', err);
  } finally {
    loading.value = false;
  }
}

function openAdjust(item: any) {
  activeItem.value = item;
  countedQuantity.value = item.quantity;
  adjustNotes.value = 'Conferência física de inventário';
  adjustError.value = '';
  showAdjustModal.value = true;
}

async function saveAdjustment() {
  if (!activeItem.value || !authStore.activeBranch?.id) return;
  adjusting.value = true;
  adjustError.value = '';

  try {
    // Get default location
    const locRes = await api.get('/stock-locations', {
      params: { branch_id: authStore.activeBranch.id },
    });
    const defaultLoc = locRes.data.data?.[0];
    if (!defaultLoc) {
      throw new Error('Crie ao menos uma localização de estoque antes de ajustar.');
    }

    await api.post('/stock-movements', {
      branch_id: authStore.activeBranch.id,
      stock_location_id: defaultLoc.id,
      product_id: activeItem.value.productId,
      type: 'adjustment',
      quantity: Number(countedQuantity.value),
      reference: 'INVENTÁRIO',
      notes: adjustNotes.value,
    });

    showAdjustModal.value = false;
    loadInventory();
  } catch (err: any) {
    adjustError.value = err.message || err.response?.data?.message || 'Erro ao ajustar saldo.';
  } finally {
    adjusting.value = false;
  }
}

watch(() => authStore.activeBranch?.id, loadInventory);

onMounted(loadInventory);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Operação & Estoque</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Auditoria & Inventário</h1>
        <p class="text-sm text-slate-500">
          Conferência rápida de contagem física e leitura assistida de código de barras ou IMEI na filial
          <strong class="text-slate-800">{{ authStore.activeBranch?.name }}</strong>.
        </p>
      </div>
    </div>

    <!-- Search / Barcode Scanner input -->
    <div class="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
      <label class="block text-xs font-bold uppercase tracking-wider text-indigo-900 mb-1.5">
        Bipagem ou busca por Código de Barras / SKU / IMEI:
      </label>
      <div class="flex gap-2">
        <input
          v-model="search"
          type="text"
          placeholder="Aponte o leitor de código de barras ou digite..."
          class="flex-1 rounded-lg border border-indigo-200 bg-white px-3.5 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          @input="loadInventory"
        />
        <button
          type="button"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700"
          @click="loadInventory"
        >
          Filtrar
        </button>
      </div>
    </div>

    <!-- Grid -->
    <DataGrid
      :columns="columns"
      :items="stockItems"
      :loading="loading"
      empty-message="Nenhum item encontrado no inventário."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900">{{ item.product?.sku }}</td>
        <td class="px-4 py-3">
          <p class="font-semibold text-slate-900">{{ item.product?.name }}</p>
          <p class="text-xs text-slate-500">{{ item.product?.category?.name }}</p>
        </td>
        <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ item.product?.barcode || '—' }}</td>
        <td class="px-4 py-3">
          <span class="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-800">
            {{ item.quantity }} un
          </span>
        </td>
        <td class="px-4 py-3">
          <div v-if="item.units && item.units.length > 0" class="flex flex-wrap gap-1 max-w-xs">
            <span
              v-for="u in item.units"
              :key="u.id"
              class="rounded bg-purple-50 px-1.5 py-0.5 text-[11px] font-mono text-purple-700"
            >
              {{ u.attributes?.imei || u.attributes?.serial || u.id.slice(0, 8) }}
            </span>
          </div>
          <span v-else class="text-slate-400 text-xs">—</span>
        </td>
        <td class="px-4 py-3 text-right">
          <button
            type="button"
            class="rounded bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            @click="openAdjust(item)"
          >
            Ajustar Contagem
          </button>
        </td>
      </template>
    </DataGrid>

    <!-- Modal Ajustar Contagem -->
    <Modal
      :show="showAdjustModal"
      title="Ajuste de Inventário / Contagem Física"
      max-width="md"
      @close="showAdjustModal = false"
    >
      <div v-if="activeItem" class="space-y-4">
        <div v-if="adjustError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ adjustError }}</div>

        <div class="rounded-lg bg-slate-50 p-3 text-sm">
          <p class="font-bold text-slate-900">{{ activeItem.product?.name }}</p>
          <p class="text-xs text-slate-500 font-mono mt-0.5">SKU: {{ activeItem.product?.sku }}</p>
          <p class="text-xs text-slate-700 mt-2">Saldo registrado no sistema: <strong>{{ activeItem.quantity }} un</strong></p>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Nova Quantidade Contada *</label>
          <input
            v-model.number="countedQuantity"
            type="number"
            min="0"
            required
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Justificativa / Observação</label>
          <input
            v-model="adjustNotes"
            type="text"
            placeholder="Ex: Auditoria semanal de gaveta"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>
      <template #footer>
        <button
          type="button"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          @click="showAdjustModal = false"
        >
          Cancelar
        </button>
        <button
          type="button"
          :disabled="adjusting"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          @click="saveAdjustment"
        >
          {{ adjusting ? 'Salvando...' : 'Aplicar Ajuste' }}
        </button>
      </template>
    </Modal>
  </div>
</template>
