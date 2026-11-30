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
    console.error('Erro ao carregar estatísticas:', err);
  } finally {
    loading.value = false;
  }
});

const cards = [
  {
    title: 'Catálogo de Produtos',
    desc: 'Celulares, peças, acessórios e controle unitário por IMEI.',
    link: '/erp/produtos',
    actionText: 'Gerenciar Produtos →',
  },
  {
    title: 'Compras & Recebimento',
    desc: 'Ordens de compra com fornecedores e conferência física com bipagem de IMEI.',
    link: '/erp/compras',
    actionText: 'Ver Compras →',
  },
  {
    title: 'Estoque por Filial',
    desc: 'Saldos, unidades e endereçamento físico nas localizações da filial.',
    link: '/erp/estoque',
    actionText: 'Consultar Estoque →',
  },
  {
    title: 'Transferências entre Filiais',
    desc: 'Rastreamento de transferências com status pendente, em trânsito e concluído.',
    link: '/erp/transferencias',
    actionText: 'Ver Transferências →',
  },
  {
    title: 'Lançamento Avulso (Entrada)',
    desc: 'Entrada de aparelhos seminovos comprados no balcão e peças avulsas.',
    link: '/erp/estoque/novo-lancamento',
    actionText: 'Novo Lançamento →',
  },
  {
    title: 'Auditoria de Inventário',
    desc: 'Conferência física rápida de saldo e pesquisa de aparelhos por código de barras/IMEI.',
    link: '/erp/inventario',
    actionText: 'Abrir Inventário →',
  },
];
</script>

<template>
  <div class="space-y-8">
    <!-- Header -->
    <div>
      <p class="text-sm font-semibold uppercase tracking-wider text-indigo-600">Módulo</p>
      <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">ERP & Gestão de Estoque</h1>
      <p class="mt-2 text-sm text-slate-600">
        Gerencie compras, catálogo de produtos, estoque multi-filial e movimentações na filial
        <strong class="text-indigo-700">{{ authStore.activeBranch?.name || 'Matriz' }}</strong>.
      </p>
    </div>

    <!-- Quick Stats -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Produtos no Catálogo</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.products }}</p>
        <RouterLink to="/erp/produtos" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Ver todos os produtos →
        </RouterLink>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Ordens de Compra</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.purchaseOrders }}</p>
        <RouterLink to="/erp/compras" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Ver pedidos de compra →
        </RouterLink>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Localizações de Estoque</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.locations }}</p>
        <RouterLink to="/erp/localizacoes" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Gerenciar localizações →
        </RouterLink>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Transferências</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ loading ? '...' : stats.transfers }}</p>
        <RouterLink to="/erp/transferencias" class="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Acompanhar trânsito →
        </RouterLink>
      </div>
    </div>

    <!-- Modules Grid -->
    <div>
      <h2 class="text-lg font-bold text-slate-900 mb-4">Rotinas Operacionais do ERP</h2>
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
              <span class="text-xs font-medium text-slate-400">Operação</span>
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
