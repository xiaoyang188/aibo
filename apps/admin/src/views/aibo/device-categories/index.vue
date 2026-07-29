<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DeviceCategory } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Switch, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchDeviceCategories, updateDeviceCategory } from '#/api';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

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

async function handleToggleStatus(
  row: DeviceCategory,
  checked: boolean | string | number,
) {
  const next = checked === true || checked === 1 || checked === 'true' ? 1 : 0;
  await updateDeviceCategory(row.id, { status: next });
  message.success(next === 1 ? '已启用' : '已停用');
  handleRefresh();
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
        <Switch
          :checked="row.status === 1"
          checked-children="启用"
          un-checked-children="停用"
          @change="(checked) => handleToggleStatus(row, checked)"
        />
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="handleEdit(row)">编辑</Button>
      </template>
    </Grid>
  </Page>
</template>
