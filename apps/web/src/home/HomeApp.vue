<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import SiteChrome from "@/shared/SiteChrome.vue";
import SiteFooter from "@/shared/SiteFooter.vue";
import SplashOverlay from "@/shared/SplashOverlay.vue";
import {
  fetchAds,
  fetchHomeConfig,
  fetchSolutions,
  fetchSiteConfig,
  type AdItem,
  type HomeAdvantage,
  type SolutionItem,
} from "@/shared/api";

const showSplash = ref(true);

function onSplashDone() {
  showSplash.value = false;
  restartAutoplay();
  restartMapAutoplay();
}

function preloadHeroImage(url: string) {
  const src = String(url || "").trim();
  if (!src) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const img = new Image();
    const done = () => {
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, 8000);
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = src;
  });
}

function isHeroPriority(item: { ad: AdItem; key: string }) {
  const first = banners.value[0];
  if (!first || item.ad.id !== first.id) return false;
  return item.key.startsWith("real-") || item.key.startsWith("solo-");
}

const PLACEHOLDER_IMG = "/assets/quexingtu.png";

const FALLBACK_DUAL_ADS: AdItem[] = [
  {
    id: "dual-fb-1",
    title: "AI 智能教育",
    slot: "promo_banner",
    imageUrl: "/assets/mock/dual-office.jpg",
    linkUrl: "/consult.html",
  },
  {
    id: "dual-fb-2",
    title: "校园云打印",
    slot: "promo_banner",
    imageUrl: "/assets/mock/dual-label.jpg",
    linkUrl: "/consult.html",
  },
];

const FALLBACK_SOLUTION_AD: AdItem = {
  id: "sol-fb-1",
  title: "企业 IT 全场景租赁方案",
  slot: "solution_banner",
  imageUrl: "/assets/mock/solution-featured.jpg",
  linkUrl: "/solutions.html",
};

/** 无 CMS 广告时仅保留一条缺省 Banner，避免满屏 mock */
const FALLBACK_BANNERS: AdItem[] = [
  {
    id: "fb1",
    title: "免押金租赁·即租即用",
    slot: "home_banner",
    imageUrl: PLACEHOLDER_IMG,
    linkUrl: "/consult.html",
  },
];

const FEATURE_ICON_PATHS = [
  ["M2 3h20v14H2z", "M8 21h8", "M12 17v4"],
  [
    "M12 2v4",
    "M12 18v4",
    "M4.93 4.93l2.83 2.83",
    "M16.24 16.24l2.83 2.83",
    "M2 12h4",
    "M18 12h4",
    "M4.93 19.07l2.83-2.83",
    "M16.24 7.76l2.83-2.83",
  ],
  [
    "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z",
    "M3.27 6.96L12 12.01l8.73-5.05",
    "M12 22.08V12",
  ],
  ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
];

const siteHotline = ref("400-888-6688");
const playingVideoId = ref<string | null>(null);
const advantages = ref<HomeAdvantage[]>([]);
const banners = ref<AdItem[]>([]);
const promoAds = ref<AdItem[]>([]);
/** 企业视频介绍（原媒体背书 + 企业实力，同一广告位多条） */
const videoAds = ref<AdItem[]>([]);
const mapAds = ref<AdItem[]>([]);
const solutionAds = ref<AdItem[]>([]);
const solutions = ref<SolutionItem[]>([]);
const slide = ref(0);
/** 含首尾克隆的轨道下标；真实页对应 1..n */
const railIndex = ref(0);
const railAnimating = ref(false);
const mapSlide = ref(0);
const dualViewportRef = ref<HTMLElement | null>(null);
const dualStepIndex = ref(0);
const dualOffsetPx = ref(0);
const dualMaxOffset = ref(0);
const dualAnimating = ref(false);
const dualCanPrev = computed(() => dualOffsetPx.value > 1);
const dualCanNext = computed(
  () => dualMaxOffset.value - dualOffsetPx.value > 1,
);
let dualResizeObs: ResizeObserver | null = null;
const loading = ref(true);
const pageReady = ref(false);
const error = ref("");
let timer: ReturnType<typeof setInterval> | null = null;
let mapTimer: ReturnType<typeof setInterval> | null = null;

const dualAdsPool = computed(() =>
  promoAds.value.length >= 2 ? promoAds.value : FALLBACK_DUAL_ADS,
);

function dualGapPx(track: Element) {
  const gap = getComputedStyle(track).columnGap || getComputedStyle(track).gap;
  const parsed = parseFloat(gap);
  return Number.isFinite(parsed) ? parsed : 20;
}

function dualStepOffsets(viewport: HTMLElement, track: HTMLElement) {
  const cards = Array.from(
    track.querySelectorAll<HTMLElement>(".ref-dual-card"),
  );
  const vw = viewport.clientWidth;
  const maxOffset = Math.max(0, track.scrollWidth - vw);
  const gap = dualGapPx(track);
  const steps: number[] = [0];
  let cursor = 0;

  for (let i = 0; i < cards.length; i++) {
    const next = Math.min(cursor, maxOffset);
    if (next - steps[steps.length - 1] > 8) steps.push(next);
    cursor += cards[i].offsetWidth + gap;
  }

  if (maxOffset - steps[steps.length - 1] > 8) steps.push(maxOffset);
  return { steps, maxOffset };
}

function syncDualCarousel() {
  const viewport = dualViewportRef.value;
  const track = viewport?.querySelector<HTMLElement>(".ref-dual-track");
  if (!viewport || !track) {
    dualOffsetPx.value = 0;
    dualMaxOffset.value = 0;
    return;
  }

  viewport.style.setProperty("--dual-vw", `${viewport.clientWidth}px`);
  void track.offsetWidth;

  const { steps, maxOffset } = dualStepOffsets(viewport, track);
  dualMaxOffset.value = maxOffset;

  if (dualStepIndex.value >= steps.length) {
    dualStepIndex.value = Math.max(0, steps.length - 1);
  }

  dualOffsetPx.value = steps[dualStepIndex.value] ?? 0;
}

function prevDualSlide() {
  if (!dualCanPrev.value) return;
  dualAnimating.value = true;
  dualStepIndex.value -= 1;
  syncDualCarousel();
}

function nextDualSlide() {
  if (!dualCanNext.value) return;
  dualAnimating.value = true;
  dualStepIndex.value += 1;
  syncDualCarousel();
}

watch(dualAdsPool, () => {
  dualStepIndex.value = 0;
  dualAnimating.value = false;
  nextTick(syncDualCarousel);
});

const homeSolutions = computed(() => solutions.value.slice(0, 8));

const solutionAd = computed(() =>
  solutionAds.value.length ? solutionAds.value[0] : FALLBACK_SOLUTION_AD,
);

const solutionAdImage = computed(
  () => solutionAd.value.imageUrl || FALLBACK_SOLUTION_AD.imageUrl || "",
);

/** 首尾各克隆一张，实现单向无缝循环 */
const railBanners = computed(() => {
  const list = banners.value;
  if (list.length < 2)
    return list.map((ad, i) => ({ ad, key: `solo-${ad.id}-${i}` }));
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
  if (e.propertyName && e.propertyName !== "transform") return;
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
  if (el.dataset.fallback === "1") return;
  el.dataset.fallback = "1";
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
    playingVideoId.value = ad.id;
    return;
  }
  if (ad.linkUrl) {
    window.open(ad.linkUrl, "_blank", "noopener");
  }
}

let videoCoverObserver: ResizeObserver | null = null;

function releaseVideoCover() {
  videoCoverObserver?.disconnect();
  videoCoverObserver = null;
}

/** 画框已固定 16:9，交给 CSS object-fit:cover 铺满，避免再按定高裁切成细长条 */
function onInlineVideoReady(e: Event) {
  const video = e.currentTarget as HTMLVideoElement;
  video.style.width = "100%";
  video.style.height = "100%";
  video.style.objectFit = "cover";
  video.style.transform = "";
  releaseVideoCover();
}

function stopInlineVideo() {
  playingVideoId.value = null;
  releaseVideoCover();
}

function mediaCardStyle(ad: AdItem) {
  const style: Record<string, string> = {
    aspectRatio: "16 / 9",
    minHeight: "0",
    height: "auto",
    width: "100%",
  };
  if (ad.imageUrl && playingVideoId.value !== ad.id) {
    style.backgroundImage = `url(${ad.imageUrl})`;
  }
  return style;
}

function dualStyle(ad: AdItem) {
  const url = ad.imageUrl || "";
  if (!url) return undefined;
  return {
    backgroundImage: `url(${url})`,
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
    const [site, home, ads, promo, strength, map, solution, sols] =
      await Promise.all([
        fetchSiteConfig(),
        fetchHomeConfig(),
        fetchAds("home_banner"),
        fetchAds("promo_banner"),
        fetchAds("strength_banner"),
        fetchAds("map_banner"),
        fetchAds("solution_banner"),
        fetchSolutions({ pageSize: 8 }),
      ]);
    siteHotline.value = site.bizHotline || siteHotline.value;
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
    dualStepIndex.value = 0;
    dualAnimating.value = false;
    videoAds.value = strength.length ? strength : [];
    mapAds.value =
      map.length && map.some((a) => a.imageUrl)
        ? map.map((a) => ({ ...a, imageUrl: a.imageUrl || PLACEHOLDER_IMG }))
        : [];
    solutionAds.value = solution.length ? solution : [];
    solutions.value = sols.list || [];
    resetHeroRail();
    const heroUrl = banners.value[0]?.imageUrl || PLACEHOLDER_IMG;
    await preloadHeroImage(heroUrl);
  } catch (e: any) {
    error.value = e?.message || "加载失败";
    banners.value = FALLBACK_BANNERS;
    promoAds.value = [];
    videoAds.value = [];
    mapAds.value = [];
    solutionAds.value = [];
    resetHeroRail();
    await preloadHeroImage(PLACEHOLDER_IMG);
  } finally {
    loading.value = false;
    pageReady.value = true;
    nextTick(() => {
      syncDualCarousel();
      requestAnimationFrame(syncDualCarousel);
    });
  }
});

onMounted(() => {
  window.addEventListener("resize", syncDualCarousel);
  nextTick(() => {
    syncDualCarousel();
    if (typeof ResizeObserver !== "undefined" && dualViewportRef.value) {
      dualResizeObs = new ResizeObserver(() => syncDualCarousel());
      dualResizeObs.observe(dualViewportRef.value);
    }
  });
});

onUnmounted(() => {
  playingVideoId.value = null;
  releaseVideoCover();
  if (timer) clearInterval(timer);
  if (mapTimer) clearInterval(mapTimer);
  window.removeEventListener("resize", syncDualCarousel);
  dualResizeObs?.disconnect();
  dualResizeObs = null;
});
</script>

<template>
  <div class="page-bg page-home-ref">
    <SplashOverlay
      v-if="showSplash"
      :can-leave="pageReady"
      @done="onSplashDone"
    />
    <SiteChrome active="home" />

    <p
      v-if="error"
      class="container"
      style="color: #b42318; padding: 12px 16px"
    >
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
            v-for="item in railBanners"
            :key="item.key"
            class="ref-hero-slide"
            :href="item.ad.linkUrl || '/consult.html'"
          >
            <img
              class="ref-hero-img"
              :src="item.ad.imageUrl || PLACEHOLDER_IMG"
              width="1920"
              height="800"
              :alt="item.ad.title"
              :loading="isHeroPriority(item) ? 'eager' : 'lazy'"
              :fetchpriority="isHeroPriority(item) ? 'high' : 'low'"
              decoding="async"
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
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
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
            @click.stop="() => nextSlide()"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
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
      <div
        v-if="banners.length > 1"
        class="ref-hero-progress"
        role="tablist"
        aria-label="轮播进度"
      >
        <button
          v-for="(_, i) in banners"
          :key="`${i}-${slide === i ? 'on' : 'off'}`"
          type="button"
          class="ref-hero-progress-item"
          :class="{ active: i === slide }"
          :aria-label="`第 ${i + 1} 张`"
          :aria-selected="i === slide"
          @click="
            goSlide(i);
            restartAutoplay();
          "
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
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
              >
                <path
                  v-for="(d, pi) in FEATURE_ICON_PATHS[
                    i % FEATURE_ICON_PATHS.length
                  ]"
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

    <!-- 3. 双栏专题（横向滚动：主卡同宽，右侧露出下一张） -->
    <section class="ref-dual">
      <div class="container">
        <div class="ref-dual-wrap">
          <button
            type="button"
            class="ref-dual-arrow ref-dual-arrow--prev"
            aria-label="上一条"
            :disabled="!dualCanPrev"
            @click.stop="prevDualSlide"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
          <div ref="dualViewportRef" class="ref-dual-viewport">
            <div
              class="ref-dual-track"
              :class="{ 'ref-dual-track--animating': dualAnimating }"
              :style="{ transform: `translate3d(-${dualOffsetPx}px, 0, 0)` }"
            >
              <a
                v-for="ad in dualAdsPool"
                :key="ad.id"
                class="ref-dual-card"
                :href="ad.linkUrl || '/consult.html'"
                :style="dualStyle(ad)"
              ></a>
            </div>
          </div>
          <button
            type="button"
            class="ref-dual-arrow ref-dual-arrow--next"
            aria-label="下一条"
            :disabled="!dualCanNext"
            @click.stop="nextDualSlide"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- 4. 企业视频介绍（同一广告位多条竖排） -->
    <section v-if="videoAds.length" class="ref-media">
      <div class="container ref-media-stack">
        <div
          v-for="ad in videoAds"
          :key="ad.id"
          class="ref-media-card"
          :class="{ 'is-playing': playingVideoId === ad.id }"
          :style="mediaCardStyle(ad)"
        >
          <video
            v-if="playingVideoId === ad.id && ad.videoUrl"
            class="ref-media-video"
            :src="ad.videoUrl"
            :poster="ad.imageUrl || undefined"
            controls
            autoplay
            playsinline
            @loadedmetadata="onInlineVideoReady"
          />
          <button
            v-else
            type="button"
            class="ref-media-play"
            aria-label="播放视频"
            :disabled="!ad.videoUrl && !ad.linkUrl"
            @click="playMedia(ad)"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <button
            v-if="playingVideoId === ad.id && ad.videoUrl"
            type="button"
            class="ref-media-stop"
            aria-label="结束播放"
            @click="stopInlineVideo"
          >
            ×
          </button>
        </div>
      </div>
    </section>

    <!-- 5. 行业方案 -->

    <section class="ref-solutions" id="solutions">
      <div class="container">
        <div class="ref-solutions-header">
          <h2>全场景行业解决方案</h2>
          <p>覆盖智慧教育、企业办公等多行业场景</p>
        </div>
        <div
          v-if="loading"
          class="container"
          style="padding: 24px 0; color: #999"
        >
          加载中…
        </div>
        <div v-else class="ref-solutions-layout">
          <a
            class="solution-featured ref-solutions-ad"
            :href="solutionAd.linkUrl || '/solutions.html'"
          >
            <!-- <div class="solution-featured-content">
              <h3>{{ solutionAd.title }}</h3>
              <p>{{ SOLUTION_AD_DESC }}</p>
              <span class="btn btn-outline solution-featured-btn">查看更多</span>
            </div> -->
            <div class="solution-featured-scene" aria-hidden="true">
              <img
                v-if="solutionAdImage"
                class="solution-featured-photo"
                :src="solutionAdImage"
                alt=""
                loading="lazy"
              />
              <div v-else class="solution-scene">
                <svg
                  class="solution-scene-art solution-scene-art--lg"
                  viewBox="0 0 280 220"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="140"
                    cy="200"
                    rx="110"
                    ry="18"
                    fill="rgba(232,93,4,0.12)"
                  />
                  <rect
                    x="48"
                    y="108"
                    width="88"
                    height="58"
                    rx="6"
                    fill="rgba(255,255,255,0.55)"
                    stroke="rgba(232,93,4,0.25)"
                    stroke-width="1.5"
                  />
                  <rect
                    x="56"
                    y="116"
                    width="72"
                    height="40"
                    rx="3"
                    fill="rgba(232,93,4,0.15)"
                  />
                  <rect
                    x="148"
                    y="92"
                    width="96"
                    height="74"
                    rx="6"
                    fill="rgba(255,255,255,0.7)"
                    stroke="rgba(232,93,4,0.28)"
                    stroke-width="1.5"
                  />
                  <rect
                    x="156"
                    y="100"
                    width="80"
                    height="50"
                    rx="3"
                    fill="rgba(232,93,4,0.12)"
                  />
                  <rect
                    x="178"
                    y="166"
                    width="36"
                    height="6"
                    rx="2"
                    fill="rgba(232,93,4,0.2)"
                  />
                  <rect
                    x="72"
                    y="166"
                    width="40"
                    height="6"
                    rx="2"
                    fill="rgba(232,93,4,0.18)"
                  />
                  <circle
                    cx="210"
                    cy="72"
                    r="22"
                    fill="rgba(255,255,255,0.45)"
                    stroke="rgba(232,93,4,0.2)"
                    stroke-width="1.5"
                  />
                  <path
                    d="M200 72h20M210 62v20"
                    stroke="rgba(232,93,4,0.35)"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
                <span class="solution-scene-hint">背景附加场景图片</span>
              </div>
            </div>
          </a>
          <div class="ref-solutions-grid">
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
                <p>{{ s.summary || s.categoryName || "查看方案详情" }}</p>
                <span class="ref-sol-more">更多 &gt;&gt;</span>
              </div>
            </a>
          </div>
        </div>
        <div class="ref-solutions-more">
          <a href="/solutions.html" class="btn btn-outline">查看更多方案</a>
        </div>
      </div>
    </section>

    <!-- 6. 底部地图 / 服务网络轮播广告位（居中安全区，非全屏） -->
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
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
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
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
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
          <div
            v-if="mapAds.length > 1"
            class="carousel-dots ref-map-dots"
            role="tablist"
          >
            <button
              v-for="(_, i) in mapAds"
              :key="i"
              type="button"
              class="carousel-dot"
              :class="{ active: i === mapSlide }"
              :aria-label="`第 ${i + 1} 张`"
              :aria-selected="i === mapSlide"
              @click="
                goMapSlide(i);
                restartMapAutoplay();
              "
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 7. CTA -->
    <section class="ref-cta">
      <div class="container ref-cta-inner">
        <div class="ref-cta-copy">
          <img
            class="ref-cta-mascot"
            src="/assets/mascot-radish.png"
            width="88"
            height="128"
            alt=""
            decoding="async"
          />
          <div>
            <h3>专业客服在线咨询</h3>
            <p>
              提交需求，商务顾问 2 小时内回电 · 咨询热线
              <strong>{{ siteHotline }}</strong>
            </p>
          </div>
        </div>
        <a href="/consult.html" class="ref-cta-btn">立即咨询</a>
      </div>
    </section>

    <SiteFooter />
  </div>
</template>
