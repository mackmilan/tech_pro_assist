<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import api from '../api/client';
import type { Product, Category } from '../types';
import SearchableCombobox from '../components/SearchableCombobox.vue';

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);
const attributeId = computed(() => route.params.id as string);

const products = ref<Product[]>([]);
const categories = ref<Category[]>([]);

const form = ref({
  targetType: 'product' as 'product' | 'category',
  productId: null as string | null,
  categoryId: null as string | null,
  ncm: '',
  cest: '',
  cfop: '5102',
  origin: '0',
  icmsCst: '102',
  icmsRate: 0,
  pisCst: '49',
  pisRate: 0,
  cofinsCst: '49',
  cofinsRate: 0,
});

const loading = ref(false);
const saving = ref(false);
const error = ref('');

async function loadData() {
  loading.value = true;
  try {
    const [pRes, cRes] = await Promise.all([
      api.get('/products', { params: { all: true } }),
      api.get('/categories'),
    ]);
    products.value = pRes.data.data || [];
    categories.value = cRes.data.data || [];

    if (isEdit.value) {
      const res = await api.get(`/product-fiscal-attributes/${attributeId.value}`);
      const data = res.data;
      form.value = {
        targetType: data.targetType || 'product',
        productId: data.productId || null,
        categoryId: data.categoryId || null,
        ncm: data.ncm || '',
        cest: data.cest || '',
        cfop: data.cfop || '5102',
        origin: data.origin || '0',
        icmsCst: data.icmsCst || '102',
        icmsRate: Number(data.icmsRate) || 0,
        pisCst: data.pisCst || '49',
        pisRate: Number(data.pisRate) || 0,
        cofinsCst: data.cofinsCst || '49',
        cofinsRate: Number(data.cofinsRate) || 0,
      };
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to load data.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  saving.value = true;
  error.value = '';
  try {
    const payload = {
      ...form.value,
      product_id: form.value.targetType === 'product' ? form.value.productId : null,
      category_id: form.value.targetType === 'category' ? form.value.categoryId : null,
      target_type: form.value.targetType,
    };

    if (isEdit.value) {
      await api.put(`/product-fiscal-attributes/${attributeId.value}`, payload);
    } else {
      await api.post('/product-fiscal-attributes', payload);
    }
    router.push('/erp/product-fiscal-attributes');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to save tax settings.';
  } finally {
    saving.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <div class="max-w-3xl space-y-6">
    <div>
      <RouterLink to="/erp/product-fiscal-attributes" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Back aos Tax Settings
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {{ isEdit ? 'Edit Tax Rule' : 'New Tax Rule' }}
      </h1>
      <p class="text-sm text-slate-500">Configure default tax settings by product or category.</p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5" @submit.prevent="handleSubmit">
      <!-- Target type selector -->
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-2">Apply Tax Settings To:</label>
        <div class="flex items-center gap-6">
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.targetType" type="radio" value="product" class="text-indigo-600 focus:ring-indigo-500" />
            <span>Specific Product</span>
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.targetType" type="radio" value="category" class="text-indigo-600 focus:ring-indigo-500" />
            <span>Entire Category</span>
          </label>
        </div>
      </div>

      <div v-if="form.targetType === 'product'">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Product *</label>
        <SearchableCombobox
          v-model="form.productId"
          :options="products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))"
          placeholder="Select a product..."
        />
      </div>

      <div v-else>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
        <SearchableCombobox
          v-model="form.categoryId"
          :options="categories.map(c => ({ value: c.id, label: c.name }))"
          placeholder="Select a category..."
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-3 pt-2 border-t border-slate-100">
        <div>
          <label class="block text-xs font-semibold text-slate-700">NCM</label>
          <input
            v-model="form.ncm"
            type="text"
            placeholder="e.g. 85171300"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">CEST</label>
          <input
            v-model="form.cest"
            type="text"
            placeholder="e.g. 2105300"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">CFOP</label>
          <input
            v-model="form.cfop"
            type="text"
            placeholder="5102"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Item Origin</label>
          <select
            v-model="form.origin"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="0">0 - Domestic</option>
            <option value="1">1 - Foreign (direct import)</option>
            <option value="2">2 - Foreign (purchased domestically)</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">CST / CSOSN ICMS</label>
          <input
            v-model="form.icmsCst"
            type="text"
            placeholder="102"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">ICMS Rate (%)</label>
          <input
            v-model.number="form.icmsRate"
            type="number"
            step="0.01"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <RouterLink
          to="/erp/product-fiscal-attributes"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ saving ? 'Saving...' : 'Save Tax Settings' }}
        </button>
      </div>
    </form>
  </div>
</template>
