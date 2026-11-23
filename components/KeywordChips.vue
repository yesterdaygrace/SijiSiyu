<script setup lang="ts">
import { computed } from "vue";
import { splitKeywords, keywordStyle } from "~/composables/keywordTags";

const props = defineProps<{ keywords: string }>();
const list = computed(() => splitKeywords(props.keywords));
</script>

<template>
  <div v-if="list.length" class="flex flex-wrap gap-1">
    <span
      v-for="kw in list"
      :key="kw"
      class="px-1.5 py-px rounded border text-[9px] font-semibold leading-tight"
      :style="keywordStyle(kw)"
    >#{{ kw }}</span>
  </div>
</template>
