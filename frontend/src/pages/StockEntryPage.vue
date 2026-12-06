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
  source: 'device',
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
    error.value = err.response?.data?.message || 'Failed to load data.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  if (!form.value.productId) {
    error.value = 'Select a product.';
    return;
  }
  if (!form.value.locationId) {
    error.value = 'Select a stock location.';
    return;
  }
  if (!authStore.activeBranch?.id) {
    error.value = 'No active branch selected.';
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
    router.push('/erp/stock');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to record stock movement.';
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
      <RouterLink to="/erp/stock" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Back to Stock
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">New Stock Entry</h1>
      <p class="text-sm text-slate-500">
        Record a manual stock receipt (e.g. a pre-owned device purchase), stock adjustment, or manual issue.
      </p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5" @submit.prevent="handleSubmit">
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Movement Type *</label>
          <select
            v-model="form.type"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
          >
            <option value="in">Stock In</option>
            <option value="out">Stock Out</option>
            <option value="adjustment">Balance / Inventory Adjustment</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Item Source</label>
          <select
            v-model="form.source"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="device">Walk-in Purchase (Customer Device)</option>
            <option value="supplier">Purchase / Supplier</option>
            <option value="miscellaneous">Manual Adjustment / Unknown</option>
          </select>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Product *</label>
        <SearchableCombobox
          v-model="form.productId"
          :options="products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))"
          placeholder="Select a product..."
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs font-semibold text-slate-700">Stock Location *</label>
            <button
              type="button"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              @click="showQuickLocation = true"
            >
              + New
            </button>
          </div>
          <SearchableCombobox
            v-model="form.locationId"
            :options="locations.map(l => ({ value: l.id, label: `${l.name} (${l.code})` }))"
            placeholder="Select a location..."
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Physical Condition</label>
          <SearchableCombobox
            v-model="form.conditionId"
            :options="conditions.map(c => ({ value: c.id, label: c.name }))"
            placeholder="Select a condition..."
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Quantity *</label>
          <input
            v-model.number="form.quantity"
            type="number"
            min="1"
            required
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Unit Cost Paid (BRL)</label>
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
          Device IMEI / Serial Identification (Optional)
        </label>
        <div class="grid gap-2 sm:grid-cols-2">
          <div v-for="(_, idx) in form.imeis" :key="idx">
            <input
              v-model="form.imeis[idx]"
              type="text"
              :placeholder="`IMEI or Serial #${idx + 1}`"
              class="block w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Document / Reference</label>
          <input
            v-model="form.reference"
            type="text"
            placeholder="e.g. Customer tax ID or invoice 1234"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Notes / Reason</label>
          <input
            v-model="form.notes"
            type="text"
            placeholder="e.g. Purchase of a used device from a walk-in customer"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <RouterLink
          to="/erp/stock"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ saving ? 'Saving...' : 'Save Movement' }}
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
