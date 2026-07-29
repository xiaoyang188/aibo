<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { mockLeadsTrend } from '../mock-data';

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

onMounted(() => {
  renderEcharts({
    grid: {
      bottom: 24,
      containLabel: true,
      left: 8,
      right: 12,
      top: 28,
    },
    legend: {
      data: ['留资线索', '成交订单'],
      right: 0,
      top: 0,
    },
    series: [
      {
        areaStyle: { opacity: 0.15 },
        data: mockLeadsTrend.leads,
        itemStyle: { color: '#5ab1ef' },
        name: '留资线索',
        smooth: true,
        type: 'line',
      },
      {
        areaStyle: { opacity: 0.1 },
        data: mockLeadsTrend.orders,
        itemStyle: { color: '#019680' },
        name: '成交订单',
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      boundaryGap: false,
      data: mockLeadsTrend.categories,
      type: 'category',
    },
    yAxis: {
      splitNumber: 4,
      type: 'value',
    },
  });
});
</script>

<template>
  <EchartsUI ref="chartRef" height="280px" />
</template>
