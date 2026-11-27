import { ref } from "vue";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
}

const confirmState = ref<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);

// In-app replacement for window.confirm(); rendered by <ConfirmDialog /> in app.vue.
export function useConfirm() {
  function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
    confirmState.value?.resolve(false);
    return new Promise((resolve) => {
      confirmState.value = { ...opts, resolve };
    });
  }

  function answer(ok: boolean) {
    confirmState.value?.resolve(ok);
    confirmState.value = null;
  }

  return { confirmState, confirmDialog, answer };
}
