<script lang="ts" setup>
defineOptions({ name: 'AiboDrawerListItem' });

defineProps<{
  title: string;
  subtitle?: string | null;
}>();
</script>

<template>
  <div
    class="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
  >
    <div class="flex min-w-0 flex-col gap-0.5">
      <div class="truncate font-medium">{{ title }}</div>
      <div
        v-if="subtitle"
        class="text-muted-foreground truncate font-mono text-xs"
      >
        {{ subtitle }}
      </div>
      <slot name="extra"></slot>
    </div>
    <div class="shrink-0">
      <slot name="action"></slot>
    </div>
  </div>
</template>
