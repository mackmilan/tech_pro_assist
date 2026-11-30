<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import api from '../api/client';
import type { ProductFiscalAttribute } from '../types';
import DataGrid from '../components/DataGrid.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';

const fiscalAttributes = ref<ProductFiscalAttribute[]>([]);
const search = ref('');
const loading = ref(true);

const showDeleteDialog = ref(false);
const itemToDelete = ref<ProductFiscalAttribute | null>(null);

const columns = [
  { key: 'target', label: 'Vínculo (Produto / Categoria)' },
  { key: 'ncm', label: 'NCM' },
  { key: 'cest', label: 'CEST' },
  { key: 'cfop', label: 'CFOP' },
  { key: 'icmsCst', label: 'CST ICMS' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadData() {
  loading.value = true;
  try {
    const res = await api.get('/product-fiscal-attributes', { params: { search: search.value || undefined } });
    fiscalAttributes.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar parâmetros fiscais:', err);
  } finally {
    loading.value = false;
  }
}

function confirmDelete(item: ProductFiscalAttribute) {
  itemToDelete.value = item;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!itemToDelete.value) return;
  try {
    await api.delete(`/product-fiscal-attributes/${itemToDelete.value.id}`);
    showDeleteDialog.value = false;
    itemToDelete.value = null;
    loadData();
  } catch (err) {
    console.error('Erro ao excluir atributo fiscal:', err);
  }
}

onMounted(loadData);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Fiscal</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Atributos Fiscais de Produtos</h1>
        <p class="text-sm text-slate-500">Parâmetros tributários padrão por produto ou categoria para emissão fiscal.</p>
      </div>
      <RouterLink
        to="/erp/atributos-fiscais-produto/novo"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
      >
        + Novo Parâmetro Fiscal
      </RouterLink>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar por produto, categoria ou NCM..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadData"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="fiscalAttributes"
      :loading="loading"
      empty-message="Nenhum parâmetro fiscal cadastrado."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">
          <span v-if="item.product" class="text-indigo-700">📦 Produto: {{ item.product.name }}</span>
          <span v-else-if="item.category" class="text-purple-700">🏷️ Categoria: {{ item.category.name }}</span>
          <span v-else class="text-slate-500">Geral</span>
        </td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.ncm || '—' }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.cest || '—' }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.cfop || '—' }}</td>
        <td class="px-4 py-3 font-mono text-xs text-slate-700">{{ item.icmsCst || '—' }}</td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <RouterLink
              :to="`/erp/atributos-fiscais-produto/${item.id}/editar`"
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

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Parâmetro Fiscal"
      message="Tem certeza que deseja remover esta regra fiscal?"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
