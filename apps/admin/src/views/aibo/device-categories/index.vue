<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DeviceCategory } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDeviceCategory,
  fetchDeviceCategories,
  updateDeviceCategory,
} from '#/api';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';

defineOptions({ name: 'DeviceCategoriesPage' });

const [FormDrawer, formDrawerApi] = useVbenDrawer({
  connectedComponent: Form,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleCreate() {
  formDrawerApi.setData(null).open();
}

function handleEdit(row: DeviceCategory) {
  formDrawerApi.setData(row).open();
}

async function handleToggleStatus(row: DeviceCategory, checked: boolean) {
  await toggleRowStatus(row, checked, (id, status) =>
    updateDeviceCategory(id, { status }),
  {
    on: '已启用',
    off: '已停用',
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: false,
    schema: useGridFormSchema(),
    showCollapseButton: false,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async (_params, formValues) => {
          const list = await fetchDeviceCategories(false);
          const keyword = String(formValues.keyword || '')
            .trim()
            .toLowerCase();
          const status = formValues.status;
          const filtered = list.filter((item) => {
            if (status === 0 || status === 1) {
              if (item.status !== status) return false;
            }
            if (keyword && !item.name.toLowerCase().includes(keyword)) {
              return false;
            }
            return true;
          });
          return { items: filtered, total: filtered.length };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: {
      custom: true,
      refresh: true,
      search: true,
      zoom: true,
    },
  } as VxeTableGridOptions<DeviceCategory>,
});
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="handleRefresh" />
    <Grid table-title="设备分类">
      <template #toolbar-actions>
        <Button type="primary" @click="handleCreate">新增分类</Button>
      </template>
      <template #status="{ row }">
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="启用"
          unchecked-text="停用"
          @change="(c) => handleToggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.name"
          :delete-fn="() => deleteDeviceCategory(row.id)"
          @edit="handleEdit(row)"
          @deleted="handleRefresh"
        />
      </template>
    </Grid>
  </Page>
</template>
