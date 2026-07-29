<script lang="ts" setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';

import ScaffoldGrid from './scaffold-grid.vue';
import { resolveModule } from './catalog';

defineOptions({ name: 'AiboListPage' });

const route = useRoute();

const mod = computed(() =>
  resolveModule(String(route.meta.moduleKey || route.name || '')),
);
</script>

<template>
  <ScaffoldGrid :key="mod.key" :mod="mod" />
</template>
