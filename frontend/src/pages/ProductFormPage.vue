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
    error.value = err.response?.data?.message || 'Erro ao carregar dados do produto.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  if (!form.value.name.trim()) {
    error.value = 'Nome do produto é obrigatório.';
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
    router.push('/erp/produtos');
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Erro ao salvar produto.';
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
      <RouterLink to="/erp/produtos" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
        ← Voltar aos Produtos
      </RouterLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {{ isEdit ? 'Editar Produto' : 'Novo Produto' }}
      </h1>
      <p class="text-sm text-slate-500">
        Preencha os dados do item, parâmetros de venda e configurações fiscais.
      </p>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700 border border-red-200">
      {{ error }}
    </div>

    <form class="space-y-6" @submit.prevent="handleSubmit">
      <!-- Section: Dados Principais -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Informações Gerais</h2>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700">Nome do Produto *</label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="Ex: iPhone 15 Pro 128GB Titânio Natural"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">SKU / Código Interno</label>
            <input
              v-model="form.sku"
              type="text"
              placeholder="Deixe em branco para gerar automático"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700">Código de Barras (EAN / UPC)</label>
            <input
              v-model="form.barcode"
              type="text"
              placeholder="7890000000000"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700">Categoria</label>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click="showQuickCategory = true"
              >
                + Nova Categoria
              </button>
            </div>
            <SearchableCombobox
              v-model="form.categoryId"
              :options="categories.map(c => ({ value: c.id, label: c.name }))"
              placeholder="Selecione a categoria..."
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700">Marca</label>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click="showQuickBrand = true"
              >
                + Nova Marca
              </button>
            </div>
            <SearchableCombobox
              v-model="form.brandId"
              :options="brands.map(b => ({ value: b.id, label: b.name }))"
              placeholder="Selecione a marca..."
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700">Descrição do Produto</label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="Especificações técnicas, compatibilidade ou observações..."
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          ></textarea>
        </div>

        <div class="flex flex-wrap items-center gap-6 pt-2">
          <label class="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
            <input v-model="form.active" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Produto Ativo no Catálogo
          </label>
          <label class="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
            <input v-model="form.isSupply" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Insumo / Peça para Assistência Técnica
          </label>
        </div>
      </div>

      <!-- Section: Precificação -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Precificação & Margem</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700">Preço de Venda (R$) *</label>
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
            <label class="block text-xs font-semibold text-slate-700">Preço de Custo Médio (R$)</label>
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

      <!-- Section: Fiscal -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <h2 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Parâmetros Fiscais (NFC-e / NF-e)</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700">NCM</label>
            <input
              v-model="form.fiscal.ncm"
              type="text"
              placeholder="Ex: 85171300"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">CEST</label>
            <input
              v-model="form.fiscal.cest"
              type="text"
              placeholder="Ex: 2105300"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">CFOP Padrão</label>
            <input
              v-model="form.fiscal.cfop"
              type="text"
              placeholder="5102"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Origem da Mercadoria</label>
            <select
              v-model="form.fiscal.origin"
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
              v-model="form.fiscal.icmsCst"
              type="text"
              placeholder="102"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Alíquota ICMS (%)</label>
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
          to="/erp/produtos"
          class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Cancelar
        </RouterLink>
        <button
          type="submit"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {{ saving ? 'Salvando...' : (isEdit ? 'Atualizar Produto' : 'Cadastrar Produto') }}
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
