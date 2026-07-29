<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const title = computed(() => String(route.meta.title ?? '占位页'));
const description = computed(() => String(route.meta.placeholder ?? '功能开发中。'));
</script>

<template>
  <div class="placeholder">
    <a-result status="info" :title="title" :sub-title="description">
      <template #extra>
        <a-tag color="orange">奠基期占位</a-tag>
      </template>
    </a-result>
  </div>
</template>

<style scoped>
.placeholder {
  display: flex;
  justify-content: center;
  padding-top: 48px;
}
</style>
