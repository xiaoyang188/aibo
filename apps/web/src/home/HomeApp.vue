<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import {
  fetchAds,
  fetchHomeConfig,
  fetchSolutionCategories,
  fetchSolutions,
  fetchSiteConfig,
  type AdItem,
  type HomeAdvantage,
  type SolutionItem,
  type AboutStat,
} from '@/shared/api';

const DEFAULT_STRENGTH_STATS: AboutStat[] = [
  { value: '3,000+', label: '服务企业' },
  { value: '50,000+', label: '在租设备' },
  { value: '99.2%', label: '客户满意度' },
];

const FALLBACK_BANNERS: AdItem[] = [
  {
    id: 'fb1',
    title: '免押金租赁·即租即用',
    slot: 'home_banner',
    imageUrl: '/assets/mock/hero-banner-01.png',
    linkUrl: '/consult.html',
  },
  {
    id: 'fb2',
    title: '笔记本免押租赁',
    slot: 'home_banner',
    imageUrl: '/assets/mock/hero-banner-02.png',
    linkUrl: '/consult.html',
  },
  {
    id: 'fb3',
    title: '打印机免押租赁',
    slot: 'home_banner',
    imageUrl: '/assets/mock/hero-banner-03.png',
    linkUrl: '/consult.html',
  },
  {
    id: 'fb4',
    title: '台式机整机租赁',
    slot: 'home_banner',
    imageUrl: '/assets/mock/hero-banner-04.png',
    linkUrl: '/consult.html',
  },
];

const FALLBACK_PROMO: AdItem[] = [
  {
    id: 'p1',
    title: '办公 · 耗材租赁',
    slot: 'promo_banner',
    imageUrl: '/assets/mock/dual-office.jpg',
    linkUrl: '/consult.html',
  },
  {
    id: 'p2',
    title: '标签云打印',
    slot: 'promo_banner',
    imageUrl: '/assets/mock/dual-label.jpg',
    linkUrl: '/consult.html',
  },
];

const PRODUCT_IMGS = [
  '/assets/mock/product-printer-1.jpg',
  '/assets/mock/product-printer-2.jpg',
  '/assets/mock/printer-desktop.jpg',
  '/assets/mock/product-laptop.jpg',
  '/assets/mock/product-scanner.jpg',
  '/assets/mock/pos-terminal.jpg',
  '/assets/mock/hero-printer.jpg',
  '/assets/mock/dual-label.jpg',
];

const FALLBACK_MAP: AdItem[] = [
  {
    id: 'map1',
    title: '全国仓储与交付网络',
    slot: 'map_banner',
    imageUrl: '/assets/mock/map-banner-01.png',
    linkUrl: '/about.html',
  },
  {
    id: 'map2',
    title: '全球服务与支持网点',
    slot: 'map_banner',
    imageUrl: '/assets/mock/map-banner-02.png',
    linkUrl: '/about.html',
  },
  {
    id: 'map3',
    title: '金牌服务 · 全时保障',
    slot: 'map_banner',
    imageUrl: '/assets/mock/map-banner-03.png',
    linkUrl: '/about.html',
  },
];

const FEATURE_ICON_PATHS = [
  ['M2 3h20v14H2z', 'M8 21h8', 'M12 17v4'],
  [
    'M12 2v4',
    'M12 18v4',
    'M4.93 4.93l2.83 2.83',
    'M16.24 16.24l2.83 2.83',
    'M2 12h4',
    'M18 12h4',
    'M4.93 19.07l2.83-2.83',
    'M16.24 7.76l2.83-2.83',
  ],
  [
    'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z',
    'M3.27 6.96L12 12.01l8.73-5.05',
    'M12 22.08V12',
  ],
  ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
];

const siteHotline = ref('400-888-6688');
const strengthStats = ref<AboutStat[]>([...DEFAULT_STRENGTH_STATS]);
const videoOpen = ref(false);
const videoUrl = ref('');
const advantages = ref<HomeAdvantage[]>([]);
const banners = ref<AdItem[]>([]);
const promoAds = ref<AdItem[]>([]);
const mediaAd = ref<AdItem | null>(null);
const strengthAd = ref<AdItem | null>(null);
const mapAds = ref<AdItem[]>([]);
const categories = ref<{ id: string; name: string }[]>([]);
const solutions = ref<SolutionItem[]>([]);
const activeCat = ref('');
const slide = ref(0);
const mapSlide = ref(0);
const loading = ref(true);
const error = ref('');
let timer: ReturnType<typeof setInterval> | null = null;
let mapTimer: ReturnType<typeof setInterval> | null = null;

const dualAds = computed(() =>
  promoAds.value.length >= 2 ? promoAds.value.slice(0, 2) : FALLBACK_PROMO
);

const filteredSolutions = computed(() => {
  if (!activeCat.value) return solutions.value.slice(0, 8);
  return solutions.value.filter((s) => s.categoryId === activeCat.value).slice(0, 8);
});

function productImg(i: number, coverUrl?: string | null) {
  if (coverUrl) return coverUrl;
  return PRODUCT_IMGS[i % PRODUCT_IMGS.length];
}

function playMedia(ad: AdItem | null | undefined) {
  if (!ad) return;
  if (ad.videoUrl) {
    videoUrl.value = ad.videoUrl;
    videoOpen.value = true;
    return;
  }
  if (ad.linkUrl) {
    window.open(ad.linkUrl, '_blank', 'noopener');
  }
}

function closeVideo() {
  videoOpen.value = false;
  videoUrl.value = '';
}

function dualStyle(ad: AdItem) {
  const url = ad.imageUrl || '';
  if (!url) return undefined;
  return {
    backgroundImage: `linear-gradient(120deg, rgba(20,24,32,.72) 0%, rgba(20,24,32,.28) 55%, transparent 100%), url(${url})`,
  };
}

function goSlide(i: number) {
  const n = banners.value.length;
  if (n < 2) return;
  slide.value = ((i % n) + n) % n;
}

function prevSlide() {
  goSlide(slide.value - 1);
  restartAutoplay();
}

function nextSlide() {
  goSlide(slide.value + 1);
  restartAutoplay();
}

function restartAutoplay() {
  if (timer) clearInterval(timer);
  if (banners.value.length > 1) {
    timer = setInterval(() => {
      slide.value = (slide.value + 1) % banners.value.length;
    }, 4500);
  }
}

function goMapSlide(i: number) {
  const n = mapAds.value.length;
  if (n < 2) return;
  mapSlide.value = ((i % n) + n) % n;
}

function prevMapSlide() {
  goMapSlide(mapSlide.value - 1);
  restartMapAutoplay();
}

function nextMapSlide() {
  goMapSlide(mapSlide.value + 1);
  restartMapAutoplay();
}

function restartMapAutoplay() {
  if (mapTimer) clearInterval(mapTimer);
  if (mapAds.value.length > 1) {
    mapTimer = setInterval(() => {
      mapSlide.value = (mapSlide.value + 1) % mapAds.value.length;
    }, 5500);
  }
}

onMounted(async () => {
  try {
    const [site, home, ads, promo, media, strength, map, cats, sols] =
      await Promise.all([
        fetchSiteConfig(),
        fetchHomeConfig(),
        fetchAds('home_banner'),
        fetchAds('promo_banner'),
        fetchAds('media_banner'),
        fetchAds('strength_banner'),
        fetchAds('map_banner'),
        fetchSolutionCategories(),
        fetchSolutions({ pageSize: 8 }),
      ]);
    siteHotline.value = site.bizHotline || siteHotline.value;
    const stats = Array.isArray(site.aboutStats) ? site.aboutStats : [];
    strengthStats.value = stats.length
      ? stats.slice(0, 3).map((s) => ({
          value: String(s.value || '').trim(),
          label: String(s.label || '').trim(),
        }))
      : [...DEFAULT_STRENGTH_STATS];
    advantages.value = (home.advantages || []).slice(0, 4);
    banners.value =
      ads.length && ads.some((a) => a.imageUrl)
        ? ads
        : ads.length
          ? ads.map((a, i) => ({
              ...a,
              imageUrl: a.imageUrl || FALLBACK_BANNERS[i % FALLBACK_BANNERS.length].imageUrl,
            }))
          : FALLBACK_BANNERS;
    promoAds.value = promo.length ? promo : FALLBACK_PROMO;
    mediaAd.value = media[0] || {
      id: 'm1',
      title: '服务网络 · 覆盖全国',
      slot: 'media_banner',
      imageUrl: '/assets/mock/warehouse.jpg',
      linkUrl: '/about.html',
    };
    strengthAd.value = strength[0] || {
      id: 's1',
      title: '企业实力',
      slot: 'strength_banner',
      imageUrl: '/assets/mock/building.jpg',
      linkUrl: '/about.html',
    };
    mapAds.value =
      map.length && map.some((a) => a.imageUrl) ? map : FALLBACK_MAP;
    categories.value = cats;
    solutions.value = sols.list || [];
    restartAutoplay();
    restartMapAutoplay();
  } catch (e: any) {
    error.value = e?.message || '加载失败';
    banners.value = FALLBACK_BANNERS;
    promoAds.value = FALLBACK_PROMO;
    mapAds.value = FALLBACK_MAP;
  } finally {
    loading.value = false;
  }
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  if (mapTimer) clearInterval(mapTimer);
});
</script>

<template>
  <div class="page-bg page-home-ref">
    <SiteChrome active="home" />

    <p v-if="error" class="container" style="color: #b42318; padding: 12px 16px">
      {{ error }}
    </p>

    <!-- 1. Hero Banner -->
    <section class="ref-hero" aria-label="首页 Banner 轮播">
      <div class="ref-hero-track">
        <a
          v-for="(ad, i) in banners"
          :key="ad.id"
          class="hero-slide"
          :class="{ active: i === slide }"
          :href="ad.linkUrl || '/consult.html'"
        >
          <img
            class="ref-hero-img"
            :src="ad.imageUrl || '/assets/mock/hero-banner-01.png'"
            width="1920"
            height="600"
            :alt="ad.title"
          />
        </a>
        <template v-if="banners.length > 1">
          <button
            type="button"
            class="ref-hero-arrow ref-hero-arrow--prev"
            aria-label="上一张"
            @click.stop="prevSlide"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 6L9 12l6 6"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            class="ref-hero-arrow ref-hero-arrow--next"
            aria-label="下一张"
            @click.stop="nextSlide"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </template>
      </div>
      <div v-if="banners.length > 1" class="ref-hero-progress" role="tablist" aria-label="轮播进度">
        <button
          v-for="(_, i) in banners"
          :key="`${i}-${slide === i ? 'on' : 'off'}`"
          type="button"
          class="ref-hero-progress-item"
          :class="{ active: i === slide }"
          :aria-label="`第 ${i + 1} 张`"
          :aria-selected="i === slide"
          @click="goSlide(i); restartAutoplay()"
        >
          <span class="ref-hero-progress-bar" aria-hidden="true" />
        </button>
      </div>
    </section>

    <!-- 2. 四宫格服务优势 -->
    <section v-if="advantages.length" class="ref-features">
      <div class="container">
        <div class="ref-features-grid">
          <div v-for="(item, i) in advantages" :key="i" class="ref-feature">
            <div class="ref-feature-icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path
                  v-for="(d, pi) in FEATURE_ICON_PATHS[i % FEATURE_ICON_PATHS.length]"
                  :key="pi"
                  :d="d"
                />
                <circle v-if="i % 4 === 1" cx="12" cy="12" r="4" />
              </svg>
            </div>
            <div>
              <h3>{{ item.title }}</h3>
              <p style="white-space: pre-line">{{ item.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. 双栏专题 -->
    <section class="ref-dual">
      <div class="container">
        <div class="ref-dual-grid">
          <a
            v-for="(ad, i) in dualAds"
            :key="ad.id"
            :href="ad.linkUrl || '/consult.html'"
            class="ref-dual-card"
            :class="i === 0 ? 'ref-dual-card--office' : 'ref-dual-card--buy'"
            :style="dualStyle(ad)"
          >
            <!-- 文案/按钮暂隐，仅保留封面图 -->
            <!--
            <div class="ref-dual-copy">
              <h3>{{ ad.title }}</h3>
              <p>
                {{
                  i === 0
                    ? '打印设备按印量结算，含耗材配送与上门维护'
                    : '企业批量采购与租赁灵活组合，降低一次性投入'
                }}
              </p>
              <div class="ref-dual-actions">
                <span class="ref-dual-btn">立即体验</span>
                <span class="ref-dual-btn ref-dual-btn--ghost">了解更多</span>
              </div>
            </div>
            -->
          </a>
        </div>
      </div>
    </section>

    <!-- 4. 视频 / 仓配封面 -->
    <section class="ref-media">
      <div class="container">
        <div
          class="ref-media-card ref-media-card--network"
          :style="
            mediaAd?.imageUrl
              ? {
                  backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.18) 0%, rgba(0,0,0,.55) 100%), url(${mediaAd.imageUrl})`,
                }
              : undefined
          "
        >
          <button
            type="button"
            class="ref-media-play"
            aria-label="播放视频"
            :disabled="!mediaAd?.videoUrl && !mediaAd?.linkUrl"
            @click="playMedia(mediaAd)"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <!-- 文案暂隐，仅保留封面与播放钮 -->
          <!--
          <div class="ref-media-caption">
            <h3>{{ mediaAd?.title || '服务网络 · 覆盖全国' }}</h3>
            <p>多仓配货，就近交付，快速响应</p>
          </div>
          -->
          <div class="ref-media-progress" aria-hidden="true" />
        </div>
      </div>
    </section>

    <!-- 5. 企业实力（全宽大楼封面） -->
    <section class="ref-strength">
      <div class="container">
        <div
          class="ref-strength-card ref-strength-card--photo"
          :style="
            strengthAd?.imageUrl
              ? {
                  backgroundImage: `linear-gradient(90deg, rgba(16,18,24,.78) 0%, rgba(16,18,24,.35) 48%, rgba(16,18,24,.2) 100%), url(${strengthAd.imageUrl})`,
                }
              : undefined
          "
        >
          <!-- 文案/数据/按钮暂隐，仅保留封面与播放钮 -->
          <!--
          <div class="ref-strength-left">
            <div class="ref-strength-badge">15<span>Years</span></div>
            <h2>企业实力</h2>
            <p class="ref-strength-name">矮萝卜科技 · 专注企业 IT 设备租赁</p>
            <div class="ref-strength-stats">
              <div v-for="(stat, i) in strengthStats" :key="i">
                <strong>{{ stat.value }}</strong>
                <span>{{ stat.label }}</span>
              </div>
            </div>
            <a href="/about.html" class="btn btn-outline">了解更多</a>
          </div>
          -->
          <button
            type="button"
            class="ref-media-play ref-strength-play"
            aria-label="播放企业视频"
            :disabled="!strengthAd?.videoUrl && !strengthAd?.linkUrl"
            @click="playMedia(strengthAd)"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- 6. 行业方案 -->
    <section class="ref-solutions" id="solutions">
      <div class="container">
        <div class="ref-solutions-header">
          <h2>全场景行业解决方案</h2>
          <p>覆盖智慧教育、企业办公等多行业场景</p>
        </div>
        <div class="ref-solutions-tabs" role="tablist" aria-label="方案分类">
          <button
            type="button"
            class="ref-sol-tab"
            :class="{ active: !activeCat }"
            @click="activeCat = ''"
          >
            全部
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            type="button"
            class="ref-sol-tab"
            :class="{ active: activeCat === c.id }"
            @click="activeCat = c.id"
          >
            {{ c.name }}
          </button>
        </div>
        <div v-if="loading" class="container" style="padding: 24px 0; color: #999">
          加载中…
        </div>
        <div v-else class="ref-solutions-grid">
          <a
            v-for="(s, i) in filteredSolutions"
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
              <p>{{ s.summary || s.categoryName || '查看方案详情' }}</p>
              <span class="ref-sol-more">更多 &gt;&gt;</span>
            </div>
          </a>
        </div>
        <div class="ref-solutions-more">
          <a href="/solutions.html" class="btn btn-outline">查看更多方案</a>
        </div>
      </div>
    </section>

    <!-- 7. 底部地图 / 服务网络轮播广告位（居中安全区，非全屏） -->
    <section class="ref-map" aria-label="服务网络广告轮播">
      <div class="container">
        <div class="ref-map-frame">
          <div class="ref-map-track">
            <a
              v-for="(ad, i) in mapAds"
              :key="ad.id"
              class="ref-map-slide"
              :class="{ active: i === mapSlide }"
              :href="ad.linkUrl || '/about.html'"
            >
              <img
                class="ref-map-img"
                :src="ad.imageUrl || '/assets/mock/map-banner-01.png'"
                width="1600"
                height="400"
                :alt="ad.title"
              />
            </a>
            <template v-if="mapAds.length > 1">
              <button
                type="button"
                class="ref-map-arrow ref-map-arrow--prev"
                aria-label="上一张"
                @click.stop="prevMapSlide"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M15 6L9 12l6 6"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                class="ref-map-arrow ref-map-arrow--next"
                aria-label="下一张"
                @click.stop="nextMapSlide"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M9 6l6 6-6 6"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </template>
          </div>
          <div v-if="mapAds.length > 1" class="carousel-dots ref-map-dots" role="tablist">
            <button
              v-for="(_, i) in mapAds"
              :key="i"
              type="button"
              class="carousel-dot"
              :class="{ active: i === mapSlide }"
              :aria-label="`第 ${i + 1} 张`"
              :aria-selected="i === mapSlide"
              @click="goMapSlide(i); restartMapAutoplay()"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 8. CTA -->
    <section class="ref-cta">
      <div class="container ref-cta-inner">
        <div>
          <h3>专业客服在线咨询</h3>
          <p>
            提交需求，商务顾问 2 小时内回电 · 咨询热线
            <strong>{{ siteHotline }}</strong>
          </p>
        </div>
        <a href="/consult.html" class="ref-cta-btn">立即咨询</a>
      </div>
    </section>

    <SiteFooter />

    <div
      v-if="videoOpen"
      class="ref-video-modal"
      role="dialog"
      aria-modal="true"
      aria-label="视频播放"
      @click.self="closeVideo"
    >
      <div class="ref-video-dialog">
        <button type="button" class="ref-video-close" aria-label="关闭" @click="closeVideo">
          ×
        </button>
        <video :src="videoUrl" controls autoplay playsinline class="ref-video-el" />
      </div>
    </div>
  </div>
</template>
