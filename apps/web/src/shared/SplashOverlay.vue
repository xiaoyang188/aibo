<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    /** 首页数据与首屏 Banner 就绪后再离场 */
    canLeave?: boolean;
  }>(),
  { canLeave: false },
);

const emit = defineEmits<{ done: [] }>();

const LOGO_SRC = '/assets/logo.png';
const MASCOT_SRC = '/assets/mascot-radish.png';
const MIN_MS = 1400;
const MAX_MS = 10000;
const FADE_MS = 640;

const leaving = ref(false);
const ready = ref(false);
let minElapsed = false;
let doneTimer: ReturnType<typeof setTimeout> | null = null;
let minTimer: ReturnType<typeof setTimeout> | null = null;
let finished = false;

function finish() {
  if (finished) return;
  finished = true;
  if (doneTimer) clearTimeout(doneTimer);
  if (minTimer) clearTimeout(minTimer);
  leaving.value = true;
  window.setTimeout(() => emit('done'), FADE_MS);
}

function tryFinish() {
  if (minElapsed && props.canLeave) finish();
}

function skip() {
  finish();
}

function preload(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

onMounted(async () => {
  document.body.style.overflow = 'hidden';
  await Promise.all([preload(LOGO_SRC), preload(MASCOT_SRC)]);
  ready.value = true;
  minTimer = setTimeout(() => {
    minElapsed = true;
    tryFinish();
  }, MIN_MS);
  doneTimer = setTimeout(finish, MAX_MS);
});

watch(
  () => props.canLeave,
  () => tryFinish(),
);

onUnmounted(() => {
  document.body.style.overflow = '';
  if (doneTimer) clearTimeout(doneTimer);
  if (minTimer) clearTimeout(minTimer);
});
</script>

<template>
  <div
    class="web-splash"
    :class="{ 'web-splash--leaving': leaving, 'is-ready': ready }"
    role="dialog"
    aria-label="Robor 矮萝卜"
    aria-modal="true"
    @click="skip"
  >
    <div class="web-splash-glow" aria-hidden="true" />
    <div class="web-splash-brand">
      <img
        class="web-splash-mark"
        :src="LOGO_SRC"
        width="580"
        height="108"
        alt="Robor"
        decoding="async"
        fetchpriority="high"
      />
      <img
        class="web-splash-mascot"
        :src="MASCOT_SRC"
        width="160"
        height="234"
        alt=""
        decoding="async"
        fetchpriority="high"
      />
    </div>
    <button type="button" class="web-splash-skip" @click.stop="skip">跳过</button>
  </div>
</template>

<style scoped>
.web-splash {
  position: fixed;
  inset: 0;
  z-index: 4000;
  display: grid;
  place-items: center;
  background:
    radial-gradient(ellipse 80% 55% at 50% 42%, #ffffff 0%, #f4f2ee 100%);
  cursor: pointer;
  transition: opacity 640ms cubic-bezier(0.22, 1, 0.36, 1);
}

.web-splash--leaving {
  opacity: 0;
  pointer-events: none;
}

.web-splash-glow {
  position: absolute;
  width: min(70vw, 640px);
  height: 240px;
  border-radius: 50%;
  background: radial-gradient(
    ellipse at center,
    rgb(201 76 26 / 10%) 0%,
    rgb(201 76 26 / 0%) 72%
  );
  opacity: 0;
  transform: scale(0.9);
  pointer-events: none;
}

.web-splash.is-ready .web-splash-glow {
  animation: splash-glow 2.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.web-splash-brand {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(14px, 3vw, 28px);
  opacity: 0;
  transform: translateY(10px) scale(0.985);
}

.web-splash.is-ready .web-splash-brand {
  animation: splash-enter 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.web-splash-mark {
  width: min(58vw, 420px);
  height: auto;
  display: block;
  object-fit: contain;
}

.web-splash-mascot {
  width: min(18vw, 132px);
  height: auto;
  display: block;
  object-fit: contain;
  flex-shrink: 0;
  filter: drop-shadow(0 10px 24px rgb(201 76 26 / 16%));
}

.web-splash-skip {
  position: absolute;
  z-index: 2;
  right: 28px;
  bottom: 24px;
  border: 0;
  background: transparent;
  color: #9ca3af;
  font: 400 12px/1.4 'Noto Sans SC', sans-serif;
  letter-spacing: 0.16em;
  cursor: pointer;
}

.web-splash-skip:hover {
  color: #c94c1a;
}

@keyframes splash-enter {
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes splash-glow {
  0% {
    opacity: 0;
    transform: scale(0.9);
  }
  55% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0.45;
    transform: scale(1.04);
  }
}

@media (max-width: 640px) {
  .web-splash-brand {
    gap: 12px;
  }

  .web-splash-mark {
    width: min(62vw, 280px);
  }

  .web-splash-mascot {
    width: min(22vw, 96px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .web-splash-glow,
  .web-splash-brand {
    animation: none;
  }

  .web-splash-glow {
    opacity: 0.35;
  }

  .web-splash-brand {
    opacity: 1;
    transform: none;
  }
}
</style>
