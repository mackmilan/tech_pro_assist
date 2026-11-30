<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import api from '../api/client';
import type { PurchaseOrder, StockLocation, ProductCondition } from '../types';
import SearchableCombobox from '../components/SearchableCombobox.vue';
import QuickStockLocationModal from '../components/quick/QuickStockLocationModal.vue';

const route = useRoute();
const router = useRouter();

const orderId = computed(() => route.params.id as string);
const order = ref<PurchaseOrder | null>(null);
const locations = ref<StockLocation[]>([]);
const conditions = ref<ProductCondition[]>([]);

const showQuickLocation = ref(false);

const selectedLocationId = ref<string | null>(null);
const selectedConditionId = ref<string | null>(null);

const itemReceives = ref<Array<{
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  imeis: string[];
}>>([]);

const loading = ref(true);
const receiving = ref(false);
const error = ref('');

async function loadData() {
  loading.value = true;
  try {
    const [ordRes, condRes] = await Promise.all([
      api.get(`/purchase-orders/${orderId.value}`),
      api.get('/product-conditions'),
    ]);
    order.value = ordRes.data;
    conditions.value = condRes.data.data || [];

    // Load locations for this order's branch
    if (order.value?.branchId) {
      const locRes = await api.get('/stock-locations', {
        params: { branch_id: order.value.branchId },
      });
      locations.value = locRes.data.data || [];
      if (locations.value.length > 0) {
        selectedLocationId.value = locations.value[0].id;
      }
    }

    if (conditions.value.length > 0) {
      selectedConditionId.value = conditions.value[0].id;
    }

    // Initialize item receive rows
    if (order.value?.items) {
      itemReceives.value = order.value.items.map((i: any) => ({
        productId: i.productId,
        productName: i.product?.name || 'Item',
        sku: i.product?.sku || '',
        quantity: i.quantity,
        unitCost: Number(i.unitCost),
        imeis: Array(i.quantity).fill(''),
      }));
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao carregar dados do pedido.';
  } finally {
    loading.value = false;
  }
}

async function handleReceive() {
  if (!selectedLocationId.value) {
    error.value = 'Selecione a localização de estoque para armazenar os itens.';
    return;
  }

  receiving.value = true;
  error.value = '';

  const payload = {
    location_id: selectedLocationId.value,
    condition_id: selectedConditionId.value || undefined,
    items: itemReceives.value.map((i) => {
      const validImeis = i.imeis.map((im) => im.trim()).filter(Boolean);
      const units = validImeis.map((imei) => ({
        attributes: { imei },
      }));

      return {
        product_id: i.productId,
        quantity: i.quantity,
        unit_cost: i.unitCost,
        condition_id: selectedConditionId.value || undefined,
        location_id: selectedLocationId.value,
        units: units.length > 0 ? units : undefined,
      };
    }),
  };

  try {
    await api.post(`/purchase-orders/${orderId.value}/receive`, payload);
    router.push('/erp/compras');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao processar recebimento no estoque.';
  } finally {
    receiving.value = false;
  }
}

function onLocationCreated(loc: StockLocation) {
  locations.value.push(loc);
  selectedLocationId.value = loc.id;
}

onMounted(loadData);
</script>

<template>
  <div class="max-w-4xl space-y-6">
    <div>
      <RouterLink to="/erp/compras" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Voltar às Compras
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Recebimento de Mercadorias</h1>
      <p class="text-sm text-slate-500">
        Conferência física, bipagem de IMEI e entrada oficial no estoque da filial
        <strong class="text-slate-800">{{ order?.branch?.name }}</strong>.
      </p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <div v-if="order" class="space-y-6">
      <!-- Order Summary Card -->
      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Pedido de Compra</span>
          <p class="font-mono text-lg font-bold text-slate-900">{{ order.number }}</p>
        </div>
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Fornecedor</span>
          <p class="text-sm font-semibold text-slate-800">{{ order.supplier?.name }}</p>
        </div>
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Data do Pedido</span>
          <p class="text-sm font-semibold text-slate-800">{{ order.orderDate }}</p>
        </div>
      </div>

      <!-- General destination config -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Destino do Estoque</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700">Localização de Armazenamento *</label>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click="showQuickLocation = true"
              >
                + Nova
              </button>
            </div>
            <SearchableCombobox
              v-model="selectedLocationId"
              :options="locations.map(l => ({ value: l.id, label: `${l.name} (${l.code})` }))"
              placeholder="Selecione onde guardar os produtos..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Condição Física Padrão</label>
            <SearchableCombobox
              v-model="selectedConditionId"
              :options="conditions.map(c => ({ value: c.id, label: c.name }))"
              placeholder="Selecione a condição..."
            />
          </div>
        </div>
      </div>

      <!-- Items Receiving & IMEI input -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Itens para Entrada</h2>

        <div v-for="(item, idx) in itemReceives" :key="idx" class="rounded-lg border border-slate-200 p-4 bg-slate-50 space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-bold text-slate-900">{{ item.productName }}</p>
              <p class="font-mono text-xs text-slate-500">SKU: {{ item.sku }}</p>
            </div>
            <div class="text-right">
              <span class="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
                Qtd a Receber: {{ item.quantity }} un
              </span>
            </div>
          </div>

          <!-- Serial / IMEI inputs (if desired for unit tracking) -->
          <div class="pt-2 border-t border-slate-200/60">
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">
              Bipagem de IMEIs / Séries das Unidades (Opcional)
            </label>
            <div class="grid gap-2 sm:grid-cols-2">
              <div v-for="(_, uIdx) in item.imeis" :key="uIdx">
                <input
                  v-model="item.imeis[uIdx]"
                  type="text"
                  :placeholder="`IMEI ou Serial da Unidade #${uIdx + 1}`"
                  class="block w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="flex items-center justify-end gap-3">
        <RouterLink
          to="/erp/compras"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Voltar
        </RouterLink>
        <button
          type="button"
          :disabled="receiving"
          class="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          @click="handleReceive"
        >
          {{ receiving ? 'Processando Entrada...' : 'Confirmar Recebimento e Salvar Estoque' }}
        </button>
      </div>
    </div>

    <QuickStockLocationModal
      :show="showQuickLocation"
      :branch-id="order?.branchId || ''"
      @close="showQuickLocation = false"
      @created="onLocationCreated"
    />
  </div>
</template>
