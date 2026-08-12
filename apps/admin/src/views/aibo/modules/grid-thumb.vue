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
    :width="width ?? 56"
    :height="height ?? 36"
    class="rounded object-cover"
    :preview="{ src }"
  />
  <span v-else class="text-muted-foreground">—</span>
</template>
