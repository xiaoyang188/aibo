<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DeviceItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteDevice, fetchDevices, setDeviceStatus } from '#/api';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import GridThumb from '../modules/grid-thumb.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';

defineOptions({ name: 'DevicesPage' });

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

function handleEdit(row: DeviceItem) {
  formDrawerApi.setData(row).open();
}

async function handleToggleStatus(row: DeviceItem, checked: boolean) {
  await toggleRowStatus(row, checked, setDeviceStatus, {
    on: '已上架',
    off: '已下架',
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
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchDevices({
            categoryId: formValues.categoryId,
            status: formValues.status,
            keyword: formValues.keyword,
            page: page.currentPage,
            pageSize: page.pageSize,
          });
          return {
            items: data.list || [],
            total: data.total || 0,
          };
        },
      },
    },
    rowConfig: {
      isHover: true,
      keyField: 'id',
    },
    toolbarConfig: {
      custom: true,
      refresh: true,
      search: true,
      zoom: true,
    },
  } as VxeTableGridOptions<DeviceItem>,
});
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="handleRefresh" />
    <Grid table-title="设备管理">
      <template #toolbar-actions>
        <Button type="primary" @click="handleCreate">新增设备</Button>
      </template>
      <template #cover="{ row }">
        <GridThumb :src="row.coverUrl" :width="40" :height="40" />
      </template>
      <template #status="{ row }">
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="上架"
          unchecked-text="下架"
          @change="(c) => handleToggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.name"
          :delete-fn="() => deleteDevice(row.id)"
          @edit="handleEdit(row)"
          @deleted="handleRefresh"
        />
      </template>
    </Grid>
  </Page>
</template>
