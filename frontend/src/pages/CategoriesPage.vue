<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { Category } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import SearchableCombobox from '../components/SearchableCombobox.vue';

const categories = ref<Category[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingCategory = ref<Category | null>(null);
const form = ref({ name: '', parentId: null as string | null });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const categoryToDelete = ref<Category | null>(null);

const columns = [
  { key: 'name', label: 'Nome da Categoria' },
  { key: 'parent', label: 'Categoria Pai' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadCategories() {
  loading.value = true;
  try {
    const res = await api.get('/categories', { params: { search: search.value || undefined } });
    categories.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar categorias:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingCategory.value = null;
  form.value = { name: '', parentId: null };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(category: Category) {
  editingCategory.value = category;
  form.value = { name: category.name, parentId: category.parentId || null };
  modalError.value = '';
  showModal.value = true;
}

async function saveCategory() {
  if (!form.value.name.trim()) {
    modalError.value = 'Nome da categoria é obrigatório.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    if (editingCategory.value) {
      await api.put(`/categories/${editingCategory.value.id}`, {
        name: form.value.name,
        parent_id: form.value.parentId || null,
      });
    } else {
      await api.post('/categories', {
        name: form.value.name,
        parent_id: form.value.parentId || null,
      });
    }
    showModal.value = false;
    loadCategories();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar categoria.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(category: Category) {
  categoryToDelete.value = category;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!categoryToDelete.value) return;
  try {
    await api.delete(`/categories/${categoryToDelete.value.id}`);
    showDeleteDialog.value = false;
    categoryToDelete.value = null;
    loadCategories();
  } catch (err) {
    console.error('Erro ao excluir categoria:', err);
  }
}

onMounted(loadCategories);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Cadastros</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Categorias de Produtos</h1>
        <p class="text-sm text-slate-500">Organize os produtos em hierarquias e grupos.</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Nova Categoria
      </button>
    </div>

    <!-- Search -->
    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar categorias..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadCategories"
      />
    </div>

    <!-- Table -->
    <DataGrid
      :columns="columns"
      :items="categories"
      :loading="loading"
      empty-message="Nenhuma categoria cadastrada."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">{{ item.name }}</td>
        <td class="px-4 py-3 text-slate-600">
          <span v-if="item.parent" class="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700 font-medium">
            {{ item.parent.name }}
          </span>
          <span v-else class="text-slate-400 text-xs">Principal (Raiz)</span>
        </td>
        <td class="px-4 py-3 text-right">
          <div class="inline-flex items-center gap-2">
            <button
              type="button"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-900"
              @click="openEditModal(item)"
            >
              Editar
            </button>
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

    <!-- Modal Form -->
    <Modal
      :show="showModal"
      :title="editingCategory ? 'Editar Categoria' : 'Nova Categoria'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome da Categoria *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: Carregadores e Cabos"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Categoria Superior (Opcional)</label>
          <SearchableCombobox
            v-model="form.parentId"
            :options="[{ value: '', label: 'Nenhuma (Categoria Principal)' }, ...categories.filter(c => c.id !== editingCategory?.id).map(c => ({ value: c.id, label: c.name }))]"
            placeholder="Selecione categoria pai..."
          />
        </div>
      </div>
      <template #footer>
        <button
          type="button"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          @click="showModal = false"
        >
          Cancelar
        </button>
        <button
          type="button"
          :disabled="saving"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          @click="saveCategory"
        >
          {{ saving ? 'Salvando...' : 'Salvar' }}
        </button>
      </template>
    </Modal>

    <!-- Confirmation Dialog -->
    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Categoria"
      :message="`Tem certeza que deseja excluir a categoria '${categoryToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
