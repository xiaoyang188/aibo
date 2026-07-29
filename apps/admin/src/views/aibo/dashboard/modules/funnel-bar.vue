<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { mockFunnel } from '../mock-data';

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

onMounted(() => {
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
        data: mockFunnel.map((item) => ({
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
      data: mockFunnel.map((item) => item.name),
      type: 'category',
    },
  });
});
</script>

<template>
  <EchartsUI ref="chartRef" height="260px" />
</template>
