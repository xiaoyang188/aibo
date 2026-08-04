<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import {
  fetchAds,
  fetchHomeConfig,
  fetchSolutions,
  fetchSiteConfig,
  type AdItem,
  type HomeAdvantage,
  type SolutionItem,
  type AboutStat,
} from '@/shared/api';

const PLACEHOLDER_IMG = '/assets/quexingtu.png';

const DEFAULT_STRENGTH_STATS: AboutStat[] = [
  { value: '3,000+', label: '服务企业' },
  { value: '50,000+', label: '在租设备' },
  { value: '99.2%', label: '客户满意度' },
];

/** 无 CMS 广告时仅保留一条缺省 Banner，避免满屏 mock */
const FALLBACK_BANNERS: AdItem[] = [
  {
    id: 'fb1',
    title: '免押金租赁·即租即用',
    slot: 'home_banner',
    imageUrl: PLACEHOLDER_IMG,
    linkUrl: '/consult.html',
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
const solutions = ref<SolutionItem[]>([]);
const slide = ref(0);
/** 含首尾克隆的轨道下标；真实页对应 1..n */
const railIndex = ref(0);
const railAnimating = ref(false);
const mapSlide = ref(0);
const loading = ref(true);
const error = ref('');
let timer: ReturnType<typeof setInterval> | null = null;
let mapTimer: ReturnType<typeof setInterval> | null = null;

const dualAds = computed(() =>
  promoAds.value.length >= 2 ? promoAds.value.slice(0, 2) : [],
);

const homeSolutions = computed(() => solutions.value.slice(0, 8));

/** 首尾各克隆一张，实现单向无缝循环 */
const railBanners = computed(() => {
  const list = banners.value;
  if (list.length < 2) return list.map((ad, i) => ({ ad, key: `solo-${ad.id}-${i}` }));
  const last = list[list.length - 1];
  const first = list[0];
  return [
    { ad: last, key: `clone-head-${last.id}` },
    ...list.map((ad, i) => ({ ad, key: `real-${ad.id}-${i}` })),
    { ad: first, key: `clone-tail-${first.id}` },
  ];
});

const railStyle = computed(() => ({
  transform: `translate3d(-${railIndex.value * 100}%, 0, 0)`,
}));

function syncRailToSlide(animate: boolean) {
  const n = banners.value.length;
  if (n < 2) {
    railIndex.value = 0;
    railAnimating.value = false;
    return;
  }
  railAnimating.value = animate;
  railIndex.value = slide.value + 1;
}

function finishRailLoop() {
  const n = banners.value.length;
  if (n < 2) return;
  if (railIndex.value === n + 1) {
    railAnimating.value = false;
    railIndex.value = 1;
    slide.value = 0;
    return;
  }
  if (railIndex.value === 0) {
    railAnimating.value = false;
    railIndex.value = n;
    slide.value = n - 1;
  } else {
    railAnimating.value = false;
  }
}

function onRailTransitionEnd(e: TransitionEvent) {
  if (e.target !== e.currentTarget) return;
  if (e.propertyName && e.propertyName !== 'transform') return;
  finishRailLoop();
}

function goSlide(i: number) {
  const n = banners.value.length;
  if (n < 2 || railAnimating.value) return;
  const next = ((i % n) + n) % n;
  if (next === slide.value) return;
  slide.value = next;
  railAnimating.value = true;
  railIndex.value = next + 1;
}

function prevSlide() {
  const n = banners.value.length;
  if (n < 2 || railAnimating.value) return;
  if (slide.value === 0) {
    slide.value = n - 1;
    railAnimating.value = true;
    railIndex.value = 0;
  } else {
    slide.value -= 1;
    syncRailToSlide(true);
  }
  restartAutoplay();
}

function nextSlide(fromAuto = false) {
  const n = banners.value.length;
  if (n < 2 || railAnimating.value) return;
  if (slide.value === n - 1) {
    slide.value = 0;
    railAnimating.value = true;
    railIndex.value = n + 1;
  } else {
    slide.value += 1;
    syncRailToSlide(true);
  }
  if (!fromAuto) restartAutoplay();
}

function onBannerImgError(e: Event) {
  const el = e.target as HTMLImageElement | null;
  if (!el) return;
  if (el.dataset.fallback === '1') return;
  el.dataset.fallback = '1';
  el.src = PLACEHOLDER_IMG;
}

function restartAutoplay() {
  if (timer) clearInterval(timer);
  if (banners.value.length > 1) {
    timer = setInterval(() => {
      nextSlide(true);
    }, 4500);
  }
}

function resetHeroRail() {
  slide.value = 0;
  if (banners.value.length < 2) {
    railIndex.value = 0;
    railAnimating.value = false;
    return;
  }
  railAnimating.value = false;
  railIndex.value = 1;
}

function productImg(_i: number, coverUrl?: string | null) {
  return coverUrl || PLACEHOLDER_IMG;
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
    const [site, home, ads, promo, media, strength, map, sols] =
      await Promise.all([
        fetchSiteConfig(),
        fetchHomeConfig(),
        fetchAds('home_banner'),
        fetchAds('promo_banner'),
        fetchAds('media_banner'),
        fetchAds('strength_banner'),
        fetchAds('map_banner'),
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
        ? ads.map((a) => ({
            ...a,
            imageUrl: a.imageUrl || PLACEHOLDER_IMG,
          }))
        : ads.length
          ? ads.map((a) => ({
              ...a,
              imageUrl: a.imageUrl || PLACEHOLDER_IMG,
            }))
          : FALLBACK_BANNERS;
    promoAds.value = promo.length ? promo : [];
    mediaAd.value = media[0] || null;
    strengthAd.value = strength[0] || null;
    mapAds.value =
      map.length && map.some((a) => a.imageUrl)
        ? map.map((a) => ({ ...a, imageUrl: a.imageUrl || PLACEHOLDER_IMG }))
        : [];
    solutions.value = sols.list || [];
    resetHeroRail();
    restartAutoplay();
    restartMapAutoplay();
  } catch (e: any) {
    error.value = e?.message || '加载失败';
    banners.value = FALLBACK_BANNERS;
    promoAds.value = [];
    mediaAd.value = null;
    strengthAd.value = null;
    mapAds.value = [];
    resetHeroRail();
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
        <div
          class="ref-hero-rail"
          :class="{ 'ref-hero-rail--animating': railAnimating }"
          :style="railStyle"
          @transitionend="onRailTransitionEnd"
        >
          <a
            v-for="(item, i) in railBanners"
            :key="item.key"
            class="ref-hero-slide"
            :href="item.ad.linkUrl || '/consult.html'"
          >
            <img
              class="ref-hero-img"
              :src="item.ad.imageUrl || PLACEHOLDER_IMG"
              width="1920"
              height="600"
              :alt="item.ad.title"
              @error="onBannerImgError($event)"
            />
          </a>
        </div>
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
    <section v-if="dualAds.length" class="ref-dual">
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
          </a>
        </div>
      </div>
    </section>

    <!-- 4. 视频 / 仓配封面 -->
    <section v-if="mediaAd || strengthAd" class="ref-media">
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
        <div v-if="loading" class="container" style="padding: 24px 0; color: #999">
          加载中…
        </div>
        <div v-else class="ref-solutions-grid">
          <a
            v-for="(s, i) in homeSolutions"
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
    <section v-if="mapAds.length" class="ref-map" aria-label="服务网络广告轮播">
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
                :src="ad.imageUrl || PLACEHOLDER_IMG"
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
