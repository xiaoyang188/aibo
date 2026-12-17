<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, h, markRaw, onMounted, reactive, ref, watch } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import {
  Button,
  Input,
  Modal,
  Radio,
  Space,
  Tag,
  message,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteAd,
  fetchAd,
  fetchAdSlots,
  fetchAds,
  saveAd,
  saveAdSlots,
  setAdSort,
  setAdStatus,
  uploadAdminFile,
  type AdChannel,
  type AdSlotItem,
} from '#/api';

import AdLinkField from '../modules/ad-link-field.vue';
import {
  DrawerBody,
  DrawerHint,
  DrawerList,
  DrawerListItem,
  DrawerPanel,
  DrawerSection,
} from '../modules/drawer';
import { withAllOption } from '../modules/filter-select';
import GridDeletePopconfirm from '../modules/grid-delete-popconfirm.vue';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridSortInput from '../modules/grid-sort-input.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import GridThumb from '../modules/grid-thumb.vue';
import {
  isLinkCompatibleWithChannel,
  type AdLinkChannel,
} from '../modules/link-targets';
import { toggleRowStatus } from '../modules/toggle-row-status';
import { adImageUploadHelp, uploadHelp, UPLOAD_SIZE } from '../modules/upload-size-hint';
import { VIDEO_POSTER_FALLBACK } from '#/utils/video-poster';

defineOptions({ name: 'AdsPage' });

/** 官网「企业视频介绍」广告位编码 */
const STRENGTH_VIDEO_SLOT = 'strength_banner';

/** 自定义广告位新增入口，暂不开放 */
const SHOW_SLOT_CREATE = false;

const CHANNEL_OPTIONS = [
  { label: '官网', value: 'web' },
  { label: '小程序', value: 'mp' },
];

const slotList = ref<AdSlotItem[]>([]);
const newSlot = reactive<{ label: string; value: string; channel: AdChannel }>({
  label: '',
  value: '',
  channel: 'web',
});

const editing = ref<any>();
const title = computed(() => (editing.value?.id ? '编辑广告' : '新建广告'));

function slotSelectOptions(channel?: AdChannel | '') {
  const list = channel
    ? slotList.value.filter((s) => s.channel === channel)
    : slotList.value;
  const web = list.filter((s) => s.channel === 'web');
  const mp = list.filter((s) => s.channel === 'mp');
  const groups: { label: string; options: { label: string; value: string }[] }[] =
    [];
  if (web.length) {
    groups.push({
      label: '官网',
      options: web.map((s) => ({ label: s.label, value: s.value })),
    });
  }
  if (mp.length) {
    groups.push({
      label: '小程序',
      options: mp.map((s) => ({ label: s.label, value: s.value })),
    });
  }
  return groups;
}

function resolveSlotChannel(slotValue?: string): AdLinkChannel | '' {
  if (!slotValue) return '';
  const found = slotList.value.find((s) => s.value === slotValue);
  if (found?.channel === 'mp' || found?.channel === 'web') return found.channel;
  return String(slotValue).startsWith('mp_') ? 'mp' : 'web';
}

/** 列表筛选用：扁平 + 「全部」 */
function slotFilterOptions(channel?: AdChannel | '') {
  const groups = slotSelectOptions(channel);
  return withAllOption(
    groups.flatMap((g) =>
      g.options.map((o) => ({
        label: `${g.label} · ${o.label}`,
        value: o.value,
      })),
    ),
    '全部广告位',
  );
}

function generateAdSlotValue(label: string, channel: AdChannel) {
  const raw = String(label || '').trim().toLowerCase();
  if (!raw) return '';
  let value = raw
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!value) return '';
  if (channel === 'mp' && !value.startsWith('mp_')) {
    value = `mp_${value}`;
  }
  return value;
}

watch(
  () => [newSlot.label, newSlot.channel] as const,
  ([label, channel]) => {
    newSlot.value = generateAdSlotValue(label, channel);
  },
  { immediate: true },
);

async function loadSlots() {
  const data = await fetchAdSlots();
  slotList.value = (data.slots || []).map((s) => ({
    ...s,
    channel: s.channel === 'mp' ? 'mp' : 'web',
  }));
  const options = slotSelectOptions();
  formApi.updateSchema([
    {
      fieldName: 'slot',
      componentProps: { class: 'w-full', options },
    },
  ]);
  gridApi.formApi?.updateSchema?.([
    {
      fieldName: 'slot',
      componentProps: {
        options: slotFilterOptions(),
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
      componentProps: { maxlength: 128 },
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
      component: markRaw(AdLinkField),
      dependencies: {
        componentProps(values) {
          return {
            channel: resolveSlotChannel(values.slot),
          };
        },
        triggerFields: ['slot'],
      },
      fieldName: 'linkUrl',
      formItemClass: 'col-span-2',
      label: '跳转链接',
      modelPropName: 'value',
      help: '站内按广告位所属端选择页面；站外可手动输入。官网位不可填小程序路径，小程序位不可填官网路径。',
    },
    {
      component: 'Upload',
      dependencies: {
        triggerFields: ['slot'],
        if(values) {
          return values.slot === STRENGTH_VIDEO_SLOT;
        },
        async trigger(values, api) {
          if (values.slot !== STRENGTH_VIDEO_SLOT) {
            await api.setFieldValue('videoFileList', []);
          }
        },
      },
      componentProps: {
        accept: 'video/*,.mp4,.mov,.webm,.m4v',
        listType: 'picture-card',
        maxCount: 1,
        beforeUpload: (file: File) => {
          const maxMb = 100;
          const sizeMb = file.size / (1024 * 1024);
          if (sizeMb > maxMb) {
            message.error(
              `视频不能超过 ${maxMb}MB（当前约 ${sizeMb.toFixed(1)}MB）`,
            );
            return false;
          }
          return true;
        },
        customRequest: async (options: any) => {
          const { file, onError, onSuccess } = options;
          try {
            const res = await uploadAdminFile(file as File, 'ad');
            (file as File & { url?: string; thumbUrl?: string }).url = res.url;
            (file as File & { thumbUrl?: string }).thumbUrl =
              VIDEO_POSTER_FALLBACK;
            onSuccess?.({ ...res, type: 'video' });
          } catch (error) {
            onError?.(error);
          }
        },
        onPreview: previewAdVideo,
      },
      fieldName: 'videoFileList',
      formItemClass: 'col-span-2',
      label: '视频',
      help: uploadHelp(
        '官网「企业视频介绍」上传一条视频，支持 MP4 / WebM / MOV，约 100MB 内',
        UPLOAD_SIZE.AD_WEB_VIDEO,
        '封面请在下方单独上传；前台在卡片内直接播放',
      ),
      renderComponentContent: () => ({ default: () => '上传' }),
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
            (options.file as any).url = res.url;
            (options.file as any).thumbUrl = res.url;
            options.onSuccess?.(res);
          } catch (e) {
            options.onError?.(e);
          }
        },
      },
      dependencies: {
        triggerFields: ['slot'],
        async trigger(values) {
          // 第二参是 vee-validate actions，没有 updateSchema；要用外层 formApi
          const isVideo = values.slot === STRENGTH_VIDEO_SLOT;
          formApi.updateSchema([
            {
              fieldName: 'coverFileList',
              label: isVideo ? '封面' : '广告图',
              help: adImageUploadHelp(values.slot),
            },
          ]);
        },
      },
      fieldName: 'coverFileList',
      formItemClass: 'col-span-2',
      label: '广告图',
      help: adImageUploadHelp(),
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

function previewAdVideo(file: any) {
  const src = file?.response?.url || file?.url;
  if (!src) return;
  Modal.info({
    title: '预览视频',
    icon: null,
    width: 720,
    centered: true,
    content: h('video', {
      src,
      controls: true,
      autoplay: true,
      playsinline: true,
      style: 'width:100%;max-height:70vh;background:#111;border-radius:8px',
    }),
    okText: '关闭',
  });
}

function pickVideo(fileList: any[], fallback?: any) {
  if (!Array.isArray(fileList) || !fileList.length) {
    return { videoUrl: null, videoKey: null };
  }
  const file = fileList[0];
  if (file.status && file.status !== 'done') {
    return {
      videoUrl: fallback?.videoUrl || null,
      videoKey: fallback?.videoKey || null,
    };
  }
  const response = file.response || {};
  return {
    videoUrl: response.url || file.url || fallback?.videoUrl || null,
    videoKey: response.key || fallback?.videoKey || null,
  };
}

function buildVideoFileList(detail: any) {
  if (!detail?.videoUrl) return [];
  const url = String(detail.videoUrl);
  const name = url.split('?')[0].split('/').pop() || 'video.mp4';
  return [
    {
      uid: '-video',
      name,
      status: 'done',
      url,
      thumbUrl: VIDEO_POSTER_FALLBACK,
      type: 'video/mp4',
      response: {
        key: detail.videoKey || null,
        url,
        type: 'video',
      },
    },
  ];
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      const channel = resolveSlotChannel(values.slot);
      const linkUrl = String(values.linkUrl || '').trim();
      if (
        channel &&
        linkUrl &&
        !isLinkCompatibleWithChannel(linkUrl, channel)
      ) {
        message.error(
          channel === 'mp'
            ? '小程序广告位不能使用官网路径（如 /about.html），请选小程序站内页或填写 https 外链'
            : '官网广告位不能使用小程序路径（/pages/...）',
        );
        return;
      }
      const cover = pickCover(values.coverFileList as any[], editing.value);
      const video =
        values.slot === STRENGTH_VIDEO_SLOT
          ? pickVideo(values.videoFileList as any[], editing.value)
          : { videoUrl: null, videoKey: null };
      await saveAd(editing.value?.id || null, {
        title: values.title,
        slot: values.slot,
        linkUrl: linkUrl || null,
        videoUrl: video.videoUrl,
        videoKey: video.videoKey,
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
      await formApi.setValues({
        status: 1,
        sort: 0,
        coverFileList: [],
        videoFileList: [],
      });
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
        videoFileList: buildVideoFileList(detail),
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
      newSlot.channel = 'web';
      return;
    }
    await loadSlots();
  },
});

const webSlots = computed(() =>
  slotList.value.filter((s) => s.channel === 'web'),
);
const mpSlots = computed(() =>
  slotList.value.filter((s) => s.channel === 'mp'),
);

async function handleAddSlot() {
  const label = newSlot.label.trim();
  const channel = newSlot.channel;
  const value = generateAdSlotValue(label, channel);
  if (!label || !value) {
    message.warning(
      '请填写广告位名称；并确保名称中包含英文/数字以便自动生成编码',
    );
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
        { label, value, channel, builtin: false },
      ],
    });
    slotList.value = data.slots || [];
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
    await saveAdSlots({
      slots: slotList.value.filter((s) => s.value !== item.value),
    });
    await loadSlots();
  } finally {
    slotDrawerApi.unlock();
  }
}

function onChannelChange(v: any) {
  const raw = Array.isArray(v) ? v[0] : v;
  newSlot.channel = String(raw) === 'mp' ? 'mp' : 'web';
}

async function toggleStatus(row: any, checked: boolean) {
  await toggleRowStatus(row, checked, setAdStatus, {
    on: '已投放',
    off: '已停用',
  });
}

async function handleSortChange(row: any, sort: number) {
  const prev = Number(row.sort) || 0;
  if (prev === sort) return;
  row.sort = sort;
  try {
    await setAdSort(row.id, sort);
    message.success('排序已更新');
    await gridApi.query();
  } catch {
    row.sort = prev;
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          options: withAllOption(
            [
              { label: '官网', value: 'web' },
              { label: '小程序', value: 'mp' },
            ],
            '全部端',
          ),
          onChange: (channel: AdChannel | '' | undefined) => {
            gridApi.formApi?.updateSchema?.([
              {
                fieldName: 'slot',
                componentProps: {
                  options: slotFilterOptions(channel || ''),
                },
              },
            ]);
            gridApi.formApi?.setFieldValue?.('slot', '');
          },
        },
        defaultValue: '',
        fieldName: 'channel',
        label: '所属端',
      },
      {
        component: 'Select',
        componentProps: {
          options: withAllOption([], '全部广告位'),
        },
        defaultValue: '',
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
      { field: 'slotLabel', title: '广告位', minWidth: 160 },
      {
        field: 'sort',
        title: '排序',
        width: 100,
        slots: { default: 'sort' },
      },
      {
        field: 'startAt',
        title: '投放时段',
        minWidth: 180,
        formatter: ({ row }) => {
          if (!row.startAt && !row.endAt) return '长期';
          const start = row.startAt ? String(row.startAt).slice(0, 10) : '—';
          const end = row.endAt ? String(row.endAt).slice(0, 10) : '—';
          return `${start} ~ ${end}`;
        },
      },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      {
        title: '操作',
        width: 140,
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
            channel: formValues.channel,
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
      <DrawerBody>
        <DrawerSection title="广告内容">
          <Form />
        </DrawerSection>
      </DrawerBody>
    </Drawer>

    <SlotDrawer title="管理广告位">
      <DrawerBody>
        <template v-if="SHOW_SLOT_CREATE">
          <DrawerHint>
            官网与小程序广告位相互独立。新建广告时请按端选择对应广告位；内置位不可删除。
          </DrawerHint>

          <DrawerPanel>
            <div class="flex flex-col gap-3">
              <div>
                <div class="mb-1.5 text-sm font-medium">所属端</div>
                <Radio.Group
                  :value="newSlot.channel"
                  button-style="solid"
                  option-type="button"
                  :options="CHANNEL_OPTIONS"
                  @update:value="onChannelChange"
                />
              </div>
              <div>
                <div class="mb-1.5 text-sm font-medium">广告位名称</div>
                <div class="flex items-center gap-2.5">
                  <Input
                    :value="newSlot.label"
                    class="min-w-0 flex-1"
                    placeholder="例如：活动页横幅（需含英文以便生成编码）"
                    @update:value="(v) => (newSlot.label = v)"
                  />
                  <Button
                    type="primary"
                    class="shrink-0"
                    @click="handleAddSlot"
                  >
                    新增
                  </Button>
                </div>
                <p class="text-muted-foreground mt-1.5 mb-0 text-xs leading-5">
                  编码自动生成：
                  <span class="font-mono">{{ newSlot.value || '—' }}</span>
                </p>
              </div>
            </div>
          </DrawerPanel>
        </template>

        <div class="flex flex-col gap-4">
          <DrawerSection tight>
            <template #title>
              <div class="flex items-center gap-2 leading-none">
                <Tag color="orange" class="!m-0">官网</Tag>
                <span class="text-muted-foreground text-xs font-normal"
                  >{{ webSlots.length }}个</span
                >
              </div>
            </template>
            <DrawerList>
              <DrawerListItem
                v-for="item in webSlots"
                :key="item.value"
                :title="item.label"
                :subtitle="item.value"
              >
                <template #action>
                  <span
                    v-if="item.builtin"
                    class="text-muted-foreground text-xs"
                  >
                    内置
                  </span>
                  <GridDeletePopconfirm
                    v-if="!item.builtin"
                    :name="item.label"
                    :delete-fn="() => handleRemoveSlot(item)"
                  />
                </template>
              </DrawerListItem>
              <div
                v-if="!webSlots.length"
                class="text-muted-foreground px-3.5 py-3 text-sm"
              >
                暂无
              </div>
            </DrawerList>
          </DrawerSection>

          <DrawerSection tight>
            <template #title>
              <div class="flex items-center gap-2 leading-none">
                <Tag color="blue" class="!m-0">小程序</Tag>
                <span class="text-muted-foreground text-xs font-normal"
                  >{{ mpSlots.length }}个</span
                >
              </div>
            </template>
            <DrawerList>
              <DrawerListItem
                v-for="item in mpSlots"
                :key="item.value"
                :title="item.label"
                :subtitle="item.value"
              >
                <template #action>
                  <span
                    v-if="item.builtin"
                    class="text-muted-foreground text-xs"
                  >
                    内置
                  </span>
                  <GridDeletePopconfirm
                    v-if="!item.builtin"
                    :name="item.label"
                    :delete-fn="() => handleRemoveSlot(item)"
                  />
                </template>
              </DrawerListItem>
              <div
                v-if="!mpSlots.length"
                class="text-muted-foreground px-3.5 py-3 text-sm"
              >
                暂无
              </div>
            </DrawerList>
          </DrawerSection>
        </div>
      </DrawerBody>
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
        <GridThumb :src="row.imageUrl" />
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
          checked-text="投放中"
          unchecked-text="停用"
          @change="(c) => toggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.title"
          :delete-fn="() => deleteAd(row.id)"
          @edit="drawerApi.setData(row).open()"
          @deleted="gridApi.query()"
        />
      </template>
    </Grid>
  </Page>
</template>

