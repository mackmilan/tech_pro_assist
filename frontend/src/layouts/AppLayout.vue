<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
const route = useRoute();

const branches = computed(() => authStore.branches);
const activeBranch = computed(() => authStore.activeBranch);

function onBranchSelect(event: Event) {
  const target = event.target as HTMLSelectElement;
  const branch = branches.value.find((b) => b.id === target.value);
  if (branch) {
    authStore.setActiveBranch(branch);
  }
}

const menuGroups = [
  {
    title: 'ERP & Catálogo',
    items: [
      { name: 'Painel ERP', path: '/erp', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
      { name: 'Produtos', path: '/erp/produtos', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
      { name: 'Importar Produtos', path: '/erp/produtos/importar', icon: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12' },
      { name: 'Categorias', path: '/erp/categorias', icon: 'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z' },
      { name: 'Marcas', path: '/erp/marcas', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
      { name: 'Fornecedores', path: '/erp/fornecedores', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
      { name: 'Condições', path: '/erp/condicoes-produto', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
      { name: 'Atributos & IMEI', path: '/erp/atributos-produto', icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' },
      { name: 'Atributos Fiscais', path: '/erp/atributos-fiscais-produto', icon: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z' },
    ],
  },
  {
    title: 'Operação & Estoque',
    items: [
      { name: 'Compras (Ordens)', path: '/erp/compras', icon: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z' },
      { name: 'Estoque por Filial', path: '/erp/estoque', icon: 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4' },
      { name: 'Inventário & Saldo', path: '/erp/inventario', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
      { name: 'Lançamento Avulso', path: '/erp/estoque/novo-lancamento', icon: 'M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z' },
      { name: 'Localizações', path: '/erp/localizacoes', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z' },
      { name: 'Transferências', path: '/erp/transferencias', icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4' },
    ],
  },
  {
    title: 'Configurações',
    items: [
      { name: 'Filiais', path: '/configuracoes/filiais', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
      { name: 'Usuários (SQLite)', path: '/configuracoes/usuarios', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
    ],
  },
];
</script>

<template>
  <div class="flex h-screen bg-slate-100 overflow-hidden font-sans">
    <!-- Sidebar -->
    <aside class="flex w-64 flex-col border-r border-slate-200 bg-white">
      <!-- Brand Header -->
      <div class="flex h-16 items-center gap-3 border-b border-slate-200 px-5 bg-slate-900 text-white">
        <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white shadow-xs">
          IC
        </div>
        <div>
          <span class="block text-sm font-bold tracking-tight text-white leading-tight">Infocell Gestão</span>
          <span class="block text-xs font-medium text-indigo-300">Módulo ERP</span>
        </div>
      </div>

      <!-- Navigation Links -->
      <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div v-for="group in menuGroups" :key="group.title">
          <p class="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            {{ group.title }}
          </p>
          <ul class="space-y-1">
            <li v-for="item in group.items" :key="item.path">
              <RouterLink
                :to="item.path"
                class="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                :class="
                  route.path === item.path || (item.path !== '/erp' && route.path.startsWith(item.path))
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                "
              >
                <svg
                  class="h-5 w-5 shrink-0 transition-colors"
                  :class="
                    route.path === item.path || (item.path !== '/erp' && route.path.startsWith(item.path))
                      ? 'text-indigo-600'
                      : 'text-slate-400 group-hover:text-slate-600'
                  "
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" :d="item.icon" />
                </svg>
                <span>{{ item.name }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </nav>

      <!-- Sidebar Footer / User info -->
      <div class="border-t border-slate-200 p-3 bg-slate-50">
        <div class="flex items-center justify-between">
          <div class="truncate">
            <p class="text-xs font-semibold text-slate-800 truncate">{{ authStore.user?.name || 'Administrador' }}</p>
            <p class="text-[11px] text-slate-500 truncate">{{ authStore.user?.email || 'admin@infocell.com' }}</p>
          </div>
          <button
            type="button"
            class="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Sair do sistema"
            @click="authStore.logout()"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="flex flex-1 flex-col overflow-hidden">
      <!-- Top Bar -->
      <header class="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
        <div class="flex items-center gap-4">
          <!-- Branch Selector -->
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Filial Ativa:</span>
            <select
              :value="activeBranch?.id || ''"
              class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              @change="onBranchSelect"
            >
              <option v-for="b in branches" :key="b.id" :value="b.id">
                {{ b.name }} ({{ b.code }})
              </option>
            </select>
          </div>
        </div>

        <div class="flex items-center gap-4">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            SQLite3 Local
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200">
            NestJS ERP
          </span>
        </div>
      </header>

      <!-- Scrollable Main View -->
      <main class="flex-1 overflow-y-auto p-6 md:p-8">
        <RouterView />
      </main>
    </div>
  </div>
</template>
