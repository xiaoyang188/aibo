<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import SiteBreadcrumb, { type BreadcrumbItem } from '@/shared/SiteBreadcrumb.vue';
import RefCtaStrip from '@/shared/RefCtaStrip.vue';
import RichContent from '@/shared/RichContent.vue';
import EmptyState from '@/shared/EmptyState.vue';
import { fetchArticle, fetchArticles, type ArticleItem } from '@/shared/api';

const list = ref<ArticleItem[]>([]);
const current = ref<ArticleItem | null>(null);
const loading = ref(true);
const error = ref('');

const breadcrumbItems = computed((): BreadcrumbItem[] => {
  const items: BreadcrumbItem[] = [
    { label: '首页', href: '/' },
    { label: '帮助中心', href: current.value ? '/help.html' : undefined },
  ];
  if (current.value?.title) {
    items.push({ label: current.value.title });
  }
  return items;
});

async function openArticle(id: string) {
  error.value = '';
  try {
    current.value = await fetchArticle(id);
    history.replaceState(null, '', `/help.html?id=${encodeURIComponent(id)}`);
  } catch (e: any) {
    error.value = e?.message || '文章加载失败';
  }
}

onMounted(async () => {
  try {
    const data = await fetchArticles({ category: 'help', pageSize: 50 });
    list.value = data.list || [];
    const id = new URLSearchParams(location.search).get('id');
    if (id) {
      await openArticle(id);
    } else if (list.value[0]) {
      await openArticle(list.value[0].id);
    }
  } catch (e: any) {
    error.value = e?.message || '加载失败';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page-bg page-inner">
    <SiteChrome active="help" />

    <div class="ref-page-hero">
      <div class="container">
        <SiteBreadcrumb :items="breadcrumbItems" />
        <h1>帮助中心</h1>
        <p>租赁流程、账号与常见问题说明，便于企业客户快速自助了解。</p>
      </div>
    </div>

    <div class="container ref-page-body">
      <div class="help-layout">
        <aside class="help-nav" aria-label="帮助目录">
          <button
            v-for="a in list"
            :key="a.id"
            type="button"
            class="help-nav-item"
            :class="{ active: current?.id === a.id }"
            @click="openArticle(a.id)"
          >
            {{ a.title }}
          </button>
          <EmptyState
            v-if="!loading && !list.length"
            text="暂无帮助文章"
            :size="120"
          />
        </aside>

        <section class="help-article">
          <p v-if="loading" style="color: #999">加载中…</p>
          <p v-else-if="error" style="color: #b42318">{{ error }}</p>
          <article v-else-if="current">
            <h2>{{ current.title }}</h2>
            <RichContent :content="current.content" empty-text="暂无正文" />
          </article>
          <EmptyState v-else-if="list.length" text="请选择左侧文章" :size="140" />
        </section>
      </div>
    </div>

    <RefCtaStrip />
    <SiteFooter />
  </div>
</template>
