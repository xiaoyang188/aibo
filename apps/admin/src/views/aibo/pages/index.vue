<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteCmsPage,
  fetchCmsPage,
  fetchCmsPages,
  saveCmsPage,
  setCmsPageStatus,
} from '#/api';

import { DrawerBody, DrawerSection } from '../modules/drawer';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';
import { RICH_TEXT_UPLOAD_HELP } from '../modules/upload-size-hint';

defineOptions({ name: 'CmsPagesPage' });

const editing = ref<any>();
const title = computed(() => (editing.value?.id ? '编辑单页' : '新建单页'));

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 128 },
      fieldName: 'title',
      label: '页面标题',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: { placeholder: '/agreement', maxlength: 128 },
      fieldName: 'path',
      label: '路径',
      rules: 'required',
    },
    {
      component: 'RichText',
      componentProps: { height: 360 },
      fieldName: 'content',
      formItemClass: 'col-span-2',
      label: '正文',
      help: RICH_TEXT_UPLOAD_HELP,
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
      await saveCmsPage(editing.value?.id || null, {
        ...values,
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
      await formApi.setValues({ status: 1, path: '/' });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchCmsPage(data.id);
      editing.value = detail;
      await formApi.setValues(detail);
    } finally {
      drawerApi.unlock();
    }
  },
});

async function toggleStatus(row: any, checked: boolean) {
  await toggleRowStatus(row, checked, setCmsPageStatus, {
    on: '已发布',
    off: '已转草稿',
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Input',
        componentProps: { allowClear: true, placeholder: '标题 / 路径' },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'title', title: '页面标题', minWidth: 160, align: 'left' },
      { field: 'path', title: '路径', minWidth: 140 },
      {
        field: 'updatedAt',
        title: '更新时间',
        width: 170,
        formatter: 'formatDateTime',
      },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      { title: '操作', width: 140, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchCmsPages({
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
  } as VxeTableGridOptions,
});
</script>

<template>
  <Page auto-content-height>
    <Drawer :title="title" resizable>
      <DrawerBody>
        <DrawerSection title="单页内容">
          <Form />
        </DrawerSection>
      </DrawerBody>
    </Drawer>
    <Grid table-title="单页管理">
      <template #toolbar-actions>
        <Button type="primary" @click="drawerApi.setData(null).open()">
          新建单页
        </Button>
      </template>
      <template #status="{ row }">
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="已发布"
          unchecked-text="草稿"
          @change="(c) => toggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.title"
          :delete-fn="() => deleteCmsPage(row.id)"
          @edit="drawerApi.setData(row).open()"
          @deleted="gridApi.query()"
        />
      </template>
    </Grid>
  </Page>
</template>
