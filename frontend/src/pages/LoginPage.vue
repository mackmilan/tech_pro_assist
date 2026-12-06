<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const authStore = useAuthStore();

const email = ref('alex.morgan@techassistpro.com');
const password = ref('Demo123!');

async function handleSubmit() {
  const success = await authStore.login({
    email: email.value,
    password: password.value,
  });
  if (success) {
    router.push('/erp');
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl border border-slate-100">
      <!-- Header -->
      <div class="text-center">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-600 text-2xl font-bold text-white shadow-md">
          TA
        </div>
        <h1 class="mt-4 text-2xl font-bold tracking-tight text-slate-900">Tech Assist Pro</h1>
        <p class="mt-1 text-sm text-slate-500">ERP Module · Local SQLite Authentication</p>
      </div>

      <!-- Alert Error -->
      <div v-if="authStore.error" class="mt-6 rounded-lg bg-red-50 p-3.5 text-sm font-medium text-red-700 border border-red-200">
        {{ authStore.error }}
      </div>

      <!-- Form -->
      <form class="mt-6 space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm font-semibold text-slate-700">Email</label>
          <input
            v-model="email"
            type="email"
            required
            placeholder="alex.morgan@techassistpro.com"
            class="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label class="block text-sm font-semibold text-slate-700">Password</label>
          <input
            v-model="password"
            type="password"
            required
            placeholder="••••••••"
            class="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <button
          type="submit"
          :disabled="authStore.loading"
          class="mt-2 flex w-full justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          <span v-if="authStore.loading">Signing in...</span>
          <span v-else>Sign In</span>
        </button>
      </form>

      <!-- Tip info -->
      <div class="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200 text-center">
        <p class="font-medium text-slate-700">Default credentials:</p>
        <p class="mt-0.5 font-mono text-slate-600">alex.morgan@techassistpro.com / Demo123!</p>
      </div>
    </div>
  </div>
</template>
