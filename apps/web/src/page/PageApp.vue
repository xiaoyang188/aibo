<script setup lang="ts">
import { computed, onMounted, ref, watchEffect } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import RefCtaStrip from '@/shared/RefCtaStrip.vue';
import RichContent from '@/shared/RichContent.vue';
import EmptyState from '@/shared/EmptyState.vue';
import { fetchCmsPage, type CmsPage } from '@/shared/api';

function normalizePath(raw: string | null) {
  const v = (raw || '/agreement').trim() || '/agreement';
  return v.startsWith('/') ? v : `/${v}`;
}

const path = ref(normalizePath(new URLSearchParams(location.search).get('path')));
const page = ref<CmsPage | null>(null);
const error = ref('');
const loading = ref(true);

const title = computed(() => page.value?.title || '内容页');

watchEffect(() => {
  document.title = `${title.value} · 矮萝卜`;
});

onMounted(async () => {
  try {
    page.value = await fetchCmsPage(path.value);
  } catch (e: any) {
    error.value = e?.message || '加载失败';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page-bg page-inner">
    <SiteChrome />

    <div class="ref-page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="/">首页</a>
          <span class="breadcrumb-sep" aria-hidden="true">/</span>
          <span class="breadcrumb-current">{{ title }}</span>
        </nav>
        <h1>{{ title }}</h1>
      </div>
    </div>

    <div class="container ref-page-body ref-page-body--narrow">
      <p v-if="loading" style="color: #999">加载中…</p>
      <EmptyState v-else-if="error" :text="error" />
      <div v-else class="ref-panel">
        <RichContent :content="page?.content || ''" empty-text="暂无正文" />
      </div>
    </div>

    <RefCtaStrip />
    <SiteFooter />
  </div>
</template>
