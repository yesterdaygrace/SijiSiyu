<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { usePostPreview } from "~/composables/usePostPreview";
import { splitPostText } from "~/composables/postParts";
import { copyToClipboard, cleanThreadsUrl } from "~/composables/useClipboard";
import { useToast } from "~/composables/useToast";

const { previewPost, closePreview } = usePostPreview();
const { showToast } = useToast();
const dialog = ref<HTMLElement | null>(null);
const copied = ref(false);

// Threads order: like, reply, repost, share.
const STAT_ICONS = [
  { label: "Likes", path: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' },
  { label: "Replies", path: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>' },
  { label: "Reposts", path: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>' },
  { label: "Shares", path: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>' },
];

const parts = computed(() => (previewPost.value ? splitPostText(previewPost.value.text, previewPost.value.username) : { body: "", counts: [] }));
const stats = computed(() => STAT_ICONS.map((s, i) => ({ ...s, count: parts.value.counts[i] })));
const initials = computed(() => previewPost.value?.username.replace(/^@/, "").slice(0, 2).toUpperCase() || "TH");

const formattedDate = computed(() => {
  const raw = previewPost.value?.timestamp || previewPost.value?.savedAt;
  if (!raw) return "";
  const d = new Date(raw);
  return isNaN(d.getTime()) ? raw : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
});

async function copyLink() {
  if (!previewPost.value) return;
  if (await copyToClipboard(cleanThreadsUrl(previewPost.value.permalink))) {
    copied.value = true;
    showToast("Threads link copied to clipboard", "success");
    setTimeout(() => (copied.value = false), 2000);
  } else {
    showToast("Failed to copy link", "warning");
  }
}

watch(previewPost, async (p) => {
  if (p) {
    await nextTick();
    dialog.value?.focus();
  }
});
</script>

<template>
  <div
    v-if="previewPost"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
    @click.self="closePreview"
    @keydown.esc="closePreview"
  >
    <article
      ref="dialog"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-title"
      class="w-full max-w-xl max-h-[85vh] flex gap-3 p-5 bg-surface border border-line-strong rounded-2xl shadow-2xl animate-slide-in focus:outline-none"
    >
      <div class="w-9 h-9 rounded-full bg-surface-2 border border-line-strong text-white font-extrabold text-[11px] flex items-center justify-center shrink-0">
        {{ initials }}
      </div>

      <div class="flex-1 min-w-0 flex flex-col">
        <header class="flex items-center gap-2">
          <a
            id="preview-title"
            :href="cleanThreadsUrl(previewPost.permalink)"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-sm text-white hover:underline truncate"
          >{{ previewPost.username.replace(/^@/, "") }}</a>
          <span v-if="formattedDate" class="text-sm text-muted shrink-0">{{ formattedDate }}</span>
          <div class="ml-auto flex items-center gap-0.5 shrink-0">
            <button
              @click="copyLink"
              :aria-label="copied ? 'Copied' : 'Copy link'"
              :title="copied ? 'Copied!' : 'Copy clean Threads link'"
              class="p-1.5 rounded-lg text-muted hover:text-white hover:bg-surface-2 transition-colors"
            >
              <svg v-if="copied" class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2.5"><polyline points="20 6 9 17 4 12" /></svg>
              <svg v-else class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            </button>
            <a
              :href="cleanThreadsUrl(previewPost.permalink)"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open on Threads"
              title="Open on Threads"
              class="p-1.5 rounded-lg text-muted hover:text-white hover:bg-surface-2 transition-colors"
            >
              <svg class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
            </a>
            <button
              @click="closePreview"
              aria-label="Close preview"
              class="p-1.5 rounded-lg text-muted hover:text-white hover:bg-surface-2 transition-colors"
            >
              <svg class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </header>

        <p class="mt-1 overflow-y-auto text-[15px] text-white leading-relaxed whitespace-pre-line break-words select-text">{{ parts.body }}</p>

        <footer v-if="parts.counts.length" class="flex items-center gap-5 mt-4 text-muted">
          <span v-for="s in stats" :key="s.label" class="inline-flex items-center gap-1.5 text-[13px]" :title="s.label">
            <svg class="w-[18px] h-[18px] stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="s.path" />
            <span v-if="s.count">{{ s.count }}</span>
            <span class="sr-only">{{ s.label }}</span>
          </span>
        </footer>
      </div>
    </article>
  </div>
</template>
