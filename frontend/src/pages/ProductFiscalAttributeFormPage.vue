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
    error.value = err.response?.data?.message || 'Erro ao carregar dados.';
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
    router.push('/erp/atributos-fiscais-produto');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao salvar parâmetro fiscal.';
  } finally {
    saving.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <div class="max-w-3xl space-y-6">
    <div>
      <RouterLink to="/erp/atributos-fiscais-produto" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Voltar aos Parâmetros Fiscais
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {{ isEdit ? 'Editar Regra Fiscal' : 'Nova Regra Fiscal' }}
      </h1>
      <p class="text-sm text-slate-500">Configuração de tributação padrão por produto ou por categoria.</p>
    </div>

    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5" @submit.prevent="handleSubmit">
      <!-- Target type selector -->
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-2">Vincular Tributação A:</label>
        <div class="flex items-center gap-6">
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.targetType" type="radio" value="product" class="text-indigo-600 focus:ring-indigo-500" />
            <span>Produto Específico</span>
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.targetType" type="radio" value="category" class="text-indigo-600 focus:ring-indigo-500" />
            <span>Categoria Completa</span>
          </label>
        </div>
      </div>

      <div v-if="form.targetType === 'product'">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Produto *</label>
        <SearchableCombobox
          v-model="form.productId"
          :options="products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))"
          placeholder="Selecione o produto..."
        />
      </div>

      <div v-else>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Categoria *</label>
        <SearchableCombobox
          v-model="form.categoryId"
          :options="categories.map(c => ({ value: c.id, label: c.name }))"
          placeholder="Selecione a categoria..."
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-3 pt-2 border-t border-slate-100">
        <div>
          <label class="block text-xs font-semibold text-slate-700">NCM</label>
          <input
            v-model="form.ncm"
            type="text"
            placeholder="Ex: 85171300"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">CEST</label>
          <input
            v-model="form.cest"
            type="text"
            placeholder="Ex: 2105300"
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
          <label class="block text-xs font-semibold text-slate-700">Origem da Mercadoria</label>
          <select
            v-model="form.origin"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="0">0 - Nacional</option>
            <option value="1">1 - Estrangeira (Importação direta)</option>
            <option value="2">2 - Estrangeira (Adquirida no mercado interno)</option>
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
          <label class="block text-xs font-semibold text-slate-700">Alíquota ICMS (%)</label>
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
          to="/erp/atributos-fiscais-produto"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ saving ? 'Salvando...' : 'Salvar Parâmetros' }}
        </button>
      </div>
    </form>
  </div>
</template>
