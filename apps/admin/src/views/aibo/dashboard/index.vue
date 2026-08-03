<script lang="ts" setup>
import type { TabOption } from '@vben/types';
import type { AnalysisOverviewItem } from '@vben/common-ui';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import {
  AnalysisChartsTabs,
  AnalysisOverview,
  WorkbenchHeader,
  WorkbenchQuickNav,
} from '@vben/common-ui';
import {
  SvgBellIcon,
  SvgCakeIcon,
  SvgCardIcon,
  SvgDownloadIcon,
} from '@vben/icons';
import { preferences } from '@vben/preferences';
import { useUserStore } from '@vben/stores';

import {
  fetchDashboardSummary,
  type DashboardSummary,
} from '#/api/core/dashboard';

import FunnelBar from './modules/funnel-bar.vue';
import LeadsTrend from './modules/leads-trend.vue';
import { quickNavItems } from './quick-nav';

defineOptions({ name: 'AiboDashboard' });

const router = useRouter();
const userStore = useUserStore();

const loading = ref(true);
const summary = ref<DashboardSummary | null>(null);

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return '上午好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

const headerStats = computed(() => {
  const h = summary.value?.header;
  return [
    { label: '待跟进', value: h?.pendingLeads ?? '-' },
    { label: '待装机', value: h?.pendingOrders ?? '-' },
    { label: '履约中', value: h?.fulfillingOrders ?? '-' },
  ];
});

const overviewItems = computed<AnalysisOverviewItem[]>(() => {
  const o = summary.value?.overview;
  return [
    {
      icon: SvgCardIcon,
      title: '今日新增留资',
      totalTitle: '本月累计',
      totalValue: o?.leadsMonth ?? 0,
      value: o?.leadsToday ?? 0,
    },
    {
      icon: SvgBellIcon,
      title: '待装机订单',
      totalTitle: '本月订单',
      totalValue: o?.ordersMonth ?? 0,
      value: o?.pendingOrders ?? 0,
    },
    {
      icon: SvgCakeIcon,
      title: '履约中合同',
      totalTitle: '累计订单',
      totalValue: o?.ordersTotal ?? 0,
      value: o?.fulfillingOrders ?? 0,
    },
    {
      icon: SvgDownloadIcon,
      title: '本月成交额(万)',
      totalTitle: '年度成交(万)',
      totalValue: o?.yearDealWan ?? 0,
      value: o?.monthDealWan ?? 0,
    },
  ];
});

const chartTabs: TabOption[] = [
  { label: '近7日趋势', value: 'trend' },
  { label: '履约漏斗', value: 'funnel' },
];

function navTo(nav: (typeof quickNavItems)[number]) {
  if (nav.url?.startsWith('/')) {
    router.push(nav.url);
  }
}

async function loadSummary() {
  loading.value = true;
  try {
    summary.value = await fetchDashboardSummary();
  } catch {
    summary.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(loadSummary);
</script>

<template>
  <div class="p-5">
    <WorkbenchHeader
      :avatar="userStore.userInfo?.avatar || preferences.app.defaultAvatar"
      :stats="headerStats"
    >
      <template #title>
        {{ greeting }}，{{ userStore.userInfo?.realName || '运营同学' }}，开始今天的履约工作
      </template>
      <template #description>
        优先处理待跟进线索与待装机订单
      </template>
    </WorkbenchHeader>

    <AnalysisOverview class="mt-5" :items="overviewItems" />

    <AnalysisChartsTabs :tabs="chartTabs" class="mt-5">
      <template #trend>
        <LeadsTrend :data="summary?.trend" :loading="loading" />
      </template>
      <template #funnel>
        <FunnelBar :data="summary?.funnel" :loading="loading" />
      </template>
    </AnalysisChartsTabs>

    <WorkbenchQuickNav
      class="mt-5"
      :items="quickNavItems"
      title="快捷入口"
      @click="navTo"
    />
  </div>
</template>
