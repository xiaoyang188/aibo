<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Image, Switch, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  fetchSolution,
  fetchSolutionCategories,
  fetchSolutions,
  saveSolution,
  setSolutionStatus,
  uploadAdminFile,
} from '#/api';

import { DrawerBody, DrawerSection } from '../modules/drawer';

defineOptions({ name: 'SolutionsPage' });

const editing = ref<any>();
const catOptions = ref<{ label: string; value: string }[]>([]);
const title = computed(() => (editing.value?.id ? '编辑方案' : '新建方案'));

async function toggleStatus(row: any, checked: any) {
  const next = checked === true || checked === 1 ? 1 : 0;
  await setSolutionStatus(row.id, next);
  message.success(next === 1 ? '已发布' : '已转草稿');
  gridApi.query();
}

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'title',
      label: '方案标题',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: catOptions,
      },
      fieldName: 'categoryId',
      label: '行业分类',
      rules: 'selectRequired',
    },
    {
      component: 'Input',
      fieldName: 'summary',
      label: '摘要',
    },
    {
      component: 'Upload',
      componentProps: {
        accept: 'image/*',
        listType: 'picture-card',
        maxCount: 1,
        customRequest: async (options: any) => {
          try {
            const res = await uploadAdminFile(options.file as File, 'solution');
            (options.file as any).url = res.url;
            (options.file as any).thumbUrl = res.url;
            options.onSuccess?.(res);
          } catch (e) {
            options.onError?.(e);
          }
        },
      },
      fieldName: 'coverFileList',
      formItemClass: 'col-span-2',
      label: '封面图',
      renderComponentContent: () => ({ default: () => '上传' }),
    },
    {
      component: 'RichText',
      componentProps: { height: 320 },
      fieldName: 'content',
      formItemClass: 'col-span-2',
      label: '正文',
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
      const fileList = (values.coverFileList as any[]) || [];
      const file = fileList[0];
      const response = (file?.response || {}) as { key?: string; url?: string };
      await saveSolution(editing.value?.id || null, {
        ...values,
        status: values.status === 0 ? 0 : 1,
        coverUrl:
          response.url || file?.url || editing.value?.coverUrl || null,
        coverKey: response.key || editing.value?.coverKey || null,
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
    catOptions.value = (await fetchSolutionCategories())
      .filter((c: any) => c.status === 1)
      .map((c: any) => ({ label: c.name, value: c.id }));
    formApi.updateSchema([
      {
        fieldName: 'categoryId',
        componentProps: { options: catOptions.value, class: 'w-full' },
      },
    ]);
    const data = drawerApi.getData<any>();
    if (!data?.id) {
      await formApi.setValues({ status: 1, coverFileList: [] });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchSolution(data.id);
      editing.value = detail;
      const coverFileList = detail.coverUrl
        ? [
            {
              uid: '-1',
              name: 'cover',
              status: 'done',
              url: detail.coverUrl,
              response: { key: detail.coverKey, url: detail.coverUrl },
            },
          ]
        : [];
      await formApi.setValues({ ...detail, coverFileList });
    } finally {
      drawerApi.unlock();
    }
  },
});

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'ApiSelect',
        componentProps: {
          allowClear: true,
          api: async () => {
            const list = await fetchSolutionCategories();
            return list.map((c: any) => ({ label: c.name, value: c.id }));
          },
          class: 'w-full',
          placeholder: '全部行业',
        },
        fieldName: 'categoryId',
        label: '行业分类',
      },
      {
        component: 'Input',
        componentProps: { allowClear: true, placeholder: '方案标题' },
        fieldName: 'keyword',
        label: '关键词',
      },
      {
        component: 'Select',
        componentProps: {
          allowClear: true,
          options: [
            { label: '已发布', value: 1 },
            { label: '草稿', value: 0 },
          ],
          placeholder: '全部状态',
        },
        fieldName: 'status',
        label: '状态',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'title', title: '方案标题', minWidth: 180, align: 'left' },
      {
        field: 'coverUrl',
        title: '缩略图',
        width: 100,
        slots: { default: 'thumb' },
      },
      { field: 'categoryName', title: '行业', minWidth: 120 },
      {
        field: 'updatedAt',
        title: '更新时间',
        width: 170,
        formatter: 'formatDateTime',
      },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      { title: '操作', width: 100, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchSolutions({
            categoryId: formValues.categoryId,
            keyword: formValues.keyword,
            status: formValues.status,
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
        <DrawerSection title="方案内容">
          <Form />
        </DrawerSection>
      </DrawerBody>
    </Drawer>
    <Grid table-title="方案列表">
      <template #toolbar-actions>
        <Button type="primary" @click="drawerApi.setData(null).open()">
          新建方案
        </Button>
      </template>
      <template #thumb="{ row }">
        <Image
          v-if="row.coverUrl"
          :src="row.coverUrl"
          :width="56"
          :height="36"
          class="rounded object-cover"
          :preview="{ src: row.coverUrl }"
        />
        <span v-else class="text-muted-foreground">—</span>
      </template>
      <template #status="{ row }">
        <Switch
          :checked="row.status === 1"
          checked-children="已发布"
          un-checked-children="草稿"
          @change="(c) => toggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="drawerApi.setData(row).open()">编辑</Button>
      </template>
    </Grid>
  </Page>
</template>
