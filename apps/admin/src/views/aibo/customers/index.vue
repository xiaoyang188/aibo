<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CustomerItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchCustomers } from '#/api';

import DetailDrawer from './modules/detail-drawer.vue';
import { withAllOption } from '../modules/filter-select';

defineOptions({ name: 'CustomersPage' });

const TYPE_COLOR: Record<string, string> = {
  contract: 'blue',
  mp_user: 'cyan',
};

const [DetailPanel, detailDrawerApi] = useVbenDrawer({
  connectedComponent: DetailDrawer,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleOpen(row: CustomerItem) {
  detailDrawerApi.setData(row).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          options: withAllOption(
            [
              { label: '签约客户', value: 'contract' },
              { label: '小程序用户', value: 'mp_user' },
            ],
            '全部类型',
          ),
        },
        defaultValue: '',
        fieldName: 'type',
        label: '客户类型',
      },
      {
        component: 'Input',
        componentProps: {
          allowClear: true,
          placeholder: '名称 / 联系人 / 电话 / 城市',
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
      { field: 'name', title: '客户名称', minWidth: 160, align: 'left' },
      { field: 'type', title: '类型', width: 120, slots: { default: 'type' } },
      {
        field: 'contactName',
        title: '联系人',
        width: 100,
        formatter: ({ cellValue }) => cellValue || '—',
      },
      {
        field: 'phone',
        title: '联系方式',
        minWidth: 130,
        formatter: ({ cellValue }) => cellValue || '—',
      },
      {
        field: 'city',
        title: '城市',
        width: 90,
        formatter: ({ cellValue }) => cellValue || '—',
      },
      { field: 'orderCount', title: '关联订单', width: 100 },
      {
        field: 'lastActiveAt',
        title: '最近活跃',
        width: 170,
        formatter: 'formatDateTime',
      },
      {
        title: '操作',
        width: 100,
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
          const data = await fetchCustomers({
            type: formValues.type,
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
  } as VxeTableGridOptions<CustomerItem>,
});
</script>

<template>
  <Page auto-content-height>
    <DetailPanel @success="handleRefresh" />
    <Grid table-title="客户列表">
      <template #type="{ row }">
        <Tag :color="TYPE_COLOR[row.type] || 'default'">
          {{ row.typeLabel }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="handleOpen(row)">详情</Button>
      </template>
    </Grid>
  </Page>
</template>
