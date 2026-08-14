<script lang="ts" setup>
/**
 * 通用内容 CRUD 页工厂用法：各业务页传入 columns/schema/api。
 * 本文件实现行业分类（最轻量）。
 */
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  fetchSolutionCategories,
  deleteSolutionCategory,
  saveSolutionCategory,
  setSolutionCategorySort,
  setSolutionCategoryStatus,
} from '#/api';

import { DrawerBody } from '../modules/drawer';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridSortInput from '../modules/grid-sort-input.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';

defineOptions({ name: 'SolutionCategoriesPage' });

const editing = ref<any>();
const title = computed(() => (editing.value?.id ? '编辑分类' : '新增分类'));

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'name',
      label: '分类名称',
      rules: 'required',
    },
    {
      component: 'InputNumber',
      componentProps: { class: 'w-full', min: 0 },
      defaultValue: 0,
      fieldName: 'sort',
      label: '排序',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      await saveSolutionCategory(editing.value?.id || null, {
        name: String(values.name || '').trim(),
        sort: Number(values.sort) || 0,
        status: values.status === 0 ? 0 : 1,
      });
      message.success('已保存');
      await drawerApi.close();
      gridApi.query();
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      editing.value = undefined;
      formApi.resetForm();
      return;
    }
    const data = drawerApi.getData<any>();
    if (!data?.id) {
      await formApi.setValues({ sort: 0, status: 1 });
      return;
    }
    editing.value = data;
    await formApi.setValues(data);
  },
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'name', title: '分类名称', minWidth: 160, align: 'left' },
      {
        field: 'sort',
        title: '排序',
        width: 100,
        slots: { default: 'sort' },
      },
      { field: 'solutionCount', title: '方案数', width: 100 },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      { title: '操作', width: 140, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async () => {
          const list = await fetchSolutionCategories();
          return { items: list, total: list.length };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: { refresh: true, zoom: true },
  } as VxeTableGridOptions,
});

async function toggle(row: any, checked: boolean) {
  await toggleRowStatus(row, checked, setSolutionCategoryStatus, {
    on: '已启用',
    off: '已停用',
  });
}

async function handleSortChange(row: any, sort: number) {
  const prev = Number(row.sort) || 0;
  if (prev === sort) return;
  row.sort = sort;
  try {
    await setSolutionCategorySort(row.id, sort);
    message.success('排序已更新');
    await gridApi.query();
  } catch {
    row.sort = prev;
  }
}
</script>

<template>
  <Page auto-content-height>
    <Drawer :title="title" resizable>
      <DrawerBody>
        <Form />
      </DrawerBody>
    </Drawer>
    <Grid table-title="行业分类">
      <template #toolbar-actions>
        <Button type="primary" @click="drawerApi.setData(null).open()">
          新增分类
        </Button>
      </template>
      <template #sort="{ row }">
        <GridSortInput
          :key="row.id"
          :value="Number(row.sort) || 0"
          @change="(v) => handleSortChange(row, v)"
        />
      </template>
      <template #status="{ row }">
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="启用"
          unchecked-text="停用"
          @change="(c) => toggle(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.name"
          :delete-fn="() => deleteSolutionCategory(row.id)"
          @edit="drawerApi.setData(row).open()"
          @deleted="gridApi.query()"
        />
      </template>
    </Grid>
  </Page>
</template>
