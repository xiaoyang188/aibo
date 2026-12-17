<template>
  <footer class="ref-footer">
    <div class="container">
      <div class="ref-footer-grid">
        <div class="ref-footer-brand">
          <a href="/" class="logo">
            <img
              class="logo-img"
              src="/assets/fot_logo.png"
              width="120"
              height="22"
              alt="Robor"
            />
          </a>
          <p>
            {{
              site?.footerIntro ||
              "专注企业 IT 设备租赁。官网为品牌展示，不含在线交易；报价与方案请通过线上咨询或电话沟通。"
            }}
          </p>
        </div>
        <div
          v-for="(col, ci) in footerColumns"
          :key="ci"
          class="ref-footer-col"
        >
          <h4>{{ col.title }}</h4>
          <ul>
            <li v-for="(link, li) in col.links" :key="li">
              <a :href="linkHref(link)">{{ link.label }}</a>
            </li>
            <li
              v-if="col.showServiceHours && site?.serviceHours"
              class="ref-footer-hours"
            >
              {{ site.serviceHours }}
            </li>
          </ul>
        </div>
        <div class="ref-footer-contact">
          <span class="ref-footer-phone-label">全国服务热线</span>
          <a class="ref-footer-phone" :href="telHref(site?.bizHotline)">
            {{ site?.bizHotline || "400-888-6688" }}
          </a>
          <div class="ref-footer-qr">
            <div class="ref-footer-qr-box">
              <img
                :src="site?.qrcodeUrl || '/assets/miniapp-qr.svg'"
                width="84"
                height="84"
                alt="客服二维码"
              />
            </div>
            <span>{{ site?.qrcodeHint || "扫码添加企业客服" }}</span>
          </div>
        </div>
      </div>
      <div class="ref-footer-bottom">
        <span>© 2026 矮萝卜科技 版权所有</span>
        <span>企业 IT 租赁 · 仅面向企业客户</span>
      </div>
    </div>
    <BackToTop />
  </footer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import BackToTop from "@/shared/BackToTop.vue";
import {
  fetchSiteConfig,
  type FooterColumn,
  type FooterLink,
  type SiteConfig,
} from "@/shared/api";

const DEFAULT_COLUMNS: FooterColumn[] = [
  {
    title: "关于我们",
    showServiceHours: false,
    links: [
      {
        label: "公司介绍",
        type: "url",
        value: "/about.html",
        href: "/about.html",
      },
      {
        label: "用户协议",
        type: "url",
        value: "/page.html?path=/agreement",
        href: "/page.html?path=/agreement",
      },
      {
        label: "隐私政策",
        type: "url",
        value: "/page.html?path=/privacy",
        href: "/page.html?path=/privacy",
      },
    ],
  },
  {
    title: "行业方案",
    showServiceHours: false,
    links: [
      {
        label: "全部方案",
        type: "url",
        value: "/solutions.html",
        href: "/solutions.html",
      },
      {
        label: "智慧教育",
        type: "url",
        value: "/solutions.html?categoryId=scat_edu",
        href: "/solutions.html?categoryId=scat_edu",
      },
      {
        label: "企业办公",
        type: "url",
        value: "/solutions.html?categoryId=scat_office",
        href: "/solutions.html?categoryId=scat_office",
      },
    ],
  },
  {
    title: "服务中心",
    showServiceHours: true,
    links: [
      {
        label: "在线咨询",
        type: "url",
        value: "/consult.html",
        href: "/consult.html",
      },
      {
        label: "帮助中心",
        type: "url",
        value: "/help.html",
        href: "/help.html",
      },
      {
        label: "常见问题",
        type: "url",
        value: "/help.html",
        href: "/help.html",
      },
    ],
  },
];

const site = ref<SiteConfig | null>(null);

const footerColumns = computed(() => {
  const cols = site.value?.footerColumns;
  return Array.isArray(cols) && cols.length ? cols : DEFAULT_COLUMNS;
});

function linkHref(link: FooterLink) {
  if (link.href) return link.href;
  if (link.type === "article" && link.value) {
    return `/help.html?id=${encodeURIComponent(link.value)}`;
  }
  if (link.type === "solution" && link.value) {
    return `/solution.html?id=${encodeURIComponent(link.value)}`;
  }
  return link.value || "#";
}

function telHref(phone?: string) {
  return phone ? `tel:${phone.replace(/[^\d]/g, "")}` : undefined;
}

onMounted(async () => {
  try {
    site.value = await fetchSiteConfig();
  } catch {
    /* ignore */
  }
});
</script>
