<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { watch } from 'vue';
import { ref } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import type { DashboardTrend } from '#/api/core/dashboard';

const props = defineProps<{
  data?: DashboardTrend | null;
  loading?: boolean;
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

function render(trend?: DashboardTrend | null) {
  const categories = trend?.categories?.length
    ? trend.categories
    : ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const leads = trend?.leads || categories.map(() => 0);
  const orders = trend?.orders || categories.map(() => 0);

  renderEcharts({
    grid: {
      bottom: 24,
      containLabel: true,
      left: 8,
      right: 12,
      top: 28,
    },
    legend: {
      data: ['留资线索', '新增订单'],
      right: 0,
      top: 0,
    },
    series: [
      {
        areaStyle: { opacity: 0.15 },
        data: leads,
        itemStyle: { color: '#5ab1ef' },
        name: '留资线索',
        smooth: true,
        type: 'line',
      },
      {
        areaStyle: { opacity: 0.1 },
        data: orders,
        itemStyle: { color: '#019680' },
        name: '新增订单',
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      boundaryGap: false,
      data: categories,
      type: 'category',
    },
    yAxis: {
      splitNumber: 4,
      type: 'value',
    },
  });
}

watch(
  () => [props.data, props.loading] as const,
  ([data, loading]) => {
    if (!loading) render(data);
  },
  { immediate: true, deep: true },
);
</script>

<template>
  <EchartsUI ref="chartRef" height="280px" />
</template>
