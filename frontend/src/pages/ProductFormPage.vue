<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import api from '../api/client';
import type { Category, Brand } from '../types';
import SearchableCombobox from '../components/SearchableCombobox.vue';
import QuickCategoryModal from '../components/quick/QuickCategoryModal.vue';
import QuickBrandModal from '../components/quick/QuickBrandModal.vue';

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);
const productId = computed(() => route.params.id as string);

const categories = ref<Category[]>([]);
const brands = ref<Brand[]>([]);

const showQuickCategory = ref(false);
const showQuickBrand = ref(false);

const loading = ref(false);
const saving = ref(false);
const error = ref('');

const form = ref({
  name: '',
  sku: '',
  barcode: '',
  categoryId: null as string | null,
  brandId: null as string | null,
  salePrice: 0,
  costPrice: 0,
  isSupply: false,
  active: true,
  description: '',
  fiscal: {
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
  },
});

async function loadData() {
  loading.value = true;
  try {
    const [catRes, brandRes] = await Promise.all([
      api.get('/categories'),
      api.get('/brands'),
    ]);
    categories.value = catRes.data.data || [];
    brands.value = brandRes.data.data || [];

    if (isEdit.value) {
      const prodRes = await api.get(`/products/${productId.value}`);
      const p = prodRes.data;
      form.value = {
        name: p.name,
        sku: p.sku,
        barcode: p.barcode || '',
        categoryId: p.categoryId || null,
        brandId: p.brandId || null,
        salePrice: Number(p.salePrice) || 0,
        costPrice: Number(p.costPrice) || 0,
        isSupply: Boolean(p.isSupply),
        active: Boolean(p.active),
        description: p.description || '',
        fiscal: {
          ncm: p.fiscalAttributes?.ncm || '',
          cest: p.fiscalAttributes?.cest || '',
          cfop: p.fiscalAttributes?.cfop || '5102',
          origin: p.fiscalAttributes?.origin || '0',
          icmsCst: p.fiscalAttributes?.icmsCst || '102',
          icmsRate: Number(p.fiscalAttributes?.icmsRate) || 0,
          pisCst: p.fiscalAttributes?.pisCst || '49',
          pisRate: Number(p.fiscalAttributes?.pisRate) || 0,
          cofinsCst: p.fiscalAttributes?.cofinsCst || '49',
          cofinsRate: Number(p.fiscalAttributes?.cofinsRate) || 0,
        },
      };
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to load product data.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  if (!form.value.name.trim()) {
    error.value = 'Product name is required.';
    return;
  }
  saving.value = true;
  error.value = '';

  try {
    const payload = {
      ...form.value,
      salePrice: Number(form.value.salePrice) || 0,
      costPrice: Number(form.value.costPrice) || 0,
    };

    if (isEdit.value) {
      await api.put(`/products/${productId.value}`, payload);
    } else {
      await api.post('/products', payload);
    }
    router.push('/erp/products');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to save product.';
  } finally {
    saving.value = false;
  }
}

function onCategoryCreated(category: Category) {
  categories.value.push(category);
  form.value.categoryId = category.id;
}

function onBrandCreated(brand: Brand) {
  brands.value.push(brand);
  form.value.brandId = brand.id;
}

onMounted(loadData);
</script>

<template>
  <div class="max-w-4xl space-y-6">
    <!-- Breadcrumb & Title -->
    <div>
      <RouterLink to="/erp/products" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Back aos Products
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {{ isEdit ? 'Edit Product' : 'New Product' }}
      </h1>
      <p class="text-sm text-slate-500">
        Enter product details, pricing, and tax settings.
      </p>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="space-y-6" @submit.prevent="handleSubmit">
      <!-- Section: General Details -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">General Information</h2>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700">Product Name *</label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="e.g. iPhone 15 Pro 128GB Natural Titanium"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">SKU / Internal Code</label>
            <input
              v-model="form.sku"
              type="text"
              placeholder="Leave blank to generate automatically"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Barcode (EAN / UPC)</label>
            <input
              v-model="form.barcode"
              type="text"
              placeholder="7890000000000"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700">Category</label>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click="showQuickCategory = true"
              >
                + New Category
              </button>
            </div>
            <SearchableCombobox
              v-model="form.categoryId"
              :options="categories.map(c => ({ value: c.id, label: c.name }))"
              placeholder="Select a category..."
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700">Brand</label>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click="showQuickBrand = true"
              >
                + New Brand
              </button>
            </div>
            <SearchableCombobox
              v-model="form.brandId"
              :options="brands.map(b => ({ value: b.id, label: b.name }))"
              placeholder="Select a brand..."
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Product Description</label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="Technical specifications, compatibility, or notes..."
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          ></textarea>
        </div>

        <div class="flex flex-wrap items-center gap-6 pt-2">
          <label class="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
            <input v-model="form.active" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Product Active in Catalog
          </label>
          <label class="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
            <input v-model="form.isSupply" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Supply / Repair Part
          </label>
        </div>
      </div>

      <!-- Section: Pricing -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Pricing & Margin</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700">Sale Price (BRL) *</label>
            <input
              v-model.number="form.salePrice"
              type="number"
              step="0.01"
              min="0"
              required
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Average Cost (BRL)</label>
            <input
              v-model.number="form.costPrice"
              type="number"
              step="0.01"
              min="0"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <!-- Section: Tax -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Tax Settings (Brazilian Electronic Invoices)</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700">NCM</label>
            <input
              v-model="form.fiscal.ncm"
              type="text"
              placeholder="e.g. 85171300"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">CEST</label>
            <input
              v-model="form.fiscal.cest"
              type="text"
              placeholder="e.g. 2105300"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Default CFOP</label>
            <input
              v-model="form.fiscal.cfop"
              type="text"
              placeholder="5102"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Item Origin</label>
            <select
              v-model="form.fiscal.origin"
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
              v-model="form.fiscal.icmsCst"
              type="text"
              placeholder="102"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">ICMS Rate (%)</label>
            <input
              v-model.number="form.fiscal.icmsRate"
              type="number"
              step="0.01"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center justify-end gap-3">
        <RouterLink
          to="/erp/products"
          class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Cancel
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {{ saving ? 'Saving...' : (isEdit ? 'Update Product' : 'Create Product') }}
        </button>
      </div>
    </form>

    <!-- Quick Modals -->
    <QuickCategoryModal
      :show="showQuickCategory"
      @close="showQuickCategory = false"
      @created="onCategoryCreated"
    />
    <QuickBrandModal
      :show="showQuickBrand"
      @close="showQuickBrand = false"
      @created="onBrandCreated"
    />
  </div>
</template>
