<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { useSSE } from "~/composables/useSSE";
import { useToast } from "~/composables/useToast";

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  (e: "close"): void;
}>();

const { syncState, triggerSync, cancelSync, resetSync } = useSSE();
const { showToast } = useToast();

const isFullScan = ref(false);
const dialogRef = ref<HTMLElement | null>(null);

// Move focus into the dialog when it opens, and hand it back to the control
// that opened it when the dialog closes.
let previouslyFocused: HTMLElement | null = null;

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      previouslyFocused = document.activeElement as HTMLElement | null;
      await nextTick();
      dialogRef.value?.focus();
    } else {
      previouslyFocused?.focus?.();
      previouslyFocused = null;
    }
  },
);

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

// Escape closes; Tab and Shift+Tab wrap inside the dialog instead of
// reaching the page behind it.
function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    emit("close");
    return;
  }
  if (e.key !== "Tab" || !dialogRef.value) return;

  const items = Array.from(dialogRef.value.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.offsetParent !== null,
  );
  if (items.length === 0) {
    e.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;

  if (e.shiftKey && (active === first || active === dialogRef.value)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

// The total number of saved posts is unknown up front, so the percentage is a
// stage-based estimate: setup stages are fixed, scanning maps scroll progress
// onto 25-90%, then importing and completion.
const STAGE_PERCENT: Record<string, number> = {
  init: 3,
  auth: 8,
  cookies: 12,
  browser: 16,
  navigating: 20,
  scanning: 25,
  importing: 95,
  completed: 100,
};

const STAGE_LABEL: Record<string, string> = {
  init: "Starting",
  auth: "Checking your account",
  cookies: "Reading your Threads login",
  browser: "Opening a hidden browser",
  navigating: "Opening your saved posts",
  scanning: "Collecting saved posts",
  importing: "Saving to your library",
};

const progressPercent = computed(() => {
  const s = syncState.value;
  if (s.step === "scanning" && s.maxScrolls > 0) {
    const ratio = Math.min(s.scroll / s.maxScrolls, 1);
    return Math.round(25 + ratio * 65);
  }
  return STAGE_PERCENT[s.step] ?? 0;
});

const stageLabel = computed(() => STAGE_LABEL[syncState.value.step] ?? "Syncing");

const bookmarkletSnippet = `javascript:(function(){
  const posts = [];
  document.querySelectorAll('div[data-pressable-container="true"], article').forEach(el => {
    const link = el.querySelector('a[href*="/post/"]');
    if (!link) return;
    const permalink = link.href.split('?')[0];
    const userEl = el.querySelector('a[role="link"] span, h2, span');
    const textEl = el.querySelector('div[dir="auto"], span[dir="auto"]');
    posts.push({
      permalink,
      username: userEl ? userEl.innerText.replace('@','') : '',
      text: textEl ? textEl.innerText : '',
      savedAt: new Date().toISOString()
    });
  });
  if (posts.length === 0) { alert('No posts found on this page. Scroll down to load more!'); return; }
  fetch('http://localhost:3000/api/saved-posts/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ posts, source: 'bookmarklet' })
  }).then(r => r.json()).then(d => alert('Synced ' + d.imported + ' posts to your Saved app!'))
    .catch(e => alert('Failed to sync. Make sure Saved server is running at localhost:3000'));
})();`;

async function copyBookmarklet() {
  try {
    await navigator.clipboard.writeText(bookmarkletSnippet);
    showToast("Bookmarklet copied to clipboard!", "success");
  } catch {
    showToast("Could not copy. Allow clipboard access and try again.", "warning");
  }
}

async function handleStart() {
  try {
    await triggerSync(isFullScan.value);
  } catch {}
}

function handleMinimize() {
  emit("close");
  showToast("Sync running in background. You will be notified when complete.", "info");
}

// A click on the backdrop must not dismiss the modal mid-sync by accident.
function handleBackdrop() {
  if (!syncState.value.isRunning) emit("close");
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    @click.self="handleBackdrop"
  >
    <div
      ref="dialogRef"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-dialog-title"
      tabindex="-1"
      class="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto bg-surface border border-line-strong rounded-3xl p-5 sm:p-6 shadow-2xl space-y-6 animate-slide-in focus:outline-none"
      @keydown="onKeydown"
    >
      <!-- Modal Header -->
      <div class="flex items-center justify-between gap-3 pb-4 border-b border-line">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-8 h-8 shrink-0 rounded-xl bg-white text-black flex items-center justify-center font-bold">
            <svg class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
              <path d="M16 16h5v5"/>
            </svg>
          </div>
          <div class="min-w-0">
            <h2 id="sync-dialog-title" class="font-display font-bold text-base text-white">Sync saved posts</h2>
            <div class="text-xs text-muted">Pulls your saved posts from Threads</div>
          </div>
        </div>
        <button
          @click="emit('close')"
          aria-label="Close"
          class="shrink-0 w-11 h-11 -mr-2 flex items-center justify-center text-muted hover:text-white rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <svg class="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <!-- Sync Active State -->
      <div v-if="syncState.isRunning" class="space-y-5">
        <div class="p-5 rounded-2xl bg-oled border border-line-strong space-y-4">
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full bg-white animate-pulse-mono motion-reduce:animate-none" aria-hidden="true" />
            <span class="text-sm font-bold text-white">{{ stageLabel }}</span>
          </div>

          <div class="text-xs text-body leading-relaxed" aria-live="polite">
            {{ syncState.message }}
          </div>

          <!-- Progress Bar (percentage is a stage-based estimate) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs font-mono text-body">
              <span>{{ syncState.scannedCount }} posts collected</span>
              <span class="text-white font-bold">about {{ progressPercent }}%</span>
            </div>
            <div
              class="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden"
              role="progressbar"
              aria-label="Sync progress"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="progressPercent"
            >
              <div
                class="h-full bg-white rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
                :style="{ width: progressPercent + '%' }"
              />
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            @click="cancelSync"
            class="px-4 py-2.5 min-h-11 rounded-xl border border-line hover:border-line-strong text-muted hover:text-white text-xs font-semibold transition-colors"
          >
            Cancel sync
          </button>
          <button
            @click="handleMinimize"
            class="px-5 py-2.5 min-h-11 rounded-xl bg-white text-black font-bold text-xs hover:bg-white/90 transition-colors"
          >
            Keep running in background
          </button>
        </div>
      </div>

      <!-- Error State -->
      <div v-else-if="syncState.step === 'error'" class="space-y-4 text-xs">
        <div class="p-4 rounded-2xl bg-oled border border-line-strong space-y-2">
          <div class="flex items-center gap-2 text-white font-bold text-sm">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{{ syncState.requiresAuth ? "Log in to Threads first" : "Sync didn't finish" }}</span>
          </div>
          <p class="text-body leading-relaxed" role="alert">
            {{ syncState.message || syncState.error }}
          </p>
        </div>

        <a
          v-if="syncState.requiresAuth"
          href="https://www.threads.net/saved"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center justify-between min-h-11 p-3 rounded-xl bg-oled border border-line hover:border-line-strong text-white font-medium transition-colors"
        >
          <span>Open Threads and log in</span>
          <svg class="w-3.5 h-3.5 stroke-current fill-none text-muted" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
        </a>

        <details class="rounded-xl bg-oled border border-line">
          <summary class="min-h-11 flex items-center px-3 cursor-pointer text-body hover:text-white">
            Sync without the automation
          </summary>
          <div class="px-3 pb-3 space-y-2">
            <ol class="list-decimal pl-4 text-muted leading-relaxed space-y-1">
              <li>Copy the bookmarklet below.</li>
              <li>Open <code class="text-white">threads.net/saved</code> and log in.</li>
              <li>Open the browser console (F12), paste the code, and press Enter.</li>
            </ol>
            <button
              @click="copyBookmarklet"
              class="px-3 py-2 min-h-11 bg-white text-black font-bold text-xs rounded-lg hover:bg-white/90"
            >
              Copy bookmarklet
            </button>
          </div>
        </details>

        <div class="flex justify-end gap-2 pt-3 border-t border-line">
          <button
            @click="resetSync"
            class="px-5 py-2.5 min-h-11 rounded-xl bg-white text-black font-bold text-xs hover:bg-white/90"
          >
            Try again
          </button>
        </div>
      </div>

      <!-- Completed State -->
      <div v-else-if="syncState.step === 'completed'" class="space-y-4 text-xs">
        <div class="p-5 rounded-2xl bg-oled border border-line space-y-2 text-center">
          <div class="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center mx-auto">
            <svg class="w-5 h-5 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h3 class="font-display font-bold text-base text-white">Library up to date</h3>
          <div class="text-2xl font-bold font-mono text-white">{{ syncState.importedCount }}</div>
          <p class="text-body leading-relaxed">posts synced from {{ syncState.scannedCount }} collected</p>
        </div>

        <div class="flex justify-end pt-2">
          <button
            @click="emit('close')"
            class="px-5 py-2.5 min-h-11 rounded-xl bg-white text-black font-bold text-xs hover:bg-white/90 transition-colors"
          >
            Done
          </button>
        </div>
      </div>

      <!-- Idle Start State -->
      <div v-else class="space-y-5 text-xs">
        <p class="text-body leading-relaxed">
          Uses your logged-in Threads session in Brave, scrolls through your saved posts, and adds them to your library. Nothing in your library is ever deleted.
        </p>

        <div class="p-4 rounded-2xl bg-oled border border-line">
          <label class="flex items-start gap-3 cursor-pointer">
            <input
              v-model="isFullScan"
              type="checkbox"
              class="mt-0.5 rounded border-line bg-surface accent-white w-4 h-4 cursor-pointer"
            />
            <div>
              <div class="font-semibold text-white">Scan everything</div>
              <div class="text-xs text-muted mt-0.5 leading-relaxed">
                Scrolls to the very end of your saved posts. Takes longer. Leave unchecked to stop after your most recent ones.
              </div>
            </div>
          </label>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-line">
          <button
            @click="emit('close')"
            class="px-4 py-2.5 min-h-11 rounded-xl border border-line hover:border-line-strong text-muted hover:text-white font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            @click="handleStart"
            class="px-5 py-2.5 min-h-11 rounded-xl bg-white text-black font-bold text-xs hover:bg-white/90 transition-colors flex items-center gap-2"
          >
            <svg class="w-3.5 h-3.5 stroke-current fill-none" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
              <path d="M16 16h5v5"/>
            </svg>
            <span>Start sync</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
