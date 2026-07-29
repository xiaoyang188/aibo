<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Tag, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchFeedback, handleFeedback } from '#/api';

defineOptions({ name: 'FeedbackPage' });

const current = ref<any>();

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        optionType: 'button',
        options: [
          { label: '待处理', value: 'pending' },
          { label: '已处理', value: 'done' },
        ],
      },
      fieldName: 'status',
      label: '处理状态',
    },
    {
      component: 'Textarea',
      componentProps: { rows: 4, placeholder: '处理备注' },
      fieldName: 'replyNote',
      formItemClass: 'col-span-2',
      label: '处理备注',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    if (!current.value?.id) return;
    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      await handleFeedback(current.value.id, {
        status: String(values.status || 'done'),
        replyNote: (values.replyNote as string) || '',
      });
      message.success('已更新');
      await drawerApi.close();
      gridApi.query();
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      current.value = undefined;
      formApi.resetForm();
      return;
    }
    const data = drawerApi.getData<any>();
    current.value = data;
    await formApi.setValues({
      status: data.status || 'pending',
      replyNote: data.replyNote || '',
    });
  },
});

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          allowClear: true,
          options: [
            { label: '待处理', value: 'pending' },
            { label: '已处理', value: 'done' },
          ],
          placeholder: '全部状态',
        },
        fieldName: 'status',
        label: '状态',
      },
      {
        component: 'Input',
        componentProps: { allowClear: true, placeholder: '内容 / 联系方式' },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      {
        field: 'createdAt',
        title: '反馈时间',
        width: 170,
        formatter: 'formatDateTime',
      },
      { field: 'sourceLabel', title: '来源', width: 100 },
      {
        field: 'content',
        title: '内容摘要',
        minWidth: 220,
        align: 'left',
        showOverflow: true,
      },
      { field: 'status', title: '状态', width: 100, slots: { default: 'status' } },
      { title: '操作', width: 100, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchFeedback({
            status: formValues.status,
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
    <Drawer :title="current?.status === 'done' ? '查看反馈' : '处理反馈'" resizable>
      <div v-if="current" class="mb-4 space-y-2 text-sm">
        <div><span class="text-muted-foreground">来源：</span>{{ current.sourceLabel }}</div>
        <div><span class="text-muted-foreground">联系：</span>{{ current.contact || '—' }}</div>
        <div class="leading-relaxed">{{ current.content }}</div>
      </div>
      <Form />
    </Drawer>
    <Grid table-title="意见反馈">
      <template #status="{ row }">
        <Tag :color="row.status === 'done' ? 'success' : 'warning'">
          {{ row.statusLabel }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="drawerApi.setData(row).open()">
          {{ row.status === 'done' ? '查看' : '处理' }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
