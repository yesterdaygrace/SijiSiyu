<script setup lang="ts">
import { ref, watch, nextTick } from "vue";
import { useConfirm } from "~/composables/useConfirm";

const { confirmState, answer } = useConfirm();
const confirmBtn = ref<HTMLButtonElement | null>(null);

watch(confirmState, async (s) => {
  if (s) {
    await nextTick();
    confirmBtn.value?.focus();
  }
});
</script>

<template>
  <div
    v-if="confirmState"
    class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    @click.self="answer(false)"
    @keydown.esc="answer(false)"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      class="w-full max-w-sm bg-surface border border-line-strong rounded-2xl p-6 shadow-2xl space-y-4 animate-slide-in"
    >
      <div class="flex items-start gap-3">
        <div class="w-8 h-8 rounded-lg bg-surface-2 border border-line-strong text-white flex items-center justify-center shrink-0">
          <svg class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </div>
        <div class="min-w-0">
          <h2 id="confirm-title" class="font-display font-bold text-base text-white">{{ confirmState.title }}</h2>
          <p id="confirm-message" class="text-xs text-muted mt-1 leading-relaxed whitespace-pre-line break-words">{{ confirmState.message }}</p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-line text-xs">
        <button
          type="button"
          @click="answer(false)"
          class="px-4 py-2 rounded-xl border border-line hover:border-line-strong text-muted hover:text-white font-medium transition-colors"
        >
          Cancel
        </button>
        <button
          ref="confirmBtn"
          type="button"
          @click="answer(true)"
          class="px-5 py-2 rounded-xl bg-white text-black font-extrabold hover:bg-[#e5e5e5] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          {{ confirmState.confirmLabel || "Delete" }}
        </button>
      </div>
    </div>
  </div>
</template>
