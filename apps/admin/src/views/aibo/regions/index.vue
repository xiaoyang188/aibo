<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { RegionItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteRegion, fetchRegions, updateRegion } from '#/api';

import Form from './modules/form.vue';
import { withAllOption } from '../modules/filter-select';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';

defineOptions({ name: 'RegionsPage' });

const [FormDrawer, formDrawerApi] = useVbenDrawer({
  connectedComponent: Form,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

async function handleToggle(row: RegionItem, checked: boolean) {
  await toggleRowStatus(row, checked, (id, status) =>
    updateRegion(id, { status }),
  {
    on: '已启用',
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
              { label: '启用', value: 1 },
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
      { title: '操作', width: 140, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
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
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="启用"
          unchecked-text="停用"
          @change="(c) => handleToggle(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.name"
          :delete-fn="() => deleteRegion(row.id)"
          @edit="formDrawerApi.setData(row).open()"
          @deleted="handleRefresh"
        />
      </template>
    </Grid>
  </Page>
</template>
