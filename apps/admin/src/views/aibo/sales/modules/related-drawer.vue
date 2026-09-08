<script lang="ts" setup>
import type { LeadItem, OrderItem, SalesItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { Empty, Tag } from 'ant-design-vue';

import { fetchSalesRelations } from '#/api';

import {
  DrawerBody,
  DrawerList,
  DrawerListItem,
  DrawerSection,
} from '../../modules/drawer';
import { LEAD_STATUS_COLOR } from '../../leads/data';
import { ORDER_STATUS_COLOR } from '../../orders/data';

defineOptions({ name: 'SalesRelatedDrawer' });

const sales = ref<SalesItem>();
const leads = ref<LeadItem[]>([]);
const orders = ref<OrderItem[]>([]);

const title = computed(() =>
  sales.value ? `关联业务 · ${sales.value.name}` : '关联业务',
);

function formatTime(value?: string | Date | null) {
  if (!value) return '';
  return String(value).replace('T', ' ').slice(0, 16);
}

function leadSubtitle(item: LeadItem) {
  return [item.contactName, item.city, item.sourceLabel, formatTime(item.createdAt)]
    .filter(Boolean)
    .join(' · ');
}

function orderSubtitle(item: OrderItem) {
  return [
    item.customerName,
    item.deviceSummary,
    item.monthlyRent != null ? `¥${Number(item.monthlyRent).toFixed(0)}/月` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

const [Drawer, drawerApi] = useVbenDrawer({
  showConfirmButton: false,
  cancelText: '关闭',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      sales.value = undefined;
      leads.value = [];
      orders.value = [];
      return;
    }
    const row = drawerApi.getData<SalesItem>();
    if (!row?.id) return;
    drawerApi.lock();
    try {
      const data = await fetchSalesRelations(row.id);
      sales.value = data.sales;
      leads.value = data.leads || [];
      orders.value = data.orders || [];
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="title" resizable>
    <DrawerBody>
      <DrawerSection tight>
        <template #title>
          关联线索
          <span class="text-muted-foreground ml-1 text-xs font-normal">
            {{ leads.length }} 条
          </span>
        </template>
        <DrawerList v-if="leads.length">
          <DrawerListItem
            v-for="item in leads"
            :key="item.id"
            :title="item.code"
            :subtitle="leadSubtitle(item)"
          >
            <template #action>
              <Tag
                class="!m-0"
                :color="LEAD_STATUS_COLOR[item.followStatus] || 'default'"
              >
                {{ item.followStatusLabel }}
              </Tag>
            </template>
          </DrawerListItem>
        </DrawerList>
        <Empty
          v-else
          description="暂无关联线索"
          :image="Empty.PRESENTED_IMAGE_SIMPLE"
        />
      </DrawerSection>

      <DrawerSection tight>
        <template #title>
          关联订单
          <span class="text-muted-foreground ml-1 text-xs font-normal">
            {{ orders.length }} 条
          </span>
        </template>
        <DrawerList v-if="orders.length">
          <DrawerListItem
            v-for="item in orders"
            :key="item.id"
            :title="item.code"
            :subtitle="orderSubtitle(item)"
          >
            <template #action>
              <Tag
                class="!m-0"
                :color="ORDER_STATUS_COLOR[item.status] || 'default'"
              >
                {{ item.statusLabel }}
              </Tag>
            </template>
          </DrawerListItem>
        </DrawerList>
        <Empty
          v-else
          description="暂无关联订单"
          :image="Empty.PRESENTED_IMAGE_SIMPLE"
        />
      </DrawerSection>
    </DrawerBody>
  </Drawer>
</template>
