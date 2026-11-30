<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import api from '../api/client';
import type { Branch, Product, StockLocation } from '../types';
import SearchableCombobox from '../components/SearchableCombobox.vue';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const authStore = useAuthStore();

const branches = computed(() => authStore.branches);
const products = ref<Product[]>([]);
const fromLocations = ref<StockLocation[]>([]);
const toLocations = ref<StockLocation[]>([]);

const form = ref({
  fromBranchId: authStore.activeBranch?.id || '',
  toBranchId: '',
  transferDate: new Date().toISOString().slice(0, 10),
  expectedArrivalDate: '',
  notes: '',
  dispatchNow: false,
  items: [
    {
      productId: '',
      fromLocationId: '',
      toLocationId: '',
      quantity: 1,
      notes: '',
    },
  ],
});

const loading = ref(true);
const saving = ref(false);
const error = ref('');

async function loadProducts() {
  try {
    const res = await api.get('/products', { params: { all: true } });
    products.value = res.data.data || [];
  } catch (err) {
    console.error(err);
  }
}

async function loadFromLocations() {
  if (!form.value.fromBranchId) {
    fromLocations.value = [];
    return;
  }
  try {
    const res = await api.get('/stock-locations', { params: { branch_id: form.value.fromBranchId } });
    fromLocations.value = res.data.data || [];
    if (fromLocations.value.length > 0) {
      form.value.items.forEach((itm) => {
        if (!itm.fromLocationId) itm.fromLocationId = fromLocations.value[0].id;
      });
    }
  } catch (err) {
    console.error(err);
  }
}

async function loadToLocations() {
  if (!form.value.toBranchId) {
    toLocations.value = [];
    return;
  }
  try {
    const res = await api.get('/stock-locations', { params: { branch_id: form.value.toBranchId } });
    toLocations.value = res.data.data || [];
    if (toLocations.value.length > 0) {
      form.value.items.forEach((itm) => {
        if (!itm.toLocationId) itm.toLocationId = toLocations.value[0].id;
      });
    }
  } catch (err) {
    console.error(err);
  }
}

watch(() => form.value.fromBranchId, loadFromLocations);
watch(() => form.value.toBranchId, loadToLocations);

function addItem() {
  form.value.items.push({
    productId: '',
    fromLocationId: fromLocations.value[0]?.id || '',
    toLocationId: toLocations.value[0]?.id || '',
    quantity: 1,
    notes: '',
  });
}

function removeItem(index: number) {
  if (form.value.items.length > 1) {
    form.value.items.splice(index, 1);
  }
}

async function handleSubmit() {
  if (!form.value.fromBranchId || !form.value.toBranchId) {
    error.value = 'Selecione a filial de origem e a filial de destino.';
    return;
  }
  if (form.value.fromBranchId === form.value.toBranchId) {
    error.value = 'A filial de destino não pode ser igual à de origem.';
    return;
  }
  for (const itm of form.value.items) {
    if (!itm.productId || !itm.fromLocationId) {
      error.value = 'Preencha o produto e a localização de origem para todos os itens.';
      return;
    }
  }

  saving.value = true;
  error.value = '';

  const payload = {
    from_branch_id: form.value.fromBranchId,
    to_branch_id: form.value.toBranchId,
    transfer_date: form.value.transferDate,
    expected_arrival_date: form.value.expectedArrivalDate || undefined,
    notes: form.value.notes || undefined,
    status: form.value.dispatchNow ? 'in_transit' : 'pending',
    items: form.value.items.map((i) => ({
      product_id: i.productId,
      from_stock_location_id: i.fromLocationId,
      to_stock_location_id: i.toLocationId || undefined,
      quantity: Number(i.quantity) || 1,
      notes: i.notes || undefined,
    })),
  };

  try {
    await api.post('/stock-transfers', payload);
    router.push('/erp/transferencias');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao criar transferência.';
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await loadProducts();
  await loadFromLocations();
  loading.value = false;
});
</script>

<template>
  <div class="max-w-4xl space-y-6">
    <div>
      <RouterLink to="/erp/transferencias" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Voltar às Transferências
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Nova Transferência entre Filiais</h1>
      <p class="text-sm text-slate-500">
        Mova produtos ou lotes de aparelhos entre lojas e depósitos com rastreamento transacional.
      </p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="space-y-6" @submit.prevent="handleSubmit">
      <!-- Section: Filiais -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Origem e Destino</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Filial de Origem *</label>
            <SearchableCombobox
              v-model="form.fromBranchId"
              :options="branches.map(b => ({ value: b.id, label: `${b.name} (${b.code})` }))"
              placeholder="Selecione a filial de saída..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Filial de Destino *</label>
            <SearchableCombobox
              v-model="form.toBranchId"
              :options="branches.filter(b => b.id !== form.fromBranchId).map(b => ({ value: b.id, label: `${b.name} (${b.code})` }))"
              placeholder="Selecione a filial recebedora..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Data de Envio *</label>
            <input
              v-model="form.transferDate"
              type="date"
              required
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Previsão de Chegada</label>
            <input
              v-model="form.expectedArrivalDate"
              type="date"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Observações / Motivo da Remessa</label>
          <input
            v-model="form.notes"
            type="text"
            placeholder="Ex: Abastecimento de estoque para o fim de semana"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <!-- Section: Itens -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 class="text-base font-bold text-slate-900">Itens a Transferir</h2>
          <button
            type="button"
            class="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            @click="addItem"
          >
            + Adicionar Item
          </button>
        </div>

        <div class="space-y-3">
          <div
            v-for="(item, idx) in form.items"
            :key="idx"
            class="grid grid-cols-12 gap-3 items-end rounded-lg border border-slate-200 p-3 bg-slate-50/50"
          >
            <div class="col-span-12 sm:col-span-4">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Produto *</label>
              <SearchableCombobox
                v-model="item.productId"
                :options="products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))"
                placeholder="Selecione o produto..."
              />
            </div>

            <div class="col-span-12 sm:col-span-3">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Localização de Origem *</label>
              <SearchableCombobox
                v-model="item.fromLocationId"
                :options="fromLocations.map(l => ({ value: l.id, label: `${l.name} (${l.code})` }))"
                placeholder="Local saída..."
              />
            </div>

            <div class="col-span-12 sm:col-span-3">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Localização de Destino</label>
              <SearchableCombobox
                v-model="item.toLocationId"
                :options="toLocations.map(l => ({ value: l.id, label: `${l.name} (${l.code})` }))"
                placeholder="Local entrada..."
              />
            </div>

            <div class="col-span-10 sm:col-span-1">
              <label class="block text-xs font-semibold text-slate-700">Qtd</label>
              <input
                v-model.number="item.quantity"
                type="number"
                min="1"
                required
                class="mt-1 block w-full rounded-lg border border-slate-300 px-2 py-2 text-sm text-center focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div class="col-span-2 sm:col-span-1 text-right">
              <button
                type="button"
                :disabled="form.items.length <= 1"
                class="text-red-500 hover:text-red-700 disabled:opacity-20 p-2"
                title="Remover linha"
                @click="removeItem(idx)"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-100">
          <label class="flex items-center gap-2 text-sm font-semibold text-indigo-900 cursor-pointer">
            <input v-model="form.dispatchNow" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <span>Despachar imediatamente (debitar do estoque de origem e colocar em trânsito)</span>
          </label>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="flex items-center justify-end gap-3">
        <RouterLink
          to="/erp/transferencias"
          class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Cancelar
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {{ saving ? 'Salvando...' : (form.dispatchNow ? 'Criar e Despachar' : 'Criar Transferência') }}
        </button>
      </div>
    </form>
  </div>
</template>
