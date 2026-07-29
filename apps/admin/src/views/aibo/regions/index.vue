<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { RegionItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Switch, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchRegions, updateRegion } from '#/api';

import Form from './modules/form.vue';

defineOptions({ name: 'RegionsPage' });

const [FormDrawer, formDrawerApi] = useVbenDrawer({
  connectedComponent: Form,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

async function handleToggle(
  row: RegionItem,
  checked: boolean | string | number,
) {
  const next = checked === true || checked === 1 || checked === 'true' ? 1 : 0;
  await updateRegion(row.id, { status: next });
  message.success(next === 1 ? '已启用' : '已停用');
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          allowClear: true,
          options: [
            { label: '启用', value: 1 },
            { label: '停用', value: 0 },
          ],
          placeholder: '全部状态',
        },
        fieldName: 'status',
        label: '状态',
      },
      {
        component: 'Input',
        componentProps: { allowClear: true, placeholder: '区域名称' },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'name', title: '区域名称', minWidth: 140, align: 'left' },
      {
        field: 'cities',
        title: '覆盖城市',
        minWidth: 220,
        align: 'left',
        formatter: ({ cellValue }) =>
          Array.isArray(cellValue) ? cellValue.join('、') : '—',
      },
      { field: 'salesCount', title: '商务人数', width: 100 },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      { title: '操作', width: 100, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async (_p, formValues) => {
          const list = await fetchRegions({
            status: formValues.status,
            keyword: formValues.keyword,
          });
          return { items: list, total: list.length };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: { custom: true, refresh: true, search: true, zoom: true },
  } as VxeTableGridOptions<RegionItem>,
});
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="handleRefresh" />
    <Grid table-title="区域配置">
      <template #toolbar-actions>
        <Button type="primary" @click="formDrawerApi.setData(null).open()">
          新增区域
        </Button>
      </template>
      <template #status="{ row }">
        <Switch
          :checked="row.status === 1"
          checked-children="启用"
          un-checked-children="停用"
          @change="(c) => handleToggle(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="formDrawerApi.setData(row).open()">编辑</Button>
      </template>
    </Grid>
  </Page>
</template>
