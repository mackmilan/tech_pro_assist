import { defineStore } from 'pinia';
import api from '../api/client';
import type { User, Branch } from '../types';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user') || 'null') as User | null,
    token: localStorage.getItem('token') || '',
    activeBranch: JSON.parse(localStorage.getItem('activeBranch') || 'null') as Branch | null,
    branches: [] as Branch[],
    loading: false,
    error: '',
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
  },

  actions: {
    async login(credentials: { email: string; password: string }) {
      this.loading = true;
      this.error = '';
      try {
        const response = await api.post('/auth/login', credentials);
        this.token = response.data.access_token;
        this.user = response.data.user;
        localStorage.setItem('token', this.token);
        localStorage.setItem('user', JSON.stringify(this.user));
        await this.loadBranches();
        return true;
      } catch (err: any) {
        this.error = err.response?.data?.message || 'Falha na autenticação. Verifique suas credenciais.';
        return false;
      } finally {
        this.loading = false;
      }
    },

    async fetchCurrentUser() {
      if (!this.token) return;
      try {
        const response = await api.get('/auth/me');
        this.user = response.data;
        localStorage.setItem('user', JSON.stringify(this.user));
      } catch (err) {
        this.logout();
      }
    },

    async loadBranches() {
      try {
        const res = await api.get('/branches', { params: { all: true } });
        this.branches = res.data.data || [];
        if (!this.activeBranch && this.branches.length > 0) {
          this.setActiveBranch(this.branches[0]);
        }
      } catch (err) {
        console.error('Erro ao carregar filiais:', err);
      }
    },

    setActiveBranch(branch: Branch) {
      this.activeBranch = branch;
      localStorage.setItem('activeBranch', JSON.stringify(branch));
    },

    logout() {
      this.user = null;
      this.token = '';
      this.activeBranch = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('activeBranch');
      window.location.href = '/login';
    },
  },
});
