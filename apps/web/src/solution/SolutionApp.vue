<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import SiteBreadcrumb, { type BreadcrumbItem } from '@/shared/SiteBreadcrumb.vue';
import RefCtaStrip from '@/shared/RefCtaStrip.vue';
import RichContent from '@/shared/RichContent.vue';
import { fetchSolution, type SolutionItem } from '@/shared/api';

const detail = ref<SolutionItem | null>(null);
const error = ref('');
const loading = ref(true);

const coverStyle = computed(() => {
  const url = detail.value?.coverUrl;
  if (!url) return undefined;
  return {
    backgroundImage: `url(${url})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
});

const breadcrumbItems = computed((): BreadcrumbItem[] => {
  const items: BreadcrumbItem[] = [
    { label: '首页', href: '/' },
    { label: '行业方案', href: '/solutions.html' },
  ];
  const d = detail.value;
  if (d?.categoryId && d.categoryName) {
    items.push({
      label: d.categoryName,
      href: `/solutions.html?categoryId=${encodeURIComponent(d.categoryId)}`,
    });
  }
  items.push({ label: d?.title || '方案详情' });
  return items;
});

onMounted(async () => {
  const id = new URLSearchParams(location.search).get('id') || '';
  if (!id) {
    error.value = '缺少方案 id';
    loading.value = false;
    return;
  }
  try {
    detail.value = await fetchSolution(id);
    document.title = `${detail.value.title} · 矮萝卜`;
  } catch (e: any) {
    error.value = e?.message || '方案不存在或未发布';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page-bg page-inner">
    <SiteChrome active="solutions" />
    <div class="container solution-detail-wrap">
      <SiteBreadcrumb :items="breadcrumbItems" />

      <p v-if="loading" style="color: #999; padding: 24px 0">加载中…</p>
      <p v-else-if="error" style="color: #b42318">{{ error }}</p>
      <template v-else-if="detail">
        <div class="solution-detail-hero">
          <div class="solution-detail-hero-content">
            <div class="cat">{{ detail.categoryName || '行业方案' }}</div>
            <h1>{{ detail.title }}</h1>
            <p v-if="detail.summary">{{ detail.summary }}</p>
            <a href="/consult.html" class="btn btn-primary">咨询此方案</a>
          </div>
          <div
            class="solution-detail-visual"
            :class="{ 'has-cover': !!detail.coverUrl }"
            :style="coverStyle"
            aria-hidden="true"
          />
        </div>

        <div class="solution-detail-body">
          <RichContent
            :content="detail.content"
            empty-text="暂无正文，欢迎直接咨询获取完整方案说明。"
          />
          <div class="solution-detail-actions">
            <a href="/consult.html" class="btn btn-primary btn-lg">咨询该方案</a>
            <a href="/solutions.html" class="btn btn-outline btn-lg">返回方案列表</a>
          </div>
        </div>
      </template>
    </div>
    <RefCtaStrip />
    <SiteFooter />
  </div>
</template>
