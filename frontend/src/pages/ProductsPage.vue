<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import type { Product, Category, Brand } from '../types';
import DataGrid from '../components/DataGrid.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import SearchableCombobox from '../components/SearchableCombobox.vue';

const products = ref<Product[]>([]);
const categories = ref<Category[]>([]);
const brands = ref<Brand[]>([]);

const search = ref('');
const selectedCategory = ref<string | null>(null);
const selectedBrand = ref<string | null>(null);

const loading = ref(true);
const page = ref(1);
const perPage = ref(15);
const total = ref(0);

const showDeleteDialog = ref(false);
const productToDelete = ref<Product | null>(null);

const columns = [
  { key: 'sku', label: 'SKU / Código' },
  { key: 'name', label: 'Nome do Produto' },
  { key: 'category', label: 'Categoria' },
  { key: 'brand', label: 'Marca' },
  { key: 'salePrice', label: 'Preço Venda' },
  { key: 'costPrice', label: 'Preço Custo' },
  { key: 'active', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadFilters() {
  try {
    const [catRes, brandRes] = await Promise.all([
      api.get('/categories'),
      api.get('/brands'),
    ]);
    categories.value = catRes.data.data || [];
    brands.value = brandRes.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar filtros:', err);
  }
}

async function loadProducts() {
  loading.value = true;
  try {
    const res = await api.get('/products', {
      params: {
        page: page.value,
        per_page: perPage.value,
        search: search.value || undefined,
        category_id: selectedCategory.value || undefined,
        brand_id: selectedBrand.value || undefined,
      },
    });
    products.value = res.data.data || [];
    total.value = res.data.total || 0;
  } catch (err) {
    console.error('Erro ao carregar produtos:', err);
  } finally {
    loading.value = false;
  }
}

function handlePageChange(newPage: number) {
  page.value = newPage;
  loadProducts();
}

function confirmDelete(product: Product) {
  productToDelete.value = product;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!productToDelete.value) return;
  try {
    await api.delete(`/products/${productToDelete.value.id}`);
    showDeleteDialog.value = false;
    productToDelete.value = null;
    loadProducts();
  } catch (err) {
    console.error('Erro ao excluir produto:', err);
  }
}

function formatCurrency(val?: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
}

onMounted(async () => {
  await loadFilters();
  await loadProducts();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Catálogo</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Produtos</h1>
        <p class="text-sm text-slate-500">Cadastro e consulta de smartphones, acessórios e peças de reposição.</p>
      </div>
      <div class="flex items-center gap-2">
        <RouterLink
          to="/erp/produtos/importar"
          class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
        >
          Importar Lote
        </RouterLink>
        <RouterLink
          to="/erp/produtos/novo"
          class="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        >
          + Novo Produto
        </RouterLink>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="grid gap-3 sm:grid-cols-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="sm:col-span-2">
        <label class="block text-xs font-medium text-slate-600 mb-1">Buscar por nome, SKU ou código de barras</label>
        <div class="relative">
          <input
            v-model="search"
            type="text"
            placeholder="Digite para buscar..."
            class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            @input="page = 1; loadProducts()"
          />
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Categoria</label>
        <SearchableCombobox
          v-model="selectedCategory"
          :options="[{ value: '', label: 'Todas as categorias' }, ...categories.map(c => ({ value: c.id, label: c.name }))]"
          placeholder="Todas as categorias"
          @update:model-value="page = 1; loadProducts()"
        />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Marca</label>
        <SearchableCombobox
          v-model="selectedBrand"
          :options="[{ value: '', label: 'Todas as marcas' }, ...brands.map(b => ({ value: b.id, label: b.name }))]"
          placeholder="Todas as marcas"
          @update:model-value="page = 1; loadProducts()"
        />
      </div>
    </div>

    <!-- Table -->
    <DataGrid
      :columns="columns"
      :items="products"
      :loading="loading"
      :total="total"
      :page="page"
      :per-page="perPage"
      empty-message="Nenhum produto cadastrado no catálogo."
      @page-change="handlePageChange"
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-mono text-xs text-slate-700">
          <div class="font-semibold text-slate-900">{{ item.sku }}</div>
          <div v-if="item.barcode" class="text-slate-400">EAN: {{ item.barcode }}</div>
        </td>
        <td class="px-4 py-3">
          <div class="font-medium text-slate-900">{{ item.name }}</div>
          <div v-if="item.isSupply" class="text-xs text-amber-600 font-semibold">Peça / Insumo Técnico</div>
        </td>
        <td class="px-4 py-3 text-slate-600">{{ item.category?.name || '—' }}</td>
        <td class="px-4 py-3 text-slate-600">{{ item.brand?.name || '—' }}</td>
        <td class="px-4 py-3 font-semibold text-slate-900">{{ formatCurrency(item.salePrice) }}</td>
        <td class="px-4 py-3 text-slate-500">{{ formatCurrency(item.costPrice) }}</td>
        <td class="px-4 py-3">
          <span
            class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ item.active ? 'Ativo' : 'Inativo' }}
          </span>
        </td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <RouterLink
              :to="`/erp/produtos/${item.id}/editar`"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-900"
            >
              Editar
            </RouterLink>
            <span class="text-slate-300">|</span>
            <button
              type="button"
              class="text-xs font-semibold text-red-600 hover:text-red-900"
              @click="confirmDelete(item)"
            >
              Excluir
            </button>
          </div>
        </td>
      </template>
    </DataGrid>

    <!-- Delete Confirmation Dialog -->
    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Produto"
      :message="`Tem certeza que deseja excluir o produto '${productToDelete?.name}'? O produto não será mais exibido no catálogo.`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
