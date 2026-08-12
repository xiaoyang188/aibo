<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { SalesItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteSales, fetchSales, updateSales } from '#/api';

import Form from './modules/form.vue';
import { withAllOption } from '../modules/filter-select';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';

defineOptions({ name: 'SalesPage' });

const [FormDrawer, formDrawerApi] = useVbenDrawer({
  connectedComponent: Form,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

async function handleToggle(row: SalesItem, checked: boolean) {
  await toggleRowStatus(row, checked, (id, status) =>
    updateSales(id, { status }),
  {
    on: '已设为在职',
    off: '已停用',
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          options: withAllOption(
            [
              { label: '在职', value: 1 },
              { label: '停用', value: 0 },
            ],
            '全部状态',
          ),
        },
        defaultValue: '',
        fieldName: 'status',
        label: '状态',
      },
      {
        component: 'Input',
        componentProps: { allowClear: true, placeholder: '姓名 / 手机号' },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'name', title: '姓名', minWidth: 100 },
      { field: 'phone', title: '手机号', minWidth: 130 },
      {
        field: 'regions',
        title: '负责区域',
        minWidth: 180,
        align: 'left',
        formatter: ({ cellValue }) =>
          Array.isArray(cellValue) ? cellValue.join(' / ') : '—',
      },
      { field: 'leadCount', title: '关联线索', width: 100 },
      { field: 'orderCount', title: '在途订单', width: 100 },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      { title: '操作', width: 140, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async (_p, formValues) => {
          const list = await fetchSales({
            status: formValues.status,
            keyword: formValues.keyword,
          });
          return { items: list, total: list.length };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: { custom: true, refresh: true, search: true, zoom: true },
  } as VxeTableGridOptions<SalesItem>,
});
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="handleRefresh" />
    <Grid table-title="商务列表">
      <template #toolbar-actions>
        <Button type="primary" @click="formDrawerApi.setData(null).open()">
          新增商务
        </Button>
      </template>
      <template #status="{ row }">
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="在职"
          unchecked-text="停用"
          @change="(c) => handleToggle(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.name"
          :delete-fn="() => deleteSales(row.id)"
          @edit="formDrawerApi.setData(row).open()"
          @deleted="handleRefresh"
        />
      </template>
    </Grid>
  </Page>
</template>
