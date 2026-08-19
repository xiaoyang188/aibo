<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import SiteBreadcrumb, { type BreadcrumbItem } from '@/shared/SiteBreadcrumb.vue';
import RefCtaStrip from '@/shared/RefCtaStrip.vue';
import EmptyState from '@/shared/EmptyState.vue';
import {
  fetchSolutionCategories,
  fetchSolutions,
  type SolutionItem,
} from '@/shared/api';

const PRODUCT_PLACEHOLDER = '/assets/quexingtu.png';

const PAGE_SIZE = 8;

const categories = ref<{ id: string; name: string }[]>([]);
const list = ref<SolutionItem[]>([]);
const total = ref(0);
const categoryId = ref('');
const keywordInput = ref('');
const keyword = ref('');
const page = ref(1);
/** 首次进入全页加载 */
const bootLoading = ref(true);
/** 搜索/分类/翻页时仅淡化内容，避免整块替换导致晃动 */
const refreshing = ref(false);
const error = ref('');
const hasLoadedOnce = ref(false);

const filterLabel = computed(() =>
  categoryId.value
    ? categories.value.find((c) => c.id === categoryId.value)?.name || '方案'
    : '全部',
);

const breadcrumbItems = computed((): BreadcrumbItem[] => {
  const items: BreadcrumbItem[] = [
    { label: '首页', href: '/' },
    {
      label: '行业方案',
      href: categoryId.value ? '/solutions.html' : undefined,
    },
  ];
  if (categoryId.value) {
    items.push({ label: filterLabel.value });
  }
  return items;
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / PAGE_SIZE)),
);

const pageNumbers = computed(() => {
  const totalP = totalPages.value;
  const cur = page.value;
  if (totalP <= 7) {
    return Array.from({ length: totalP }, (_, i) => i + 1);
  }
  const pages: (number | '…')[] = [1];
  const start = Math.max(2, cur - 1);
  const end = Math.min(totalP - 1, cur + 1);
  if (start > 2) pages.push('…');
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < totalP - 1) pages.push('…');
  pages.push(totalP);
  return pages;
});

function productImg(_i: number, coverUrl?: string | null) {
  return coverUrl || PRODUCT_PLACEHOLDER;
}

function syncUrl() {
  const url = new URL(location.href);
  if (categoryId.value) url.searchParams.set('categoryId', categoryId.value);
  else url.searchParams.delete('categoryId');
  if (keyword.value) url.searchParams.set('q', keyword.value);
  else url.searchParams.delete('q');
  if (page.value > 1) url.searchParams.set('page', String(page.value));
  else url.searchParams.delete('page');
  history.replaceState(null, '', url.pathname + url.search);
}

async function load() {
  error.value = '';
  if (hasLoadedOnce.value) refreshing.value = true;
  else bootLoading.value = true;
  try {
    const data = await fetchSolutions({
      categoryId: categoryId.value || undefined,
      keyword: keyword.value || undefined,
      page: page.value,
      pageSize: PAGE_SIZE,
    });
    list.value = data.list || [];
    total.value = data.total || 0;
    const maxPage = Math.max(1, Math.ceil(total.value / PAGE_SIZE));
    if (page.value > maxPage) {
      page.value = maxPage;
      syncUrl();
      if (total.value > 0) {
        const again = await fetchSolutions({
          categoryId: categoryId.value || undefined,
          keyword: keyword.value || undefined,
          page: page.value,
          pageSize: PAGE_SIZE,
        });
        list.value = again.list || [];
        total.value = again.total || 0;
      }
    }
    hasLoadedOnce.value = true;
  } catch (e: any) {
    error.value = e?.message || '加载失败';
  } finally {
    bootLoading.value = false;
    refreshing.value = false;
  }
}

function applySearch() {
  const next = keywordInput.value.trim();
  if (next === keyword.value && page.value === 1) {
    void load();
    return;
  }
  keyword.value = next;
  page.value = 1;
  syncUrl();
  void load();
}

function clearSearch() {
  if (!keywordInput.value && !keyword.value) return;
  keywordInput.value = '';
  keyword.value = '';
  page.value = 1;
  syncUrl();
  void load();
}

function goPage(p: number) {
  if (p < 1 || p > totalPages.value || p === page.value) return;
  page.value = p;
  syncUrl();
  void load();
  document.querySelector('.solution-list')?.scrollIntoView({
    block: 'start',
    behavior: 'auto',
  });
}

function setCategory(id: string) {
  if (categoryId.value === id) return;
  categoryId.value = id;
  page.value = 1;
  syncUrl();
  void load();
}

onMounted(async () => {
  const params = new URLSearchParams(location.search);
  const qCat = params.get('categoryId');
  const qKw = params.get('q');
  const qPage = Number(params.get('page') || '1');
  if (qCat) categoryId.value = qCat;
  if (qKw) {
    keyword.value = qKw;
    keywordInput.value = qKw;
  }
  if (qPage > 1) page.value = qPage;
  try {
    categories.value = await fetchSolutionCategories();
  } catch {
    /* ignore */
  }
  await load();
});
</script>

<template>
  <div class="page-bg page-inner">
    <SiteChrome active="solutions" />

    <div class="ref-page-hero">
      <div class="container">
        <SiteBreadcrumb :items="breadcrumbItems" />
        <h1>全场景行业解决方案</h1>
        <p>按行业场景配置设备与服务组合，降低固定资产投入，覆盖智慧教育、企业办公等多行业。</p>
      </div>
    </div>

    <div class="container solution-list">
      <form class="solution-search-bar" @submit.prevent="applySearch">
        <label class="solution-search-field">
          <span class="solution-search-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8" />
              <path
                d="M20 20l-3.5-3.5"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </span>
          <input
            v-model="keywordInput"
            type="search"
            class="solution-search-input"
            placeholder="搜索方案标题或摘要"
            enterkeyhint="search"
            autocomplete="off"
          />
          <button
            v-show="keywordInput"
            type="button"
            class="solution-search-x"
            aria-label="清空输入"
            @click="clearSearch"
          >
            ×
          </button>
        </label>
        <button
          type="submit"
          class="btn btn-primary solution-search-btn"
          :disabled="refreshing"
        >
          {{ refreshing ? '搜索中' : '搜索' }}
        </button>
      </form>

      <div class="solution-filter-bar">
        <span class="solution-filter-label">分类</span>
        <div class="solution-filter-tags">
          <button
            type="button"
            class="ref-sol-tab"
            :class="{ active: !categoryId }"
            @click="setCategory('')"
          >
            全部
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            type="button"
            class="ref-sol-tab"
            :class="{ active: categoryId === c.id }"
            @click="setCategory(c.id)"
          >
            {{ c.name }}
          </button>
        </div>
      </div>

      <p v-if="bootLoading" class="solution-state">加载中…</p>
      <p v-else-if="error" class="solution-state solution-state--error">{{ error }}</p>
      <div
        v-else
        class="solution-result"
        :class="{ 'is-refreshing': refreshing }"
      >
        <p class="solution-meta">
          {{ filterLabel }}
          <template v-if="keyword"> · 「{{ keyword }}」</template>
          · 共 {{ total }} 个方案
        </p>
        <div class="ref-solutions-grid">
          <a
            v-for="(s, i) in list"
            :key="s.id"
            class="ref-sol-card"
            :href="`/solution.html?id=${encodeURIComponent(s.id)}`"
          >
            <div class="ref-sol-img-wrap">
              <img
                class="ref-sol-img-photo"
                :src="productImg(i, s.coverUrl)"
                :alt="s.title"
                loading="lazy"
              />
            </div>
            <div class="ref-sol-body">
              <h4>{{ s.title }}</h4>
              <p>{{ s.summary || '查看详情' }}</p>
              <span class="ref-sol-more">更多 &gt;&gt;</span>
            </div>
          </a>
        </div>
        <EmptyState
          v-if="!list.length"
          :text="keyword ? '未找到匹配方案' : '该分类下暂无方案'"
        />

        <nav
          v-if="totalPages > 1"
          class="pagination"
          aria-label="方案分页"
        >
          <button
            type="button"
            class="pagination-btn"
            :disabled="page <= 1 || refreshing"
            @click="goPage(page - 1)"
          >
            上一页
          </button>
          <template v-for="(p, i) in pageNumbers" :key="`${p}-${i}`">
            <span v-if="p === '…'" class="pagination-ellipsis">…</span>
            <button
              v-else
              type="button"
              class="pagination-num"
              :class="{ active: p === page }"
              :disabled="refreshing"
              @click="goPage(p)"
            >
              {{ p }}
            </button>
          </template>
          <button
            type="button"
            class="pagination-btn"
            :disabled="page >= totalPages || refreshing"
            @click="goPage(page + 1)"
          >
            下一页
          </button>
        </nav>
      </div>
    </div>

    <RefCtaStrip />
    <SiteFooter />
  </div>
</template>
