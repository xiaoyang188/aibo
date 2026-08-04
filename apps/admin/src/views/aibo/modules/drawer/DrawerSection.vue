<script lang="ts" setup>
defineOptions({ name: 'AiboDrawerSection' });

withDefaults(
  defineProps<{
    title?: string;
    /** 标题与内容间距 */
    tight?: boolean;
  }>(),
  { tight: false },
);
</script>

<template>
  <section>
    <div
      v-if="title || $slots.title"
      class="text-sm font-medium"
      :class="tight ? 'mb-1.5' : 'mb-2'"
    >
      <slot name="title">{{ title }}</slot>
    </div>
    <slot></slot>
  </section>
</template>
