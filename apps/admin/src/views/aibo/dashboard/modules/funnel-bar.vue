<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import type { DashboardFunnelItem } from '#/api/core/dashboard';

const props = defineProps<{
  data?: DashboardFunnelItem[] | null;
  loading?: boolean;
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const fallback: DashboardFunnelItem[] = [
  { name: '留资线索', value: 0, color: '#5ab1ef' },
  { name: '商务跟进', value: 0, color: '#b6a2de' },
  { name: '已签合同', value: 0, color: '#67e0e3' },
  { name: '装机完成', value: 0, color: '#2ec7c9' },
];

function render(items?: DashboardFunnelItem[] | null) {
  const funnel = items?.length ? items : fallback;
  renderEcharts({
    grid: {
      bottom: 0,
      containLabel: true,
      left: 8,
      right: 24,
      top: 8,
    },
    series: [
      {
        barWidth: 16,
        data: funnel.map((item) => ({
          itemStyle: { color: item.color },
          value: item.value,
        })),
        label: {
          formatter: '{c}',
          position: 'right',
          show: true,
        },
        name: '数量',
        type: 'bar',
      },
    ],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    xAxis: {
      show: false,
      type: 'value',
    },
    yAxis: {
      data: funnel.map((item) => item.name),
      type: 'category',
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
  <EchartsUI ref="chartRef" height="260px" />
</template>
