<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { OrderItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchOrders } from '#/api';

import { ORDER_STATUS_COLOR, ORDER_STATUS_OPTIONS } from './data';
import CreateDrawer from './modules/create-drawer.vue';
import DetailDrawer from './modules/detail-drawer.vue';

defineOptions({ name: 'OrdersPage' });

const [DetailPanel, detailDrawerApi] = useVbenDrawer({
  connectedComponent: DetailDrawer,
  destroyOnClose: true,
});

const [CreatePanel, createDrawerApi] = useVbenDrawer({
  connectedComponent: CreateDrawer,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleCreate() {
  createDrawerApi.open();
}

function handleOpen(row: OrderItem, focusProof = false) {
  detailDrawerApi.setData({ ...row, focusProof }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          allowClear: true,
          options: ORDER_STATUS_OPTIONS,
          placeholder: '全部状态',
        },
        fieldName: 'status',
        label: '状态',
      },
      {
        component: 'Input',
        componentProps: {
          allowClear: true,
          placeholder: '订单号 / 客户 / 设备 / 商务',
        },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'code', title: '订单号', minWidth: 150, align: 'left' },
      { field: 'customerName', title: '客户', minWidth: 120, align: 'left' },
      { field: 'deviceSummary', title: '设备', minWidth: 140, align: 'left' },
      {
        field: 'salesName',
        title: '商务',
        width: 100,
        formatter: ({ cellValue }) => cellValue || '待关联',
      },
      {
        field: 'monthlyRent',
        title: '月租',
        width: 100,
        formatter: ({ cellValue }) =>
          cellValue == null ? '—' : `¥${Number(cellValue).toFixed(0)}`,
      },
      {
        field: 'signedAt',
        title: '签约日',
        width: 120,
        formatter: ({ cellValue }) =>
          cellValue ? String(cellValue).slice(0, 10) : '—',
      },
      {
        field: 'status',
        title: '状态',
        width: 110,
        slots: { default: 'status' },
      },
      {
        title: '操作',
        width: 220,
        fixed: 'right',
        showOverflow: false,
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchOrders({
            status: formValues.status,
            keyword: formValues.keyword,
            page: page.currentPage,
            pageSize: page.pageSize,
          });
          return { items: data.list || [], total: data.total || 0 };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: { custom: true, refresh: true, search: true, zoom: true },
  } as VxeTableGridOptions<OrderItem>,
});
</script>

<template>
  <Page auto-content-height>
    <CreatePanel @success="handleRefresh" />
    <DetailPanel @success="handleRefresh" />
    <Grid table-title="订单管理">
      <template #toolbar-actions>
        <Button type="primary" @click="handleCreate">手工建单</Button>
      </template>
      <template #status="{ row }">
        <Tag :color="ORDER_STATUS_COLOR[row.status] || 'default'">
          {{ row.statusLabel }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <div class="flex flex-nowrap items-center justify-center gap-1 whitespace-nowrap">
          <Button type="link" class="px-1" @click="handleOpen(row)">详情</Button>
          <Button
            v-if="row.status === 'pending_install'"
            type="link"
            class="px-1"
            @click="handleOpen(row, true)"
          >
            上传装机凭证
          </Button>
        </div>
      </template>
    </Grid>
  </Page>
</template>
