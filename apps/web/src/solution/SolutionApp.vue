<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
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
      <nav class="breadcrumb" aria-label="面包屑">
        <a href="/">首页</a>
        <span class="breadcrumb-sep" aria-hidden="true">/</span>
        <a href="/solutions.html">行业方案</a>
        <span class="breadcrumb-sep" aria-hidden="true">/</span>
        <span class="breadcrumb-current">{{ detail?.title || '方案详情' }}</span>
      </nav>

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
