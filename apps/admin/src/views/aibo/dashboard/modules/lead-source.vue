<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import type { DashboardLeadSourceItem } from '#/api/core/dashboard';

const props = defineProps<{
  data?: DashboardLeadSourceItem[] | null;
  loading?: boolean;
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

function render(items?: DashboardLeadSourceItem[] | null) {
  const sources = items?.length ? items : [{ name: '暂无数据', value: 0 }];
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
        data: sources.map((item) => item.value),
        itemStyle: { color: '#c45a12' },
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
      data: sources.map((item) => item.name),
      inverse: true,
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
