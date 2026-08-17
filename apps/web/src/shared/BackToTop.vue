<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

const visible = ref(false);
const SCROLL_THRESHOLD = 360;

function updateVisible() {
  visible.value = window.scrollY > SCROLL_THRESHOLD;
}

function scrollTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
}

onMounted(() => {
  window.addEventListener('scroll', updateVisible, { passive: true });
  updateVisible();
});

onUnmounted(() => {
  window.removeEventListener('scroll', updateVisible);
});
</script>

<template>
  <Transition name="back-top">
    <button
      v-show="visible"
      type="button"
      class="back-to-top"
      aria-label="回到顶部"
      @click="scrollTop"
    >
      <svg
        class="back-to-top-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 19V5M12 5l-6 6M12 5l6 6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>回到顶部</span>
    </button>
  </Transition>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  left: 50%;
  bottom: 28px;
  z-index: 90;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  font-size: 14px;
  font-weight: 600;
  font-family: var(--font-body);
  color: var(--text);
  background: var(--bg-white);
  border: 1px solid var(--border-dark);
  border-radius: 999px;
  box-shadow: var(--shadow-md);
  cursor: pointer;
  transition:
    color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    background 0.2s var(--ease),
    box-shadow 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.back-to-top:hover {
  color: var(--orange);
  border-color: var(--orange);
  background: var(--orange-light);
  box-shadow: 0 6px 20px rgba(232, 93, 4, 0.18);
}

.back-to-top:active {
  transform: translateX(-50%) translateY(1px);
}

.back-to-top-icon {
  flex-shrink: 0;
  color: var(--orange);
}

.back-top-enter-active,
.back-top-leave-active {
  transition:
    opacity 0.25s var(--ease),
    transform 0.25s var(--ease);
}

.back-top-enter-from,
.back-top-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(12px);
}

@media (max-width: 640px) {
  .back-to-top {
    bottom: 20px;
    padding: 9px 18px;
    font-size: 13px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-top-enter-active,
  .back-top-leave-active,
  .back-to-top {
    transition: none;
  }
}
</style>
