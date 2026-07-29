<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { fetchSiteConfig, type SiteConfig } from '@/shared/api';

const props = defineProps<{
  active?: 'home' | 'about' | 'solutions' | 'help' | 'consult';
}>();

const site = ref<SiteConfig | null>(null);

onMounted(async () => {
  try {
    site.value = await fetchSiteConfig();
  } catch {
    /* ignore */
  }
});

function telHref(phone?: string) {
  return phone ? `tel:${phone.replace(/[^\d]/g, '')}` : undefined;
}
</script>

<template>
  <div class="site-topbar">
    <div class="topbar-inner">
      <span class="topbar-welcome">
        {{ site?.welcomeText || '您好，欢迎来到矮萝卜·企业 IT 设备租赁' }}
      </span>
      <div class="topbar-right">
        <span v-if="site?.bizHotline">
          业务咨询：
          <a :href="telHref(site.bizHotline)">{{ site.bizHotline }}</a>
        </span>
        <span v-if="site?.supportHotline">
          售后服务：
          <a :href="telHref(site.supportHotline)">{{ site.supportHotline }}</a>
        </span>
      </div>
    </div>
  </div>

  <header class="site-header">
    <div class="header-inner header-inner--clean">
      <a href="/" class="logo">
        <span class="logo-row">
          <img
            class="logo-img"
            src="/assets/logo.png"
            width="120"
            height="22"
            alt="Robor"
          />
        </span>
        <span class="logo-sub">AI 智能超级文印服务</span>
      </a>
      <nav class="nav-main" aria-label="主导航">
        <a href="/" :class="{ active: props.active === 'home' }">首页</a>
        <a href="/about.html" :class="{ active: props.active === 'about' }">
          关于矮萝卜
        </a>
      </nav>
      <div class="header-actions">
        <a href="/consult.html" class="btn btn-primary btn-consult">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21 12a8.5 8.5 0 0 1-8.5 8.5H7l-4 3V12A8.5 8.5 0 1 1 21 12Z"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <circle cx="9" cy="12" r="1.2" fill="currentColor" />
            <circle cx="12.5" cy="12" r="1.2" fill="currentColor" />
            <circle cx="16" cy="12" r="1.2" fill="currentColor" />
          </svg>
          在线咨询
        </a>
      </div>
    </div>
  </header>
</template>
