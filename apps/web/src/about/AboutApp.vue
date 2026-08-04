<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import RefCtaStrip from '@/shared/RefCtaStrip.vue';
import RichContent from '@/shared/RichContent.vue';
import { fetchCmsPage, fetchSiteConfig, type CmsPage, type SiteConfig } from '@/shared/api';

const page = ref<CmsPage | null>(null);
const site = ref<SiteConfig | null>(null);
const error = ref('');
const loading = ref(true);

const DEFAULT_STATS = [
  { value: '3,000+', label: '服务企业' },
  { value: '50,000+', label: '在租设备' },
  { value: '99.2%', label: '客户满意度' },
  { value: '4h', label: '上门响应' },
];

const aboutStats = computed(() => {
  const list = site.value?.aboutStats;
  if (Array.isArray(list) && list.length) {
    return list
      .slice(0, 4)
      .map((s) => ({
        value: String(s?.value || '').trim(),
        label: String(s?.label || '').trim(),
      }))
      .filter((s) => s.value || s.label);
  }
  return DEFAULT_STATS;
});

onMounted(async () => {
  try {
    const [p, s] = await Promise.all([fetchCmsPage('/about'), fetchSiteConfig()]);
    page.value = p;
    site.value = s;
  } catch (e: any) {
    error.value = e?.message || '加载失败';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page-bg page-inner">
    <SiteChrome active="about" />

    <div class="ref-page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="/">首页</a>
          <span class="breadcrumb-sep" aria-hidden="true">/</span>
          <span class="breadcrumb-current">关于矮萝卜</span>
        </nav>
        <h1>{{ page?.title || '关于矮萝卜' }}</h1>
        <p>
          专注企业 IT 设备租赁，为中小企业与集团客户提供笔记本、台式机、打印机等设备的按需租赁与运维服务。
        </p>
      </div>
    </div>

    <div class="container ref-page-body">
      <div class="ref-stats">
        <div v-for="(stat, i) in aboutStats" :key="i" class="ref-stat">
          <strong>{{ stat.value }}</strong>
          <span>{{ stat.label }}</span>
        </div>
      </div>

      <p v-if="loading" style="color: #999">加载中…</p>
      <p v-else-if="error" style="color: #b42318">{{ error }}</p>
      <div v-else class="ref-panel">
        <RichContent v-if="page?.content" :content="page.content" />
        <article v-else class="rich-text">
          <h2>我们的服务</h2>
          <p>按月租赁，灵活续租、退租与换配，覆盖主流办公设备。</p>
          <p>打印租赁：复印机、激光一体机按印量计费，含耗材与上门维护。</p>
          <p>运维托管：远程支持 + 上门响应，设备故障有人管。</p>
          <h2>合作方式</h2>
          <p>
            官网提供产品与方案展示，不含在线交易。可通过「线上咨询」或拨打热线，由商务顾问一对一沟通需求、出具方案与报价。
          </p>
        </article>
        <!-- 底部操作按钮暂隐 -->
        <!--
        <div class="ref-page-actions">
          <a href="/consult.html" class="btn btn-primary btn-lg">线上咨询</a>
          <a
            v-if="site?.bizHotline"
            class="btn btn-outline btn-lg"
            :href="`tel:${site.bizHotline.replace(/[^\d]/g, '')}`"
          >
            {{ site.bizHotline }}
          </a>
        </div>
        -->
      </div>
    </div>

    <RefCtaStrip />
    <SiteFooter />
  </div>
</template>
