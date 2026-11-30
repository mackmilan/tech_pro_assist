<script setup lang="ts">
defineProps<{
  show: boolean;
  title: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
}>();

const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto"
      @click.self="emit('close')"
    >
      <div
        class="w-full rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden my-8"
        :class="{
          'max-w-sm': maxWidth === 'sm',
          'max-w-md': maxWidth === 'md',
          'max-w-lg': !maxWidth || maxWidth === 'lg',
          'max-w-xl': maxWidth === 'xl',
          'max-w-2xl': maxWidth === '2xl',
          'max-w-3xl': maxWidth === '3xl',
          'max-w-4xl': maxWidth === '4xl',
        }"
      >
        <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <h3 class="text-base font-semibold text-slate-900">{{ title }}</h3>
          <button
            type="button"
            class="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            @click="emit('close')"
          >
            ✕
          </button>
        </div>
        <div class="px-6 py-5 max-h-[calc(100vh-14rem)] overflow-y-auto">
          <slot />
        </div>
        <div v-if="$slots.footer" class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
