<script lang="ts" setup>
import type { DashboardFunnelItem } from '#/api/core/dashboard';

const props = defineProps<{
  data?: DashboardFunnelItem[] | null;
  loading?: boolean;
}>();

const fallback: DashboardFunnelItem[] = [
  { name: '留资线索', value: 0, color: '#c45a12', rate: null },
  { name: '商务跟进', value: 0, color: '#8a5a32', rate: null },
  { name: '已签合同', value: 0, color: '#5c616b', rate: null },
  { name: '装机完成', value: 0, color: '#3d7a5a', rate: null },
];

function items() {
  return props.data?.length ? props.data : fallback;
}

function maxValue() {
  return Math.max(1, ...items().map((item) => item.value));
}
</script>

<template>
  <div v-if="loading" class="text-muted-foreground py-10 text-center text-sm">
    加载中…
  </div>
  <div v-else class="flex flex-col gap-3 py-1">
    <div v-for="item in items()" :key="item.name" class="flex items-center gap-3">
      <div class="w-20 shrink-0 text-sm">{{ item.name }}</div>
      <div class="bg-muted h-2 flex-1 overflow-hidden rounded-full">
        <div
          class="h-full rounded-full"
          :style="{
            width: `${Math.round((item.value / maxValue()) * 100)}%`,
            background: item.color,
          }"
        />
      </div>
      <div class="w-24 shrink-0 text-right text-sm tabular-nums">
        {{ item.value }}
        <span
          v-if="item.rate != null"
          class="text-muted-foreground ml-1 text-xs"
        >{{ item.rate }}%</span>
      </div>
    </div>
  </div>
</template>
