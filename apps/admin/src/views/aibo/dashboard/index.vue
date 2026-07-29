<script lang="ts" setup>
import type { TabOption } from '@vben/types';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import {
  AnalysisChartCard,
  AnalysisChartsTabs,
  AnalysisOverview,
  WorkbenchHeader,
  WorkbenchQuickNav,
  WorkbenchTodo,
  WorkbenchTrends,
} from '@vben/common-ui';
import { preferences } from '@vben/preferences';
import { useUserStore } from '@vben/stores';

import FunnelBar from './modules/funnel-bar.vue';
import LeadSource from './modules/lead-source.vue';
import LeadsTrend from './modules/leads-trend.vue';
import {
  DASHBOARD_USING_MOCK,
  mockHeaderStats,
  mockOverviewItems,
  mockQuickNavItems,
  mockTodoItems,
  mockTrendItems,
} from './mock-data';

defineOptions({ name: 'AiboDashboard' });

const router = useRouter();
const userStore = useUserStore();

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return '上午好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

const overviewItems = mockOverviewItems;
const quickNavItems = mockQuickNavItems;
const todoItems = ref(mockTodoItems);
const trendItems = mockTrendItems;

const chartTabs: TabOption[] = [
  { label: '近7日趋势', value: 'trend' },
  { label: '履约漏斗', value: 'funnel' },
];

function navTo(nav: (typeof quickNavItems)[number]) {
  if (nav.url?.startsWith('/')) {
    router.push(nav.url);
  }
}
</script>

<template>
  <div class="p-5">
    <WorkbenchHeader
      :avatar="userStore.userInfo?.avatar || preferences.app.defaultAvatar"
      :stats="mockHeaderStats"
    >
      <template #title>
        {{ greeting }}，{{ userStore.userInfo?.realName || '运营同学' }}，开始今天的履约工作
      </template>
      <template #description>
        <span v-if="DASHBOARD_USING_MOCK">
          指标为演示占位（mock）；优先处理待跟进线索与待装机订单，接入统计 API 后自动刷新
        </span>
        <span v-else>
          优先处理待跟进线索与待装机订单
        </span>
      </template>
    </WorkbenchHeader>

    <AnalysisOverview class="mt-5" :items="overviewItems" />

    <AnalysisChartsTabs :tabs="chartTabs" class="mt-5">
      <template #trend>
        <LeadsTrend />
      </template>
      <template #funnel>
        <FunnelBar />
      </template>
    </AnalysisChartsTabs>

    <div class="mt-5 flex flex-col lg:flex-row">
      <div class="mr-0 w-full lg:mr-4 lg:w-3/5">
        <WorkbenchTodo :items="todoItems" title="待办事项" />
        <WorkbenchTrends
          :items="trendItems"
          class="mt-5"
          title="业务动态"
        />
      </div>
      <div class="mt-5 w-full lg:mt-0 lg:w-2/5">
        <WorkbenchQuickNav
          :items="quickNavItems"
          title="快捷入口"
          @click="navTo"
        />
        <AnalysisChartCard class="mt-5" title="留资来源">
          <LeadSource />
        </AnalysisChartCard>
      </div>
    </div>
  </div>
</template>
