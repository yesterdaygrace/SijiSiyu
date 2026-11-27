import { ref, computed } from "vue";
import { useToast } from "./useToast";
import { useCollections } from "./useCollections";
import { countKeyword } from "./keywordTags";

export interface SavedPost {
  permalink: string;
  threadId?: string | null;
  username: string;
  text: string;
  timestamp?: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
  savedAt?: string | null;
  source?: string;
  category?: string;
  filter?: string;
  collections?: string[];
  isNew?: boolean;
}

export const SAMPLE_POSTS: SavedPost[] = [
  {
    permalink: "https://www.threads.net/@buildwithgo/post/C-go-patterns-101",
    username: "buildwithgo",
    text: "Go concurrency patterns I keep coming back to: practical collection of patterns for goroutines, channels, cancellation, and keeping concurrent code understandable. The best abstraction is usually the one your teammate can reason about at 2 AM.",
    timestamp: "2026-10-13T10:00:00Z",
    savedAt: "2026-10-13T12:00:00Z",
  },
  {
    permalink: "https://www.threads.net/@minimal.product/post/C-minimal-interface-102",
    username: "minimal.product",
    text: "A good interface knows when to get out of the way. Whitespace is not wasted space. Clear hierarchy, restrained color, and fewer competing actions make the important thing easier to find. Design for the task, not for the screenshot.",
    timestamp: "2026-10-12T14:30:00Z",
    savedAt: "2026-10-12T16:00:00Z",
  },
  {
    permalink: "https://www.threads.net/@read.more/post/C-pragmatic-programmer-104",
    username: "read.more",
    text: "The Pragmatic Programmer — notes worth revisiting: Care about your craft, automate repetitive work, and make reversible decisions where uncertainty is high. Small habits compound, especially when the codebase outlives the original plan.",
    timestamp: "2026-10-10T09:15:00Z",
    savedAt: "2026-10-10T11:00:00Z",
  },
  {
    permalink: "https://www.threads.net/@sideproject.club/post/C-tiny-tool-portfolio-107",
    username: "sideproject.club",
    text: "A tiny tool can be a better portfolio project: Pick a real irritation, keep the scope brutally small, finish the boring edges, and write down why you made each trade-off. A complete small tool often says more than a giant unfinished clone.",
    timestamp: "2026-10-07T18:00:00Z",
    savedAt: "2026-10-07T19:30:00Z",
  },
];

const posts = ref<SavedPost[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const searchQuery = ref("");
const activeFilter = ref("all");
const keywordFilters = ref<string[]>([]); // all selected keywords must appear (AND)
const mediaFilter = ref<"all" | "media" | "text" | "links">("all");
const dateFilter = ref<"all" | "today" | "week" | "month">("all");
const currentSort = ref<"recent_saved" | "oldest_saved" | "newest_post" | "oldest_post" | "author_asc">("recent_saved");
const viewMode = ref<"grid" | "list">("list");
const currentPage = ref(1);
const itemsPerPage = ref(12);
const selectedPermalinks = ref<string[]>([]);

export function usePosts() {
  const { showToast } = useToast();
  const { fetchCollections } = useCollections();

  async function fetchPosts() {
    isLoading.value = true;
    try {
      const data = await $fetch<{ posts: SavedPost[]; total: number }>("/api/saved-posts", {
        params: {
          limit: 200,
          offset: 0,
          sort: currentSort.value,
        },
      });

      // Collections come from the server only; the client never guesses them.
      posts.value = (data.posts || []).map((p) => ({
        ...p,
        collections: Array.isArray(p.collections) ? [...p.collections] : [],
      }));
      totalCount.value = data.total;
      // Keep pill counts and the post list from the same moment.
      await fetchCollections();
    } catch (err: any) {
      console.warn("Could not fetch posts:", err?.message || err);
    } finally {
      isLoading.value = false;
    }
  }

  async function deletePost(permalink: string) {
    try {
      await $fetch("/api/saved-posts", {
        method: "DELETE",
        params: { permalink },
      });
      posts.value = posts.value.filter((p) => p.permalink !== permalink);
      selectedPermalinks.value = selectedPermalinks.value.filter((p) => p !== permalink);
      totalCount.value = Math.max(0, totalCount.value - 1);
      showToast("Post removed from local library", "info");
    } catch (err: any) {
      showToast("Failed to delete post: " + (err?.data?.message || err.message), "warning");
    }
  }

  function toggleSelected(permalink: string) {
    const i = selectedPermalinks.value.indexOf(permalink);
    if (i >= 0) selectedPermalinks.value.splice(i, 1);
    else selectedPermalinks.value.push(permalink);
  }

  function clearSelection() {
    selectedPermalinks.value = [];
  }

  // shortcut: one DELETE request per post; add a batch endpoint if bulk deletes get large.
  async function deleteSelected() {
    const targets = [...selectedPermalinks.value];
    const results = await Promise.allSettled(
      targets.map((permalink) => $fetch("/api/saved-posts", { method: "DELETE", params: { permalink } })),
    );
    const removed = new Set(targets.filter((_, i) => results[i].status === "fulfilled"));
    posts.value = posts.value.filter((p) => !removed.has(p.permalink));
    selectedPermalinks.value = selectedPermalinks.value.filter((p) => !removed.has(p));
    totalCount.value = Math.max(0, totalCount.value - removed.size);
    const failed = targets.length - removed.size;
    if (failed) showToast(`Removed ${removed.size} posts, ${failed} failed`, "warning");
    else showToast(`Removed ${removed.size} posts from local library`, "info");
  }

  async function syncPosts(inputPosts: SavedPost[], completeScan = false, source = "manual-import") {
    try {
      const res = await $fetch<{ imported: number; total: number }>("/api/saved-posts/sync", {
        method: "POST",
        body: {
          posts: inputPosts,
          completeScan,
          source,
        },
      });
      await fetchPosts();
      showToast(`Imported ${res.imported} saved posts`, "success");
      return res;
    } catch (err: any) {
      showToast("Sync failed: " + (err?.data?.message || err.message), "warning");
      throw err;
    }
  }

  async function populateSamplePosts() {
    return await syncPosts(SAMPLE_POSTS, false, "sample-data");
  }

  // Filtered & Sorted list
  const filteredPosts = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    const filter = activeFilter.value;
    const media = mediaFilter.value;
    const dateRange = dateFilter.value;

    const now = Date.now();
    const ONE_DAY = 24 * 60 * 60 * 1000;

    let list = posts.value.filter((p) => {
      // 1. Collection filter
      if (filter === "uncategorized") {
        if (p.collections && p.collections.length > 0) return false;
      } else if (filter !== "all") {
        if (!p.collections?.includes(filter)) return false;
      }

      if (keywordFilters.value.some((kw) => !countKeyword(p.text, kw))) return false;

      // 2. Media filter
      if (media === "media") {
        const hasMedia = Boolean(
          p.mediaUrl ||
          p.thumbnailUrl ||
          (p.mediaType && p.mediaType.toUpperCase() !== "TEXT") ||
          /\.(jpg|jpeg|png|gif|webp|mp4|mov)/i.test(p.text),
        );
        if (!hasMedia) return false;
      } else if (media === "text") {
        const hasMedia = Boolean(
          p.mediaUrl ||
          p.thumbnailUrl ||
          (p.mediaType && p.mediaType.toUpperCase() !== "TEXT"),
        );
        if (hasMedia) return false;
      } else if (media === "links") {
        const hasLinks = /\bhttps?:\/\/\S+/i.test(p.text);
        if (!hasLinks) return false;
      }

      // 3. Date range filter
      if (dateRange !== "all") {
        const timeStr = p.savedAt || p.timestamp;
        if (timeStr) {
          const itemTime = new Date(timeStr).getTime();
          if (!isNaN(itemTime)) {
            const age = now - itemTime;
            if (dateRange === "today" && age > ONE_DAY) return false;
            if (dateRange === "week" && age > 7 * ONE_DAY) return false;
            if (dateRange === "month" && age > 30 * ONE_DAY) return false;
          }
        }
      }

      // 4. Search query
      if (q) {
        const haystack = `${p.username} ${p.text} ${p.category || ""} ${p.permalink} ${(p.collections || []).join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      const aSaved = a.savedAt || a.timestamp || "";
      const bSaved = b.savedAt || b.timestamp || "";
      const aTime = a.timestamp || a.savedAt || "";
      const bTime = b.timestamp || b.savedAt || "";

      switch (currentSort.value) {
        case "oldest_saved":
          return aSaved.localeCompare(bSaved);
        case "newest_post":
          return bTime.localeCompare(aTime);
        case "oldest_post":
          return aTime.localeCompare(bTime);
        case "author_asc":
          return a.username.localeCompare(b.username, undefined, { sensitivity: "base" });
        case "recent_saved":
        default:
          return bSaved.localeCompare(aSaved);
      }
    });

    return list;
  });

  // Pagination
  const totalPages = computed(() => Math.ceil(filteredPosts.value.length / itemsPerPage.value) || 1);
  const paginatedPosts = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage.value;
    return filteredPosts.value.slice(start, start + itemsPerPage.value);
  });

  // Category & collection counts with zero double-counting
  const categoryCounts = computed(() => {
    const counts: Record<string, number> = {
      all: posts.value.length,
      uncategorized: 0,
      dev: 0,
      design: 0,
      articles: 0,
      ideas: 0,
    };
    for (const p of posts.value) {
      const assigned = p.collections || [];
      if (assigned.length === 0) {
        counts.uncategorized++;
      } else {
        for (const colId of assigned) {
          counts[colId] = (counts[colId] || 0) + 1;
        }
      }
    }
    return counts;
  });

  const hasActiveFilters = computed(() => {
    return (
      activeFilter.value !== "all" ||
      mediaFilter.value !== "all" ||
      dateFilter.value !== "all" ||
      keywordFilters.value.length > 0 ||
      searchQuery.value.trim() !== ""
    );
  });

  function resetFilters() {
    activeFilter.value = "all";
    mediaFilter.value = "all";
    dateFilter.value = "all";
    keywordFilters.value = [];
    searchQuery.value = "";
    currentPage.value = 1;
  }

  function setCollectionFilter(id: string) {
    activeFilter.value = id;
    keywordFilters.value = [];
    currentPage.value = 1;
  }

  function toggleKeywordFilter(kw: string) {
    const i = keywordFilters.value.indexOf(kw);
    if (i >= 0) keywordFilters.value.splice(i, 1);
    else keywordFilters.value.push(kw);
    currentPage.value = 1;
  }

  function setMediaFilter(val: "all" | "media" | "text" | "links") {
    mediaFilter.value = val;
    currentPage.value = 1;
  }

  function setDateFilter(val: "all" | "today" | "week" | "month") {
    dateFilter.value = val;
    currentPage.value = 1;
  }

  function setPage(page: number) {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return {
    posts,
    totalCount,
    isLoading,
    searchQuery,
    activeFilter,
    keywordFilters,
    mediaFilter,
    dateFilter,
    currentSort,
    viewMode,
    currentPage,
    itemsPerPage,
    selectedPermalinks,
    totalPages,
    filteredPosts,
    paginatedPosts,
    categoryCounts,
    hasActiveFilters,
    fetchPosts,
    deletePost,
    toggleSelected,
    clearSelection,
    deleteSelected,
    syncPosts,
    populateSamplePosts,
    setPage,
    resetFilters,
    setCollectionFilter,
    toggleKeywordFilter,
    setMediaFilter,
    setDateFilter,
  };
}
