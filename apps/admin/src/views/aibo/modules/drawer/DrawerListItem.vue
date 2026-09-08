<script lang="ts" setup>
defineOptions({ name: 'AiboDrawerListItem' });

defineProps<{
  title: string;
  subtitle?: string | null;
}>();
</script>

<template>
  <div
    class="flex items-center justify-between gap-3 px-3.5 py-3 text-sm"
  >
    <div class="flex min-w-0 flex-col gap-0.5">
      <div class="truncate font-medium leading-5">{{ title }}</div>
      <div
        v-if="subtitle"
        class="text-muted-foreground truncate font-mono text-xs leading-4"
      >
        {{ subtitle }}
      </div>
      <slot name="extra"></slot>
    </div>
    <div class="flex shrink-0 items-center gap-2">
      <slot name="action"></slot>
    </div>
  </div>
</template>
