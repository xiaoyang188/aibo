<script lang="ts" setup>
defineOptions({ name: 'AiboDrawerBody' });

withDefaults(
  defineProps<{
    /** 复杂抽屉可用 gap-6 */
    gap?: '5' | '6';
  }>(),
  { gap: '5' },
);
</script>

<template>
  <div
    class="aibo-drawer-body flex flex-col pb-2"
    :class="gap === '6' ? 'gap-6' : 'gap-5'"
  >
    <slot></slot>
  </div>
</template>

<style scoped>
.aibo-drawer-body :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.aibo-drawer-body :deep(.ant-form-item:last-child) {
  margin-bottom: 0;
}

.aibo-drawer-body :deep(.ant-form-item-label) {
  padding-top: 4px;
}

.aibo-drawer-body :deep(.ant-tag) {
  margin-inline-end: 0;
  margin-bottom: 0;
}
</style>
