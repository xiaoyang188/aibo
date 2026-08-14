<script lang="ts" setup>
import type { TabOption } from '@vben/types';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { AnalysisChartsTabs, useVbenDrawer, WorkbenchHeader } from '@vben/common-ui';
import { preferences } from '@vben/preferences';
import { useUserStore } from '@vben/stores';

import { Button, message } from 'ant-design-vue';

import { fetchLead, fetchOrder } from '#/api';
import {
  fetchDashboardSummary,
  type DashboardQueueItem,
  type DashboardSummary,
} from '#/api/core/dashboard';

import FunnelBar from './modules/funnel-bar.vue';
import LeadSource from './modules/lead-source.vue';
import LeadsTrend from './modules/leads-trend.vue';
import OpsMetrics from './modules/ops-metrics.vue';
import OpsQueue from './modules/ops-queue.vue';
import FollowDrawer from '../leads/modules/follow-drawer.vue';
import DetailDrawer from '../orders/modules/detail-drawer.vue';

defineOptions({ name: 'AiboDashboard' });

const router = useRouter();
const userStore = useUserStore();

const loading = ref(true);
const loadError = ref('');
const summary = ref<DashboardSummary | null>(null);

const [FollowPanel, followDrawerApi] = useVbenDrawer({
  connectedComponent: FollowDrawer,
  destroyOnClose: true,
});

const [DetailPanel, detailDrawerApi] = useVbenDrawer({
  connectedComponent: DetailDrawer,
  destroyOnClose: true,
});

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return '上午好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

const dateLabel = computed(() => {
  const d = new Date();
  const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日 周${week}`;
});

const overviewItems = computed(() => {
  const o = summary.value?.overview;
  return [
    {
      title: '今日留资',
      totalTitle: '本月累计',
      totalValue: o?.leadsMonth ?? 0,
      value: o?.leadsToday ?? 0,
      to: '/lease/leads',
    },
    {
      title: '待装机',
      totalTitle: '本月新增订单',
      totalValue: o?.ordersMonth ?? 0,
      value: o?.pendingOrders ?? 0,
      warn: true,
      to: '/lease/orders?status=pending_install',
    },
    {
      title: '履约中',
      totalTitle: '累计有效订单',
      totalValue: o?.ordersTotal ?? 0,
      value: o?.fulfillingOrders ?? 0,
      to: '/lease/orders?status=fulfilling',
    },
    {
      title: '本月成交',
      totalTitle: '本月新增订单',
      totalValue: o?.ordersTotal ?? 0,
      value: o?.ordersMonth ?? 0,
      to: '/lease/orders',
    },
  ];
});

const chartTabs: TabOption[] = [
  { label: '近7日趋势', value: 'trend' },
  { label: '履约漏斗', value: 'funnel' },
  { label: '线索来源', value: 'source' },
];

function go(path?: string) {
  if (path?.startsWith('/')) router.push(path);
}

async function openLead(item: DashboardQueueItem) {
  try {
    const detail = await fetchLead(item.id);
    followDrawerApi.setData(detail).open();
  } catch (err: any) {
    message.error(err?.message || '加载线索失败');
  }
}

async function openOrder(item: DashboardQueueItem) {
  try {
    const detail = await fetchOrder(item.id);
    detailDrawerApi.setData(detail).open();
  } catch (err: any) {
    message.error(err?.message || '加载订单失败');
  }
}

async function loadSummary() {
  loading.value = true;
  loadError.value = '';
  try {
    summary.value = await fetchDashboardSummary();
  } catch (err: any) {
    summary.value = null;
    loadError.value = err?.message || '看板加载失败';
  } finally {
    loading.value = false;
  }
}

onMounted(loadSummary);
</script>

<template>
  <div class="p-5">
    <FollowPanel @success="loadSummary" />
    <DetailPanel @success="loadSummary" />

    <div class="flex items-start justify-between gap-4">
      <WorkbenchHeader
        class="min-w-0 flex-1"
        :avatar="userStore.userInfo?.avatar || preferences.app.defaultAvatar"
        :stats="[]"
      >
        <template #title>
          {{ greeting }}，{{ userStore.userInfo?.realName || '运营同学' }}，开始今天的履约工作
        </template>
        <template #description>
          {{ dateLabel }} · 优先处理待跟进线索与待装机订单
        </template>
      </WorkbenchHeader>
      <Button :loading="loading" @click="loadSummary">刷新</Button>
    </div>

    <div
      v-if="loadError"
      class="border-border mt-5 rounded-lg border px-4 py-8 text-center"
    >
      <p class="text-muted-foreground text-sm">{{ loadError }}</p>
      <Button class="mt-3" type="primary" @click="loadSummary">重试</Button>
    </div>

    <template v-else>
      <OpsMetrics
        class="mt-5"
        :items="overviewItems"
        @click="(item) => go(item.to)"
      />

      <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-5">
        <OpsQueue
          class="xl:col-span-2"
          :leads="summary?.queue?.leads || []"
          :orders="summary?.queue?.orders || []"
          :pending-leads="summary?.header?.pendingLeads ?? 0"
          :pending-orders="summary?.header?.pendingOrders ?? 0"
          @open-lead="openLead"
          @open-order="openOrder"
          @more-leads="go('/lease/leads?followStatus=pending')"
          @more-orders="go('/lease/orders?status=pending_install')"
        />
        <AnalysisChartsTabs :tabs="chartTabs" class="xl:col-span-3">
          <template #trend>
            <LeadsTrend :data="summary?.trend" :loading="loading" />
          </template>
          <template #funnel>
            <FunnelBar :data="summary?.funnel" :loading="loading" />
          </template>
          <template #source>
            <LeadSource :data="summary?.leadSources" :loading="loading" />
          </template>
        </AnalysisChartsTabs>
      </div>
    </template>
  </div>
</template>
