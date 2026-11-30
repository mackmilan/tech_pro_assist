<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import api from '../api/client';
import type { Product, StockLocation, ProductCondition } from '../types';
import SearchableCombobox from '../components/SearchableCombobox.vue';
import QuickStockLocationModal from '../components/quick/QuickStockLocationModal.vue';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const products = ref<Product[]>([]);
const locations = ref<StockLocation[]>([]);
const conditions = ref<ProductCondition[]>([]);

const showQuickLocation = ref(false);

const form = ref({
  productId: (route.query.product_id as string) || null,
  locationId: null as string | null,
  type: 'in' as 'in' | 'out' | 'adjustment',
  quantity: 1,
  unitCost: 0,
  conditionId: null as string | null,
  source: 'aparelho',
  reference: '',
  notes: '',
  imeis: [''],
});

const loading = ref(true);
const saving = ref(false);
const error = ref('');

watch(() => form.value.quantity, (newVal) => {
  const qty = Math.max(1, Number(newVal) || 1);
  while (form.value.imeis.length < qty) {
    form.value.imeis.push('');
  }
  if (form.value.imeis.length > qty) {
    form.value.imeis = form.value.imeis.slice(0, qty);
  }
});

async function loadData() {
  loading.value = true;
  try {
    const branchId = authStore.activeBranch?.id;
    const [prodRes, locRes, condRes] = await Promise.all([
      api.get('/products', { params: { all: true } }),
      api.get('/stock-locations', { params: { branch_id: branchId } }),
      api.get('/product-conditions'),
    ]);

    products.value = prodRes.data.data || [];
    locations.value = locRes.data.data || [];
    conditions.value = condRes.data.data || [];

    if (locations.value.length > 0 && !form.value.locationId) {
      form.value.locationId = locations.value[0].id;
    }
    if (conditions.value.length > 0 && !form.value.conditionId) {
      form.value.conditionId = conditions.value[0].id;
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao carregar dados.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  if (!form.value.productId) {
    error.value = 'Selecione o produto.';
    return;
  }
  if (!form.value.locationId) {
    error.value = 'Selecione a localização de estoque.';
    return;
  }
  if (!authStore.activeBranch?.id) {
    error.value = 'Nenhuma filial ativa selecionada.';
    return;
  }

  saving.value = true;
  error.value = '';

  const validImeis = form.value.imeis.map((im) => im.trim()).filter(Boolean);
  const units = validImeis.map((imei) => ({
    condition_id: form.value.conditionId || undefined,
    unit_cost: Number(form.value.unitCost) || 0,
    stock_location_id: form.value.locationId,
    source: form.value.source,
    attributes: { imei },
  }));

  const payload = {
    branch_id: authStore.activeBranch.id,
    stock_location_id: form.value.locationId,
    product_id: form.value.productId,
    type: form.value.type,
    quantity: Number(form.value.quantity) || 1,
    unit_cost: Number(form.value.unitCost) || 0,
    condition_id: form.value.conditionId || undefined,
    source: form.value.source,
    reference: form.value.reference || undefined,
    notes: form.value.notes || undefined,
    units: units.length > 0 ? units : undefined,
  };

  try {
    await api.post('/stock-movements', payload);
    router.push('/erp/estoque');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao realizar movimentação.';
  } finally {
    saving.value = false;
  }
}

function onLocationCreated(loc: StockLocation) {
  locations.value.push(loc);
  form.value.locationId = loc.id;
}

onMounted(loadData);
</script>

<template>
  <div class="max-w-3xl space-y-6">
    <div>
      <RouterLink to="/erp/estoque" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Voltar ao Estoque
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Novo Lançamento de Estoque</h1>
      <p class="text-sm text-slate-500">
        Entrada avulsa (ex: compra de aparelho seminovo de cliente), ajuste de saldo ou saída manual.
      </p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5" @submit.prevent="handleSubmit">
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Tipo de Movimentação *</label>
          <select
            v-model="form.type"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
          >
            <option value="in">Entrada no Estoque</option>
            <option value="out">Saída / Baixa do Estoque</option>
            <option value="adjustment">Ajuste de Balanço / Inventário</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Origem do Material</label>
          <select
            v-model="form.source"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="aparelho">Compra de Balcão (Aparelho de Cliente)</option>
            <option value="fornecedor">Compra / Fornecedor</option>
            <option value="avulso">Ajuste Avulso / Desconhecido</option>
          </select>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Produto *</label>
        <SearchableCombobox
          v-model="form.productId"
          :options="products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))"
          placeholder="Selecione o produto..."
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs font-semibold text-slate-700">Localização de Estoque *</label>
            <button
              type="button"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              @click="showQuickLocation = true"
            >
              + Nova
            </button>
          </div>
          <SearchableCombobox
            v-model="form.locationId"
            :options="locations.map(l => ({ value: l.id, label: `${l.name} (${l.code})` }))"
            placeholder="Selecione a localização..."
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Condição Física</label>
          <SearchableCombobox
            v-model="form.conditionId"
            :options="conditions.map(c => ({ value: c.id, label: c.name }))"
            placeholder="Selecione a condição..."
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Quantidade *</label>
          <input
            v-model.number="form.quantity"
            type="number"
            min="1"
            required
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Custo Unitário Pago (R$)</label>
          <input
            v-model.number="form.unitCost"
            type="number"
            step="0.01"
            min="0"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <!-- IMEI inputs -->
      <div v-if="form.type === 'in'" class="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
        <label class="block text-xs font-bold text-slate-800">
          Identificação por IMEI / Serial dos Aparelhos (Opcional)
        </label>
        <div class="grid gap-2 sm:grid-cols-2">
          <div v-for="(_, idx) in form.imeis" :key="idx">
            <input
              v-model="form.imeis[idx]"
              type="text"
              :placeholder="`IMEI ou Serial #${idx + 1}`"
              class="block w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Documento / Referência</label>
          <input
            v-model="form.reference"
            type="text"
            placeholder="Ex: CPF do cliente ou NF 1234"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Observações / Motivo</label>
          <input
            v-model="form.notes"
            type="text"
            placeholder="Ex: Compra de aparelho usado no balcão"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <RouterLink
          to="/erp/estoque"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ saving ? 'Gravando...' : 'Gravar Movimentação' }}
        </button>
      </div>
    </form>

    <QuickStockLocationModal
      :show="showQuickLocation"
      :branch-id="authStore.activeBranch?.id || ''"
      @close="showQuickLocation = false"
      @created="onLocationCreated"
    />
  </div>
</template>
