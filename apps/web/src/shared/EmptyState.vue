<script setup lang="ts">
withDefaults(
  defineProps<{
    text?: string;
    /** 图片宽度，默认 160 */
    size?: number;
  }>(),
  {
    text: '暂无数据',
    size: 160,
  }
);
</script>

<template>
  <div class="empty-state" role="status">
    <img
      class="empty-state-img"
      src="/assets/quexingtu.png"
      alt=""
      :style="{ width: `${size}px`, height: `${size}px` }"
      loading="lazy"
    />
    <p v-if="text" class="empty-state-text">{{ text }}</p>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 16px;
  text-align: center;
}
.empty-state-img {
  display: block;
  object-fit: contain;
  user-select: none;
  pointer-events: none;
}
.empty-state-text {
  margin: 16px 0 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--text-muted, #999);
}
</style>
