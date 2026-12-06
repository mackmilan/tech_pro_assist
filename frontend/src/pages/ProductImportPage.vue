<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import api from '../api/client';

const router = useRouter();

const importType = ref<'csv' | 'json'>('json');
const jsonInput = ref(`[
  {
    "sku": "PEL-3D-IP15",
    "name": "iPhone 15 3D Tempered Glass Screen Protector",
    "barcode": "7891112223334",
    "salePrice": 39.9,
    "costPrice": 8.5
  },
  {
    "sku": "FON-BT-PRO",
    "name": "White TWS Pro Bluetooth Earbuds",
    "barcode": "7895556667778",
    "salePrice": 189.0,
    "costPrice": 75.0
  }
]`);

const importing = ref(false);
const result = ref<{ imported: number; updated: number; errors: string[] } | null>(null);
const errorMessage = ref('');

async function handleImport() {
  importing.value = true;
  result.value = null;
  errorMessage.value = '';

  try {
    let items: any[] = [];
    if (importType.value === 'json') {
      items = JSON.parse(jsonInput.value);
      if (!Array.isArray(items)) {
        throw new Error('The JSON value must be an array of products.');
      }
    }

    const res = await api.post('/products/import', { items });
    result.value = res.data;
  } catch (err: any) {
    errorMessage.value = err.message || err.response?.data?.message || 'Failed to process import.';
  } finally {
    importing.value = false;
  }
}
</script>

<template>
  <div class="max-w-4xl space-y-6">
    <div>
      <RouterLink to="/erp/products" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Back aos Products
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Bulk Product Import</h1>
      <p class="text-sm text-slate-500">
        Quickly create or update hundreds of items by providing a product list in JSON.
      </p>
    </div>

    <div v-if="errorMessage" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ errorMessage }}
    </div>

    <div v-if="result" class="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 shadow-2xs space-y-2">
      <h3 class="font-bold text-base text-emerald-800">Import Results:</h3>
      <p>✅ <strong>{{ result.imported }}</strong> products created successfully.</p>
      <p>🔄 <strong>{{ result.updated }}</strong> existing products updated.</p>
      <div v-if="result.errors && result.errors.length > 0" class="mt-3 text-red-700">
        <p class="font-bold">Warnings / Errors:</p>
        <ul class="list-disc pl-5 text-xs space-y-1 mt-1">
          <li v-for="err in result.errors" :key="err">{{ err }}</li>
        </ul>
      </div>
      <div class="pt-2">
        <RouterLink to="/erp/products" class="inline-block rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
          View Updated Catalog →
        </RouterLink>
      </div>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Product JSON Data</label>
        <textarea
          v-model="jsonInput"
          rows="12"
          class="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        ></textarea>
      </div>

      <div class="flex justify-end gap-3 pt-2">
        <RouterLink
          to="/erp/products"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </RouterLink>
        <button
          type="button"
          :disabled="importing"
          class="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
          @click="handleImport"
        >
          {{ importing ? 'Processing Import...' : 'Import Products Agora' }}
        </button>
      </div>
    </div>
  </div>
</template>
