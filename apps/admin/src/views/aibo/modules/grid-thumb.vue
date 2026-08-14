<script lang="ts" setup>
import { Image } from 'ant-design-vue';

defineProps<{
  src?: string | null;
  width?: number;
  height?: number;
}>();
</script>

<template>
  <Image
    v-if="src"
    :src="src"
    :width="width ?? 48"
    :height="height ?? 48"
    class="grid-thumb rounded object-cover"
    :preview="{ src }"
  />
  <span v-else class="grid-thumb grid-thumb--empty text-muted-foreground">—</span>
</template>

<style scoped>
.grid-thumb {
  display: block;
  vertical-align: middle;
}

.grid-thumb--empty {
  display: inline-block;
  min-width: 48px;
  text-align: center;
}
</style>
