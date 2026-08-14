<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Tag, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteMessage,
  fetchMessage,
  fetchMessages,
  saveMessage,
  sendMessage,
} from '#/api';

import { DrawerBody, DrawerSection } from '../modules/drawer';
import { withAllOption } from '../modules/filter-select';
import GridRowActions from '../modules/grid-row-actions.vue';
import { RICH_TEXT_UPLOAD_HELP } from '../modules/upload-size-hint';

defineOptions({ name: 'MessagesPage' });

const editing = ref<any>();
const readOnly = computed(() => editing.value?.status === 'sent');
const title = computed(() => {
  if (!editing.value?.id) return '新建站内信';
  return readOnly.value ? '查看站内信' : '编辑站内信';
});

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 128 },
      fieldName: 'title',
      label: '标题',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        disabled: true,
        options: [{ label: '全部受众', value: 'all' }],
      },
      defaultValue: 'all',
      fieldName: 'audience',
      label: '受众',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: [
          { label: '平台公告', value: 'platform' },
          { label: '系统通知', value: 'system' },
        ],
      },
      defaultValue: 'platform',
      fieldName: 'category',
      label: '类型',
    },
    {
      component: 'RichText',
      componentProps: { height: 280 },
      fieldName: 'content',
      formItemClass: 'col-span-2',
      label: '内容',
      help: RICH_TEXT_UPLOAD_HELP,
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    if (readOnly.value) {
      await drawerApi.close();
      return;
    }
    await persistMessage('draft');
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      editing.value = undefined;
      formApi.resetForm();
      return;
    }
    const data = drawerApi.getData<any>();
    if (!data?.id) {
      await formApi.setValues({ status: 'draft', audience: 'all', category: 'platform' });
      formApi.setState({
        commonConfig: { componentProps: { class: 'w-full', disabled: false } },
      });
      formApi.updateSchema([
        {
          fieldName: 'audience',
          componentProps: {
            class: 'w-full',
            disabled: true,
            options: [{ label: '全部受众', value: 'all' }],
          },
        },
      ]);
      drawerApi.setState({ confirmText: '保存草稿', showCancelButton: true });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchMessage(data.id);
      editing.value = detail;
      await formApi.setValues(detail);
      const locked = detail.status === 'sent';
      formApi.setState({
        commonConfig: {
          componentProps: { class: 'w-full', disabled: locked },
        },
      });
      formApi.updateSchema([
        {
          fieldName: 'audience',
          componentProps: {
            class: 'w-full',
            disabled: true,
            options: [{ label: '全部受众', value: 'all' }],
          },
        },
      ]);
      drawerApi.setState({
        confirmText: locked ? '关闭' : '保存草稿',
        showCancelButton: !locked,
      });
    } finally {
      drawerApi.unlock();
    }
  },
});

async function persistMessage(status: 'draft' | 'sent') {
  const { valid } = await formApi.validate();
  if (!valid) return;
  drawerApi.lock();
  try {
    const values = await formApi.getValues();
    const saved = await saveMessage(editing.value?.id || null, {
      ...values,
      audience: 'all',
      status,
    });
    if (status === 'sent') {
      const id = saved?.id || editing.value?.id;
      if (id) await sendMessage(id);
      message.success('已发送，登录小程序的目标用户可在站内信中查看');
    } else {
      message.success('草稿已保存，需「保存并发送」或列表「发送」后才会下发');
    }
    await drawerApi.close();
    gridApi.query();
  } finally {
    drawerApi.unlock();
  }
}

async function handleSend(row: any) {
  await sendMessage(row.id);
  message.success('已发送，登录小程序的目标用户可在站内信中查看');
  gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          options: withAllOption(
            [
              { label: '草稿', value: 'draft' },
              { label: '已发送', value: 'sent' },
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
        componentProps: { allowClear: true, placeholder: '标题' },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'title', title: '标题', minWidth: 180, align: 'left' },
      { field: 'categoryLabel', title: '类型', width: 110 },
      { field: 'audienceLabel', title: '受众', width: 120 },
      {
        field: 'sentAt',
        title: '发送时间',
        width: 170,
        formatter: ({ cellValue }) =>
          cellValue ? String(cellValue).replace('T', ' ').slice(0, 19) : '—',
      },
      { field: 'status', title: '状态', width: 100, slots: { default: 'status' } },
      { title: '操作', width: 200, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchMessages({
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
    <Drawer :title="title" resizable>
      <DrawerBody>
        <DrawerSection title="站内信内容">
          <Form />
          <div v-if="!readOnly" class="mt-4 flex justify-end">
            <Button type="primary" @click="persistMessage('sent')">保存并发送</Button>
          </div>
        </DrawerSection>
      </DrawerBody>
    </Drawer>
    <Grid table-title="站内信管理">
      <template #toolbar-actions>
        <Button type="primary" @click="drawerApi.setData(null).open()">
          新建站内信
        </Button>
      </template>
      <template #status="{ row }">
        <Tag :color="row.status === 'sent' ? 'success' : 'default'">
          {{ row.statusLabel }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.title"
          :edit-label="row.status === 'sent' ? '查看' : '编辑'"
          :show-delete="row.status === 'draft'"
          :delete-fn="() => deleteMessage(row.id)"
          @edit="drawerApi.setData(row).open()"
          @deleted="gridApi.query()"
        >
          <Button
            v-if="row.status === 'draft'"
            type="link"
            size="small"
            class="action-btn action-edit"
            @click="handleSend(row)"
          >
            发送
          </Button>
        </GridRowActions>
      </template>
    </Grid>
  </Page>
</template>
