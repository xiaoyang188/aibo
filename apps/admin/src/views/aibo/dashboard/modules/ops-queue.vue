<script lang="ts" setup>
import type { DashboardQueueItem } from '#/api/core/dashboard';

import { computed, ref } from 'vue';

import { Button, Tag } from 'ant-design-vue';

const props = defineProps<{
  leads: DashboardQueueItem[];
  orders: DashboardQueueItem[];
  pendingLeads: number;
  pendingOrders: number;
}>();

const emit = defineEmits<{
  openLead: [item: DashboardQueueItem];
  openOrder: [item: DashboardQueueItem];
  moreLeads: [];
  moreOrders: [];
}>();

const tab = ref<'leads' | 'orders'>('leads');

const rows = computed(() =>
  tab.value === 'leads' ? props.leads : props.orders,
);

const emptyText = computed(() =>
  tab.value === 'leads' ? '暂无待跟进线索' : '暂无待装机订单',
);
</script>

<template>
  <div class="card-box">
    <div class="flex items-center justify-between gap-3 px-4 pt-4">
      <div class="flex gap-1">
        <button
          type="button"
          class="rounded-md px-3 py-1.5 text-sm"
          :class="
            tab === 'leads'
              ? 'bg-accent text-foreground'
              : 'text-muted-foreground hover:bg-accent/50'
          "
          @click="tab = 'leads'"
        >
          待跟进线索
          <span class="tabular-nums">{{ pendingLeads }}</span>
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-1.5 text-sm"
          :class="
            tab === 'orders'
              ? 'bg-accent text-foreground'
              : 'text-muted-foreground hover:bg-accent/50'
          "
          @click="tab = 'orders'"
        >
          待装机
          <span class="tabular-nums">{{ pendingOrders }}</span>
        </button>
      </div>
      <Button
        type="link"
        size="small"
        @click="tab === 'leads' ? emit('moreLeads') : emit('moreOrders')"
      >
        全部
      </Button>
    </div>

    <div v-if="!rows.length" class="px-4 py-8 text-center">
      <p class="text-muted-foreground text-sm">{{ emptyText }}</p>
      <Button
        class="mt-3"
        @click="tab === 'leads' ? emit('moreLeads') : emit('moreOrders')"
      >
        {{ tab === 'leads' ? '去线索列表' : '去订单列表' }}
      </Button>
    </div>

    <ul v-else class="divide-border divide-y px-2 py-2">
      <li
        v-for="item in rows"
        :key="item.id"
        class="hover:bg-accent/40 flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5"
        @click="tab === 'leads' ? emit('openLead', item) : emit('openOrder', item)"
      >
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-medium">
            {{ item.title }}
            <span class="text-muted-foreground ml-2 font-normal tabular-nums">{{
              item.code
            }}</span>
          </div>
          <div class="text-muted-foreground mt-0.5 truncate text-xs">
            {{ item.extra || '—' }}
          </div>
        </div>
        <Tag>{{ item.statusLabel }}</Tag>
        <span class="text-primary shrink-0 text-xs">去处理</span>
      </li>
    </ul>
  </div>
</template>
