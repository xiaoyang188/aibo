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

onMounted(async () => {
  document.body.style.overflow = 'hidden';
  try {
    await document.fonts.load('700 96px "DM Sans"');
  } catch {
    /* fallback */
  }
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
    aria-label="Robor"
    aria-modal="true"
    @click="skip"
  >
    <div class="web-splash-glow" aria-hidden="true" />
    <svg
      class="web-splash-mark"
      viewBox="0 0 640 180"
      role="img"
      aria-label="Robor"
    >
      <text class="web-splash-stroke" x="320" y="118" text-anchor="middle">
        Robor
      </text>
      <text class="web-splash-fill web-splash-fill--left" x="320" y="118" text-anchor="middle">
        Robor
      </text>
      <text class="web-splash-fill web-splash-fill--right" x="320" y="118" text-anchor="middle">
        Robor
      </text>
    </svg>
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

.web-splash-mark {
  position: relative;
  z-index: 1;
  width: min(72vw, 580px);
  height: auto;
  overflow: visible;
  opacity: 0;
  transform: translateY(10px) scale(0.985);
}

.web-splash.is-ready .web-splash-mark {
  animation: splash-enter 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.web-splash-stroke,
.web-splash-fill {
  font-family: 'DM Sans', sans-serif;
  font-size: 112px;
  font-weight: 700;
  letter-spacing: -0.04em;
}

.web-splash-stroke {
  fill: none;
  stroke: #c94c1a;
  stroke-width: 1.5;
  stroke-linecap: butt;
  stroke-linejoin: miter;
  stroke-dasharray: 860;
  stroke-dashoffset: 860;
}

.web-splash.is-ready .web-splash-stroke {
  animation:
    splash-stroke 1.25s cubic-bezier(0.33, 1, 0.32, 1) forwards,
    splash-stroke-fade 0.8s cubic-bezier(0.22, 1, 0.36, 1) 1.15s forwards;
}

.web-splash-fill {
  fill: #c94c1a;
  stroke: none;
}

.web-splash-fill--left {
  clip-path: inset(0 100% 0 0);
}

.web-splash-fill--right {
  clip-path: inset(0 0 0 100%);
}

.web-splash.is-ready .web-splash-fill--left {
  animation: splash-wipe-left 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.85s forwards;
}

.web-splash.is-ready .web-splash-fill--right {
  animation: splash-wipe-right 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.85s forwards;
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

@keyframes splash-stroke {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes splash-stroke-fade {
  to {
    stroke-opacity: 0.35;
  }
}

@keyframes splash-wipe-left {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0 49.4% 0 0);
  }
}

@keyframes splash-wipe-right {
  from {
    clip-path: inset(0 0 0 100%);
  }
  to {
    clip-path: inset(0 0 0 49.4%);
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

@media (prefers-reduced-motion: reduce) {
  .web-splash-glow,
  .web-splash-mark,
  .web-splash-stroke,
  .web-splash-fill {
    animation: none;
  }

  .web-splash-glow {
    opacity: 0.35;
  }

  .web-splash-mark {
    opacity: 1;
    transform: none;
  }

  .web-splash-stroke {
    stroke-dashoffset: 0;
    stroke-opacity: 0.35;
  }

  .web-splash-fill {
    clip-path: none;
  }
}
</style>
