import { ref } from "vue";
import type { SavedPost } from "./usePosts";

const previewPost = ref<SavedPost | null>(null);

// Shared preview state; rendered by <PostPreviewModal /> in app.vue.
export function usePostPreview() {
  // Clicks on links, buttons, inputs, or a text selection keep their own behavior.
  function openFromClick(e: MouseEvent, post: SavedPost) {
    if ((e.target as HTMLElement).closest("a, button, input, label")) return;
    if (window.getSelection()?.toString()) return;
    previewPost.value = post;
  }
  return { previewPost, openFromClick, closePreview: () => (previewPost.value = null) };
}
