<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DeviceItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Switch, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchDevices, setDeviceStatus } from '#/api';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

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

async function handleToggleStatus(row: DeviceItem, checked: boolean | string | number) {
  const next = checked === true || checked === 1 || checked === 'true' ? 1 : 0;
  await setDeviceStatus(row.id, next);
  message.success(next === 1 ? '已上架' : '已下架');
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: false,
    schema: useGridFormSchema(),
    showCollapseButton: false,
    submitOnChange: false,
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
        <img
          v-if="row.coverUrl"
          :src="row.coverUrl"
          alt=""
          class="mx-auto h-10 w-10 rounded object-cover"
        />
        <span v-else class="text-muted-foreground">—</span>
      </template>
      <template #status="{ row }">
        <Switch
          :checked="row.status === 1"
          checked-children="上架"
          un-checked-children="下架"
          @change="(checked) => handleToggleStatus(row, checked)"
        />
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="handleEdit(row)">编辑</Button>
      </template>
    </Grid>
  </Page>
</template>
