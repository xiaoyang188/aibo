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
    legend: {
      bottom: '2%',
      left: 'center',
    },
    series: [
      {
        avoidLabelOverlap: false,
        color: ['#5ab1ef', '#b6a2de', '#67e0e3', '#2ec7c9', '#ffb980'],
        data: sources,
        emphasis: {
          label: {
            fontSize: 12,
            fontWeight: 'bold',
            show: true,
          },
        },
        itemStyle: {
          borderRadius: 8,
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        name: '留资来源',
        radius: ['42%', '68%'],
        type: 'pie',
      },
    ],
    tooltip: {
      trigger: 'item',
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
