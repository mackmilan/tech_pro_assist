<script setup lang="ts">
defineProps<{
  columns: Array<{ key: string; label: string; class?: string }>;
  items: any[];
  loading?: boolean;
  emptyMessage?: string;
  total?: number;
  page?: number;
  perPage?: number;
}>();

const emit = defineEmits<{
  pageChange: [page: number];
}>();
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <tr>
            <th
              v-for="col in columns"
              :key="col.key"
              class="px-4 py-3.5"
              :class="col.class"
            >
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <tr v-if="loading">
            <td :colspan="columns.length" class="px-4 py-8 text-center text-slate-500">
              <div class="inline-flex items-center gap-2">
                <svg class="h-5 w-5 animate-spin text-indigo-600" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>Carregando dados...</span>
              </div>
            </td>
          </tr>
          <tr v-else-if="items.length === 0">
            <td :colspan="columns.length" class="px-4 py-12 text-center text-slate-500">
              <div class="flex flex-col items-center justify-center">
                <svg class="h-10 w-10 text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
                </svg>
                <span>{{ emptyMessage || 'Nenhum registro encontrado.' }}</span>
              </div>
            </td>
          </tr>
          <tr
            v-for="(item, idx) in items"
            :key="item.id || idx"
            class="hover:bg-slate-50/75 transition-colors"
          >
            <slot name="row" :item="item" :index="idx">
              <td
                v-for="col in columns"
                :key="col.key"
                class="px-4 py-3 text-slate-700"
                :class="col.class"
              >
                {{ item[col.key] }}
              </td>
            </slot>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div
      v-if="total !== undefined && perPage && total > perPage"
      class="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500"
    >
      <div>
        Mostrando <span class="font-medium text-slate-700">{{ ((page || 1) - 1) * perPage + 1 }}</span> a
        <span class="font-medium text-slate-700">{{ Math.min((page || 1) * perPage, total) }}</span> de
        <span class="font-medium text-slate-700">{{ total }}</span> resultados
      </div>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="(page || 1) <= 1"
          class="rounded border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          @click="emit('pageChange', (page || 1) - 1)"
        >
          Anterior
        </button>
        <span class="px-2 font-medium text-slate-700">{{ page || 1 }} / {{ Math.ceil(total / perPage) }}</span>
        <button
          type="button"
          :disabled="(page || 1) >= Math.ceil(total / perPage)"
          class="rounded border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          @click="emit('pageChange', (page || 1) + 1)"
        >
          Próxima
        </button>
      </div>
    </div>
  </div>
</template>
