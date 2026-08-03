<script setup lang="ts">
import { computed } from 'vue';
import DOMPurify from 'dompurify';
import EmptyState from '@/shared/EmptyState.vue';

const props = withDefaults(
  defineProps<{
    content?: string | null;
    emptyText?: string;
  }>(),
  {
    content: '',
    emptyText: '暂无正文',
  },
);

const LOOKS_LIKE_HTML = /<\/?[a-z][\s\S]*>/i;

const mode = computed(() => {
  const raw = (props.content || '').trim();
  if (!raw) return 'empty' as const;
  if (LOOKS_LIKE_HTML.test(raw)) return 'html' as const;
  return 'plain' as const;
});

const html = computed(() => {
  if (mode.value !== 'html') return '';
  return DOMPurify.sanitize(props.content || '', {
    USE_PROFILES: { html: true },
  });
});

const paragraphs = computed(() => {
  if (mode.value !== 'plain') return [];
  return (props.content || '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
});
</script>

<template>
  <article class="rich-text">
    <template v-if="mode === 'html'">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div v-html="html" />
    </template>
    <template v-else-if="mode === 'plain'">
      <p v-for="(p, i) in paragraphs" :key="i">{{ p }}</p>
    </template>
    <EmptyState v-else :text="emptyText" :size="140" />
  </article>
</template>
