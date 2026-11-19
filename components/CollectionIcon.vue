<script setup lang="ts">
import { computed } from "vue";
import { ICONS } from "~/composables/collectionIcons";

const props = defineProps<{ name?: string }>();
const inner = computed(() => ICONS[props.name || ""] ?? ICONS.bookmark);
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- inner is from the static ICONS table, never user input -->
  <svg class="stroke-current fill-none shrink-0" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="inner" />
</template>
