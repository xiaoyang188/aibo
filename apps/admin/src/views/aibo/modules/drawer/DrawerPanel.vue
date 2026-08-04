<script lang="ts" setup>
defineOptions({ name: 'AiboDrawerPanel' });

withDefaults(
  defineProps<{
    /** 正文预格式换行 */
    preWrap?: boolean;
  }>(),
  { preWrap: false },
);
</script>

<template>
  <div
    class="bg-muted/40 border-border rounded-lg border px-3.5 py-3 text-sm leading-relaxed"
    :class="preWrap ? 'whitespace-pre-wrap' : undefined"
  >
    <slot></slot>
  </div>
</template>
