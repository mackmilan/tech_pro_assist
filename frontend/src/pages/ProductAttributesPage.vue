<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { ProductAttribute, Category } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import SearchableCombobox from '../components/SearchableCombobox.vue';

const attributes = ref<ProductAttribute[]>([]);
const categories = ref<Category[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingAttr = ref<ProductAttribute | null>(null);
const form = ref({
  name: '',
  type: 'texto',
  optionsText: '',
  required: false,
  differentiate_stock: false,
  per_unit: false,
  active: true,
  category_ids: [] as string[],
});
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const attrToDelete = ref<ProductAttribute | null>(null);

const columns = [
  { key: 'name', label: 'Nome do Atributo' },
  { key: 'type', label: 'Tipo de Dado' },
  { key: 'differentiateStock', label: 'Diferencia Estoque?' },
  { key: 'perUnit', label: 'Rastreio Unitário (IMEI)?' },
  { key: 'active', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadData() {
  loading.value = true;
  try {
    const [attrRes, catRes] = await Promise.all([
      api.get('/product-attributes', { params: { search: search.value || undefined } }),
      api.get('/categories'),
    ]);
    attributes.value = attrRes.data.data || [];
    categories.value = catRes.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar atributos:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingAttr.value = null;
  form.value = {
    name: '',
    type: 'texto',
    optionsText: '',
    required: false,
    differentiate_stock: false,
    per_unit: false,
    active: true,
    category_ids: [],
  };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(attr: ProductAttribute) {
  editingAttr.value = attr;
  form.value = {
    name: attr.name,
    type: attr.type,
    optionsText: (attr.options || []).join(', '),
    required: attr.required,
    differentiate_stock: attr.differentiateStock,
    per_unit: attr.perUnit,
    active: attr.active,
    category_ids: (attr.categories || []).map((c) => c.id),
  };
  modalError.value = '';
  showModal.value = true;
}

async function saveAttribute() {
  if (!form.value.name.trim()) {
    modalError.value = 'Nome do atributo é obrigatório.';
    return;
  }
  saving.value = true;
  modalError.value = '';

  const options = form.value.optionsText
    ? form.value.optionsText.split(',').map((o) => o.trim()).filter(Boolean)
    : [];

  const payload = {
    name: form.value.name,
    type: form.value.type,
    options: options.length > 0 ? options : null,
    required: form.value.required,
    differentiate_stock: form.value.differentiate_stock,
    per_unit: form.value.per_unit,
    active: form.value.active,
    category_ids: form.value.category_ids,
  };

  try {
    if (editingAttr.value) {
      await api.put(`/product-attributes/${editingAttr.value.id}`, payload);
    } else {
      await api.post('/product-attributes', payload);
    }
    showModal.value = false;
    loadData();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar atributo.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(attr: ProductAttribute) {
  attrToDelete.value = attr;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!attrToDelete.value) return;
  try {
    await api.delete(`/product-attributes/${attrToDelete.value.id}`);
    showDeleteDialog.value = false;
    attrToDelete.value = null;
    loadData();
  } catch (err) {
    console.error('Erro ao excluir atributo:', err);
  }
}

onMounted(loadData);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">ERP · Cadastros</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Atributos Dinâmicos e IMEI</h1>
        <p class="text-sm text-slate-500">Defina atributos personalizados como IMEI, cor, capacidade e especificações.</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Novo Atributo
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar atributos..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadData"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="attributes"
      :loading="loading"
      empty-message="Nenhum atributo cadastrado."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">
          {{ item.name }}
          <div v-if="item.required" class="text-[11px] text-amber-600 font-normal">Preenchimento obrigatório</div>
        </td>
        <td class="px-4 py-3 text-slate-600 capitalize font-mono text-xs">{{ item.type.replace('_', ' ') }}</td>
        <td class="px-4 py-3">
          <span
            class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="item.differentiateStock ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ item.differentiateStock ? 'Sim (Variação)' : 'Não' }}
          </span>
        </td>
        <td class="px-4 py-3">
          <span
            class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="item.perUnit ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ item.perUnit ? 'Sim (Serial/IMEI)' : 'Geral' }}
          </span>
        </td>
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

    <Modal
      :show="showModal"
      :title="editingAttr ? 'Editar Atributo' : 'Novo Atributo'"
      max-width="lg"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome do Atributo *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: IMEI 1 ou Capacidade de Memória"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700">Tipo de Dado</label>
            <select
              v-model="form.type"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="texto">Texto Livre</option>
              <option value="numero">Número</option>
              <option value="selecao_unica">Seleção Única (Dropdown)</option>
              <option value="selecao_multipla">Múltipla Escolha</option>
              <option value="booleano">Sim / Não (Booleano)</option>
            </select>
          </div>

          <div v-if="form.type === 'selecao_unica' || form.type === 'selecao_multipla'">
            <label class="block text-xs font-semibold text-slate-700">Opções (separadas por vírgula)</label>
            <input
              v-model="form.optionsText"
              type="text"
              placeholder="Ex: 64GB, 128GB, 256GB"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div class="space-y-2 pt-2 border-t border-slate-100">
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.per_unit" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <span>Rastreamento unitário individual (ex: IMEI, número de série por aparelho físico)</span>
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.differentiate_stock" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <span>Diferencia estoque / gera variação de saldo (ex: Cor, Voltagem)</span>
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.required" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <span>Obrigatório no cadastro ou entrada</span>
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.active" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <span>Atributo Ativo</span>
          </label>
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
          @click="saveAttribute"
        >
          {{ saving ? 'Salvando...' : 'Salvar Atributo' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Atributo"
      :message="`Tem certeza que deseja excluir o atributo '${attrToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
