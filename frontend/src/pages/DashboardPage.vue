<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const stats = ref({
  products: 0,
  purchaseOrders: 0,
  locations: 0,
  transfers: 0,
});
const loading = ref(true);

onMounted(async () => {
  try {
    const [pRes, poRes, locRes, trRes] = await Promise.all([
      api.get('/products', { params: { per_page: 1 } }),
      api.get('/purchase-orders', { params: { per_page: 1 } }),
      api.get('/stock-locations'),
      api.get('/stock-transfers', { params: { per_page: 1 } }),
    ]);

    stats.value = {
      products: pRes.data.total || 0,
      purchaseOrders: poRes.data.total || 0,
      locations: locRes.data.data?.length || 0,
      transfers: trRes.data.total || 0,
    };
  } catch (err) {
    console.error('Failed to load statistics:', err);
  } finally {
    loading.value = false;
  }
});

const cards = [
  {
    title: 'Product Catalog',
    desc: 'Phones, parts, accessories, and per-unit IMEI tracking.',
    link: '/erp/products',
    actionText: 'Manage Products →',
  },
  {
    title: 'Purchasing & Receiving',
    desc: 'Purchase orders from suppliers with physical checks and IMEI scanning.',
    link: '/erp/purchase-orders',
    actionText: 'View Purchases →',
  },
  {
    title: 'Stock by Branch',
    desc: 'Balances, units, and physical locations within each branch.',
    link: '/erp/stock',
    actionText: 'View Stock →',
  },
  {
    title: 'Transfers Between Branches',
    desc: 'Track transfers with pending, in-transit, and completed statuses.',
    link: '/erp/stock-transfers',
    actionText: 'View Transfers →',
  },
  {
    title: 'Manual Stock Entry',
    desc: 'Record used devices purchased from walk-in customers and individual parts.',
    link: '/erp/stock/entry',
    actionText: 'New Entry →',
  },
  {
    title: 'Inventory Audit',
    desc: 'Quick physical stock counts and device lookup by barcode or IMEI.',
    link: '/erp/inventory',
    actionText: 'Open Inventory →',
  },
];
</script>

<template>
  <div class="space-y-8">
    <!-- Header -->
    <div>
      <p class="text-sm font-semibold uppercase tracking-wider text-indigo-600">Module</p>
      <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">ERP & Inventory Management</h1>
      <p class="mt-2 text-sm text-slate-600">
        Manage purchasing, product catalog, multi-branch inventory, and branch stock movements for
        <strong class="text-indigo-700">{{ authStore.activeBranch?.name || 'Head Office' }}</strong>.
      </p>
    </div>

    <!-- Quick Stats -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Products in Catalog</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.products }}</p>
        <RouterLink to="/erp/products" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          View all products →
        </RouterLink>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Purchase Orders</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.purchaseOrders }}</p>
        <RouterLink to="/erp/purchase-orders" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          View purchase orders →
        </RouterLink>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Stock Locations</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.locations }}</p>
        <RouterLink to="/erp/stock-locations" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Manage locations →
        </RouterLink>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Transfers</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.transfers }}</p>
        <RouterLink to="/erp/stock-transfers" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Track shipments →
        </RouterLink>
      </div>
    </div>

    <!-- Modules Grid -->
    <div>
      <h2 class="text-lg font-bold text-slate-900 mb-4">ERP Operations</h2>
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="(card, i) in cards"
          :key="card.title"
          class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div>
            <div class="flex items-center justify-between">
              <span class="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                0{{ i + 1 }}
              </span>
              <span class="text-xs font-medium text-slate-400">Operations</span>
            </div>
            <h3 class="mt-4 text-base font-bold text-slate-900">{{ card.title }}</h3>
            <p class="mt-1 text-sm text-slate-600 leading-relaxed">{{ card.desc }}</p>
          </div>
          <RouterLink
            :to="card.link"
            class="mt-5 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            {{ card.actionText }}
          </RouterLink>
        </article>
      </div>
    </div>
  </div>
</template>
