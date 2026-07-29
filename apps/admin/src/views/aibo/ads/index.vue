<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, onMounted, reactive, ref, watch } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import {
  Button,
  Form as AntForm,
  FormItem,
  Image,
  Input,
  Space,
  Switch,
  message,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  fetchAd,
  fetchAdSlots,
  fetchAds,
  saveAd,
  saveAdSlots,
  setAdStatus,
  uploadAdminFile,
  type AdSlotItem,
} from '#/api';

defineOptions({ name: 'AdsPage' });

const slotOptions = ref<{ label: string; value: string }[]>([]);
const slotList = ref<AdSlotItem[]>([]);
const newSlot = reactive({ label: '', value: '' });

const editing = ref<any>();
const title = computed(() => (editing.value?.id ? '编辑广告' : '新建广告'));

function generateAdSlotValue(label: string) {
  const raw = String(label || '').trim().toLowerCase();
  if (!raw) return '';
  return raw
    .replace(/\s+/g, '_')
    // 只允许小写字母/数字/下划线；其它字符替换为下划线
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

watch(
  () => newSlot.label,
  (val) => {
    newSlot.value = generateAdSlotValue(val);
  },
  { immediate: true },
);

async function loadSlots() {
  const data = await fetchAdSlots();
  slotList.value = data.slots || [];
  slotOptions.value = slotList.value.map((s) => ({
    label: s.label,
    value: s.value,
  }));
  formApi.updateSchema([
    {
      fieldName: 'slot',
      componentProps: { class: 'w-full', options: slotOptions.value },
    },
  ]);
  gridApi.formApi?.updateSchema?.([
    {
      fieldName: 'slot',
      componentProps: {
        allowClear: true,
        options: slotOptions.value,
        placeholder: '全部广告位',
      },
    },
  ]);
}

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'title',
      label: '标题',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: { class: 'w-full', options: [] },
      fieldName: 'slot',
      label: '广告位',
      rules: 'selectRequired',
    },
    {
      component: 'Input',
      fieldName: 'linkUrl',
      label: '跳转链接',
    },
    {
      component: 'Input',
      fieldName: 'videoUrl',
      formItemClass: 'col-span-2',
      label: '视频地址',
      help: '媒体/实力广告位可填 HTTPS 视频直链，官网点击播放钮弹层播放',
    },
    {
      component: 'DatePicker',
      componentProps: {
        class: 'w-full',
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'startAt',
      label: '开始日期',
    },
    {
      component: 'DatePicker',
      componentProps: {
        class: 'w-full',
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'endAt',
      label: '结束日期',
    },
    {
      component: 'InputNumber',
      componentProps: { class: 'w-full', min: 0 },
      defaultValue: 0,
      fieldName: 'sort',
      label: '排序',
    },
    {
      component: 'Upload',
      componentProps: {
        accept: 'image/*',
        listType: 'picture-card',
        maxCount: 1,
        customRequest: async (options: any) => {
          try {
            const res = await uploadAdminFile(options.file as File, 'ad');
            // Upload(picture-card) 需要 file.url/thumbUrl，避免走到原始文件大图渲染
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
      label: '广告图',
      renderComponentContent: () => ({ default: () => '上传' }),
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

function pickCover(fileList: any[], fallback?: any) {
  const file = fileList?.[0];
  const response = file?.response || {};
  return {
    imageKey: response.key || fallback?.imageKey || null,
    imageUrl: response.url || file?.url || fallback?.imageUrl || null,
  };
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      const cover = pickCover(values.coverFileList as any[], editing.value);
      await saveAd(editing.value?.id || null, {
        title: values.title,
        slot: values.slot,
        linkUrl: values.linkUrl,
        videoUrl: values.videoUrl || null,
        startAt: values.startAt || null,
        endAt: values.endAt || null,
        sort: Number(values.sort) || 0,
        status: values.status === 0 ? 0 : 1,
        ...cover,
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
    await loadSlots();
    const data = drawerApi.getData<any>();
    if (!data?.id) {
      await formApi.setValues({ status: 1, sort: 0, coverFileList: [] });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchAd(data.id);
      editing.value = detail;
      await formApi.setValues({
        ...detail,
        startAt: detail.startAt
          ? String(detail.startAt).slice(0, 10)
          : undefined,
        endAt: detail.endAt ? String(detail.endAt).slice(0, 10) : undefined,
        coverFileList: detail.imageUrl
          ? [
              {
                uid: '-1',
                name: 'ad',
                status: 'done',
                url: detail.imageUrl,
                response: { key: detail.imageKey, url: detail.imageUrl },
              },
            ]
          : [],
      });
    } finally {
      drawerApi.unlock();
    }
  },
});

const [SlotDrawer, slotDrawerApi] = useVbenDrawer({
  showConfirmButton: false,
  cancelText: '关闭',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      newSlot.label = '';
      newSlot.value = '';
      return;
    }
    await loadSlots();
  },
});

async function handleAddSlot() {
  const label = newSlot.label.trim();
  const value = generateAdSlotValue(label);
  if (!label || !value) {
    message.warning('请填写广告位名称；并确保名称中包含英文/数字以便自动生成编码');
    return;
  }
  if (slotList.value.some((s) => s.value === value)) {
    message.warning('广告位编码已存在');
    return;
  }
  slotDrawerApi.lock();
  try {
    const data = await saveAdSlots({
      slots: [
        ...slotList.value,
        { label, value, builtin: false },
      ],
    });
    slotList.value = data.slots || [];
    slotOptions.value = slotList.value.map((s) => ({
      label: s.label,
      value: s.value,
    }));
    newSlot.label = '';
    newSlot.value = '';
    message.success('广告位已新增');
    await loadSlots();
  } finally {
    slotDrawerApi.unlock();
  }
}

async function handleRemoveSlot(item: AdSlotItem) {
  if (item.builtin) {
    message.warning('系统内置广告位不可删除');
    return;
  }
  slotDrawerApi.lock();
  try {
    const data = await saveAdSlots({
      slots: slotList.value.filter((s) => s.value !== item.value),
    });
    slotList.value = data.slots || [];
    message.success('已删除');
    await loadSlots();
  } finally {
    slotDrawerApi.unlock();
  }
}

async function toggleStatus(row: any, checked: any) {
  const next = checked === true || checked === 1 ? 1 : 0;
  await setAdStatus(row.id, next);
  message.success(next === 1 ? '已投放' : '已停用');
  gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          allowClear: true,
          options: [],
          placeholder: '全部广告位',
        },
        fieldName: 'slot',
        label: '广告位',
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
      { field: 'title', title: '标题', minWidth: 160, align: 'left' },
      {
        field: 'imageUrl',
        title: '缩略图',
        width: 100,
        slots: { default: 'thumb' },
      },
      { field: 'slotLabel', title: '广告位', minWidth: 120 },
      {
        field: 'startAt',
        title: '投放时段',
        minWidth: 180,
        formatter: ({ row }) => {
          if (!row.startAt && !row.endAt) return '长期';
          return `${row.startAt || '—'} ~ ${row.endAt || '—'}`;
        },
      },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      {
        title: '操作',
        width: 100,
        fixed: 'right',
        showOverflow: false,
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchAds({
            slot: formValues.slot,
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

onMounted(() => {
  loadSlots().catch(() => undefined);
});
</script>

<template>
  <Page auto-content-height>
    <Drawer :title="title" resizable>
      <Form />
    </Drawer>

    <SlotDrawer title="管理广告位">
      <div class="space-y-3">
        <p class="text-muted-foreground text-sm">
          新增后可在「新建/编辑广告」中选择。内置广告位不可删除。更换广告图请在编辑抽屉中操作，列表仅作回显预览。
        </p>
        <AntForm layout="vertical">
          <FormItem label="广告位名称" required>
            <Input
              :value="newSlot.label"
              @update:value="(v) => (newSlot.label = v)"
              placeholder="例如：partner_banner"
            />
            <div class="mt-1 text-xs text-muted-foreground">
              广告位编码（隐藏）自动生成：
              <span class="font-mono">{{
                newSlot.value || '—'
              }}</span>
            </div>
          </FormItem>
          <Button type="primary" @click="handleAddSlot" class="mt-1">
            新增广告位
          </Button>
        </AntForm>
        <div class="divide-border divide-y rounded border">
          <div
            v-for="item in slotList"
            :key="item.value"
            class="flex items-center justify-between gap-2 px-3 py-1.5 text-sm"
          >
            <div class="min-w-0">
              <div class="truncate font-medium">{{ item.label }}</div>
              <div class="text-muted-foreground truncate">{{ item.value }}</div>
            </div>
            <Space>
              <span
                v-if="item.builtin"
                class="text-muted-foreground text-xs"
              >
                内置
              </span>
              <Button
                v-else
                type="link"
                danger
                @click="handleRemoveSlot(item)"
              >
                删除
              </Button>
            </Space>
          </div>
        </div>
      </div>
    </SlotDrawer>

    <Grid table-title="广告管理">
      <template #toolbar-actions>
        <Space>
          <Button @click="slotDrawerApi.open()">管理广告位</Button>
          <Button type="primary" @click="drawerApi.setData(null).open()">
            新建广告
          </Button>
        </Space>
      </template>
      <template #thumb="{ row }">
        <a
          v-if="row.imageUrl"
          :href="row.imageUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-block"
        >
          <Image
            :src="row.imageUrl"
            :width="56"
            :height="36"
            class="cursor-pointer rounded object-cover"
          />
        </a>
        <span v-else class="text-muted-foreground">—</span>
      </template>
      <template #status="{ row }">
        <Switch
          :checked="row.status === 1"
          checked-children="投放中"
          un-checked-children="停用"
          @change="(c) => toggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <Button type="link" @click="drawerApi.setData(row).open()">编辑</Button>
      </template>
    </Grid>
  </Page>
</template>
