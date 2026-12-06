<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import api from '../api/client';
import type { Supplier, Product } from '../types';
import SearchableCombobox from '../components/SearchableCombobox.vue';
import QuickSupplierModal from '../components/quick/QuickSupplierModal.vue';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!route.params.id);
const orderId = computed(() => route.params.id as string);

const suppliers = ref<Supplier[]>([]);
const products = ref<Product[]>([]);
const showQuickSupplier = ref(false);

const loading = ref(false);
const saving = ref(false);
const error = ref('');

const form = ref({
  supplierId: null as string | null,
  branchId: authStore.activeBranch?.id || '',
  orderDate: new Date().toISOString().slice(0, 10),
  expectedDeliveryDate: '',
  paymentMethod: '',
  shippingCost: 0,
  discount: 0,
  notes: '',
  items: [
    { productId: '', quantity: 1, unitCost: 0, notes: '' },
  ],
});

const subtotal = computed(() => {
  return form.value.items.reduce((acc, itm) => acc + (Number(itm.quantity) || 0) * (Number(itm.unitCost) || 0), 0);
});

const total = computed(() => {
  return Math.max(0, subtotal.value + (Number(form.value.shippingCost) || 0) - (Number(form.value.discount) || 0));
});

function addItem() {
  form.value.items.push({ productId: '', quantity: 1, unitCost: 0, notes: '' });
}

function removeItem(index: number) {
  if (form.value.items.length > 1) {
    form.value.items.splice(index, 1);
  }
}

function onProductSelected(index: number, prodId: string) {
  const prod = products.value.find((p) => p.id === prodId);
  if (prod) {
    form.value.items[index].productId = prod.id;
    form.value.items[index].unitCost = Number(prod.costPrice) || 0;
  }
}

async function loadData() {
  loading.value = true;
  try {
    const [supRes, prodRes] = await Promise.all([
      api.get('/suppliers'),
      api.get('/products', { params: { all: true } }),
    ]);
    suppliers.value = supRes.data.data || [];
    products.value = prodRes.data.data || [];

    if (isEdit.value) {
      const orderRes = await api.get(`/purchase-orders/${orderId.value}`);
      const o = orderRes.data;
      form.value = {
        supplierId: o.supplierId,
        branchId: o.branchId,
        orderDate: o.orderDate,
        expectedDeliveryDate: o.expectedDeliveryDate || '',
        paymentMethod: o.paymentMethod || '',
        shippingCost: Number(o.shippingCost) || 0,
        discount: Number(o.discount) || 0,
        notes: o.notes || '',
        items: o.items.map((i: any) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitCost: Number(i.unitCost),
          notes: i.notes || '',
        })),
      };
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to load data.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  if (!form.value.supplierId) {
    error.value = 'Select a supplier for this purchase order.';
    return;
  }
  if (!form.value.branchId) {
    error.value = 'Select a branch for this purchase order.';
    return;
  }
  for (const itm of form.value.items) {
    if (!itm.productId) {
      error.value = 'Select a product for every line item.';
      return;
    }
  }

  saving.value = true;
  error.value = '';

  const payload = {
    supplier_id: form.value.supplierId,
    branch_id: form.value.branchId,
    order_date: form.value.orderDate,
    expected_delivery_date: form.value.expectedDeliveryDate || undefined,
    payment_method: form.value.paymentMethod || undefined,
    shipping_cost: Number(form.value.shippingCost) || 0,
    discount: Number(form.value.discount) || 0,
    notes: form.value.notes || undefined,
    items: form.value.items.map((i) => ({
      product_id: i.productId,
      quantity: Number(i.quantity) || 1,
      unit_cost: Number(i.unitCost) || 0,
      notes: i.notes || undefined,
    })),
  };

  try {
    if (isEdit.value) {
      await api.put(`/purchase-orders/${orderId.value}`, payload);
    } else {
      await api.post('/purchase-orders', payload);
    }
    router.push('/erp/purchase-orders');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Failed to save purchase order.';
  } finally {
    saving.value = false;
  }
}

function onSupplierCreated(supplier: Supplier) {
  suppliers.value.push(supplier);
  form.value.supplierId = supplier.id;
}

function formatCurrency(val?: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL' }).format(val || 0);
}

onMounted(loadData);
</script>

<template>
  <div class="max-w-5xl space-y-6">
    <div>
      <RouterLink to="/erp/purchase-orders" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Back to Purchase Orders
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {{ isEdit ? 'Edit Purchase Order' : 'New Purchase Order' }}
      </h1>
      <p class="text-sm text-slate-500">Record supplier purchases and specify items and costs.</p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="space-y-6" @submit.prevent="handleSubmit">
      <!-- Section: Header -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Purchase Information</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700">Supplier *</label>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click="showQuickSupplier = true"
              >
                + New
              </button>
            </div>
            <SearchableCombobox
              v-model="form.supplierId"
              :options="suppliers.map(s => ({ value: s.id, label: s.name }))"
              placeholder="Select a supplier..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Destination Branch *</label>
            <SearchableCombobox
              v-model="form.branchId"
              :options="authStore.branches.map(b => ({ value: b.id, label: `${b.name} (${b.code})` }))"
              placeholder="Select a branch..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Order Date *</label>
            <input
              v-model="form.orderDate"
              type="date"
              required
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Expected Delivery Date</label>
            <input
              v-model="form.expectedDeliveryDate"
              type="date"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Payment Method</label>
            <input
              v-model="form.paymentMethod"
              type="text"
              placeholder="e.g. Bank transfer or instant payment"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Notes</label>
          <textarea
            v-model="form.notes"
            rows="2"
            placeholder="Additional order or billing information..."
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          ></textarea>
        </div>
      </div>

      <!-- Section: Items -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 class="text-base font-bold text-slate-900">Order Items</h2>
          <button
            type="button"
            class="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            @click="addItem"
          >
            + Add Item
          </button>
        </div>

        <div class="space-y-3">
          <div
            v-for="(item, idx) in form.items"
            :key="idx"
            class="grid grid-cols-12 gap-3 items-end rounded-lg border border-slate-200 p-3 bg-slate-50/50"
          >
            <div class="col-span-12 sm:col-span-5">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Product *</label>
              <SearchableCombobox
                :model-value="item.productId"
                :options="products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))"
                placeholder="Select a product..."
                @update:model-value="(val) => onProductSelected(idx, String(val))"
              />
            </div>

            <div class="col-span-4 sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">Quantity</label>
              <input
                v-model.number="item.quantity"
                type="number"
                min="1"
                required
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div class="col-span-4 sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">Unit Cost (BRL)</label>
              <input
                v-model.number="item.unitCost"
                type="number"
                step="0.01"
                min="0"
                required
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div class="col-span-3 sm:col-span-2 text-right">
              <span class="block text-[11px] font-semibold text-slate-500">Line Subtotal</span>
              <span class="block text-sm font-bold text-slate-900 mt-2">
                {{ formatCurrency((item.quantity || 0) * (item.unitCost || 0)) }}
              </span>
            </div>

            <div class="col-span-1 text-right">
              <button
                type="button"
                :disabled="form.items.length <= 1"
                class="text-red-500 hover:text-red-700 disabled:opacity-20 p-2"
                title="Remove line item"
                @click="removeItem(idx)"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <!-- Totals Box -->
        <div class="mt-6 flex flex-col items-end border-t border-slate-100 pt-4 space-y-2">
          <div class="flex justify-between w-64 text-sm text-slate-600">
            <span>Items Subtotal:</span>
            <span class="font-semibold text-slate-900">{{ formatCurrency(subtotal) }}</span>
          </div>

          <div class="flex items-center justify-between w-64 text-sm text-slate-600">
            <span>Shipping / Freight (+):</span>
            <input
              v-model.number="form.shippingCost"
              type="number"
              step="0.01"
              min="0"
              class="w-28 rounded-md border border-slate-300 px-2 py-1 text-right text-xs font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div class="flex items-center justify-between w-64 text-sm text-slate-600">
            <span>Discount (-):</span>
            <input
              v-model.number="form.discount"
              type="number"
              step="0.01"
              min="0"
              class="w-28 rounded-md border border-slate-300 px-2 py-1 text-right text-xs font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div class="flex justify-between w-64 text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
            <span>Order Total:</span>
            <span class="text-indigo-700">{{ formatCurrency(total) }}</span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center justify-end gap-3">
        <RouterLink
          to="/erp/purchase-orders"
          class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Cancel
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {{ saving ? 'Saving...' : (isEdit ? 'Update Order' : 'Create Purchase Order') }}
        </button>
      </div>
    </form>

    <QuickSupplierModal
      :show="showQuickSupplier"
      @close="showQuickSupplier = false"
      @created="onSupplierCreated"
    />
  </div>
</template>
