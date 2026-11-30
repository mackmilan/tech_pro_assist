<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '../api/client';
import type { User } from '../types';
import DataGrid from '../components/DataGrid.vue';
import Modal from '../components/Modal.vue';
import ConfirmationDialog from '../components/ConfirmationDialog.vue';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const users = ref<User[]>([]);
const search = ref('');
const loading = ref(true);

const showModal = ref(false);
const editingUser = ref<User | null>(null);
const form = ref({ name: '', email: '', password: '', active: true });
const modalError = ref('');
const saving = ref(false);

const showDeleteDialog = ref(false);
const userToDelete = ref<User | null>(null);

const columns = [
  { key: 'name', label: 'Nome do Usuário' },
  { key: 'email', label: 'E-mail de Acesso' },
  { key: 'active', label: 'Status' },
  { key: 'actions', label: 'Ações', class: 'text-right' },
];

async function loadUsers() {
  loading.value = true;
  try {
    const res = await api.get('/users', { params: { search: search.value || undefined } });
    users.value = res.data.data || [];
  } catch (err) {
    console.error('Erro ao carregar usuários:', err);
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingUser.value = null;
  form.value = { name: '', email: '', password: '', active: true };
  modalError.value = '';
  showModal.value = true;
}

function openEditModal(user: User) {
  editingUser.value = user;
  form.value = { name: user.name, email: user.email, password: '', active: user.active };
  modalError.value = '';
  showModal.value = true;
}

async function saveUser() {
  if (!form.value.name.trim() || !form.value.email.trim()) {
    modalError.value = 'Nome e e-mail são obrigatórios.';
    return;
  }
  if (!editingUser.value && !form.value.password) {
    modalError.value = 'A senha é obrigatória para novo usuário.';
    return;
  }

  saving.value = true;
  modalError.value = '';

  try {
    if (editingUser.value) {
      await api.put(`/users/${editingUser.value.id}`, {
        name: form.value.name,
        email: form.value.email,
        password: form.value.password ? form.value.password : undefined,
        active: form.value.active,
      });
    } else {
      await api.post('/users', form.value);
    }
    showModal.value = false;
    loadUsers();
  } catch (err: any) {
    modalError.value = err.response?.data?.message || 'Erro ao salvar usuário.';
  } finally {
    saving.value = false;
  }
}

function confirmDelete(user: User) {
  userToDelete.value = user;
  showDeleteDialog.value = true;
}

async function executeDelete() {
  if (!userToDelete.value) return;
  try {
    await api.delete(`/users/${userToDelete.value.id}`);
    showDeleteDialog.value = false;
    userToDelete.value = null;
    loadUsers();
  } catch (err: any) {
    alert(err.response?.data?.message || 'Erro ao excluir usuário.');
  }
}

onMounted(loadUsers);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600">Configurações</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Usuários do Sistema (SQLite)</h1>
        <p class="text-sm text-slate-500">
          Autenticação local com credenciais e senhas criptografadas diretamente no banco SQLite3 (Keycloak removido).
        </p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
        @click="openCreateModal"
      >
        + Novo Usuário
      </button>
    </div>

    <div class="max-w-md">
      <input
        v-model="search"
        type="text"
        placeholder="Buscar usuários por nome ou e-mail..."
        class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        @input="loadUsers"
      />
    </div>

    <DataGrid
      :columns="columns"
      :items="users"
      :loading="loading"
      empty-message="Nenhum usuário cadastrado."
    >
      <template #row="{ item }">
        <td class="px-4 py-3 font-semibold text-slate-900">
          {{ item.name }}
          <span v-if="item.id === authStore.user?.id" class="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
            Você
          </span>
        </td>
        <td class="px-4 py-3 text-slate-600">{{ item.email }}</td>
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
            <template v-if="item.id !== authStore.user?.id">
              <span class="text-slate-300">|</span>
              <button
                type="button"
                class="text-xs font-semibold text-red-600 hover:text-red-900"
                @click="confirmDelete(item)"
              >
                Excluir
              </button>
            </template>
          </div>
        </td>
      </template>
    </DataGrid>

    <Modal
      :show="showModal"
      :title="editingUser ? 'Editar Usuário' : 'Novo Usuário'"
      max-width="md"
      @close="showModal = false"
    >
      <div class="space-y-4">
        <div v-if="modalError" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ modalError }}</div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nome Completo *</label>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="Ex: João da Silva"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">E-mail de Login *</label>
          <input
            v-model="form.email"
            type="email"
            required
            placeholder="joao@infocell.com"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">
            {{ editingUser ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha de Acesso *' }}
          </label>
          <input
            v-model="form.password"
            type="password"
            :placeholder="editingUser ? '••••••••' : 'Mínimo 6 caracteres'"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input v-model="form.active" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Usuário Ativo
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
          @click="saveUser"
        >
          {{ saving ? 'Salvando...' : 'Salvar Usuário' }}
        </button>
      </template>
    </Modal>

    <ConfirmationDialog
      :show="showDeleteDialog"
      title="Excluir Usuário"
      :message="`Tem certeza que deseja excluir o usuário '${userToDelete?.name}'?`"
      confirm-label="Sim, Excluir"
      danger
      @confirm="executeDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
