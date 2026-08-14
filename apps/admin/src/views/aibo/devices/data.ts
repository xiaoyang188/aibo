import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { h } from 'vue';

import { Modal } from 'ant-design-vue';

import { z } from '#/adapter/form';
import { fetchDeviceCategories, uploadAdminFile } from '#/api';
import { captureVideoPoster, VIDEO_POSTER_FALLBACK } from '#/utils/video-poster';

import { withAllOption } from '../modules/filter-select';
import {
  fetchEnabledRegionOptions,
  REGION_SELECT_HELP,
} from '../modules/region-city-options';
import {
  RICH_TEXT_UPLOAD_HELP,
  UPLOAD_SIZE,
  uploadHelp,
} from '../modules/upload-size-hint';

async function uploadDeviceImage(file: File) {
  return uploadAdminFile(file, 'device');
}

async function uploadDeviceVideo(file: File) {
  const res = await uploadAdminFile(file, 'device');
  let posterKey: string | null = null;
  let posterUrl: string | null = null;
  try {
    const poster = await captureVideoPoster(file);
    if (poster) {
      const uploaded = await uploadAdminFile(poster, 'device');
      posterKey = uploaded?.key || null;
      posterUrl = uploaded?.url || null;
    }
  } catch {
    /* 截帧失败不阻断视频 */
  }
  return {
    ...res,
    type: 'video' as const,
    posterKey,
    posterUrl,
  };
}

function isDeviceVideoFile(file: { name?: string; type?: string; response?: any }) {
  const res = file?.response || {};
  if (res.type === 'video') return true;
  const name = file?.name || '';
  const type = file?.type || '';
  return (
    String(type).startsWith('video/') ||
    /\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(name)
  );
}

function previewDeviceMedia(file: any) {
  const res = file?.response || {};
  if (isDeviceVideoFile(file)) {
    const src = res.url || file?.url;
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
        poster: res.posterUrl || file?.thumbUrl || undefined,
        style: 'width:100%;max-height:70vh;background:#111;border-radius:8px',
      }),
      okText: '关闭',
    });
    return;
  }
  const src = res.url || file?.url;
  if (!src) return;
  Modal.info({
    title: '预览图片',
    icon: null,
    width: 720,
    centered: true,
    content: h('img', {
      src,
      alt: file?.name || '预览',
      style: 'width:100%;max-height:70vh;object-fit:contain',
    }),
    okText: '关闭',
  });
}

/** 列表搜索 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'ApiSelect',
      componentProps: {
        api: () => fetchDeviceCategories(false),
        afterFetch: (list: { id: string; name: string }[]) => [
          { id: '', name: '全部分类' },
          ...(list || []),
        ],
        class: 'w-full',
        labelField: 'name',
        placeholder: '全部分类',
        valueField: 'id',
      },
      defaultValue: '',
      fieldName: 'categoryId',
      label: '设备分类',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: withAllOption(
          [
            { label: '已上架', value: 1 },
            { label: '已下架', value: 0 },
          ],
          '全部状态',
        ),
      },
      defaultValue: '',
      fieldName: 'status',
      label: '上架状态',
    },
    {
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '型号关键词',
      },
      fieldName: 'keyword',
      label: '型号搜索',
    },
  ];
}

/** 新增 / 编辑 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      componentProps: {
        placeholder: '如 HP LaserJet Pro M404dn',
        maxlength: 128,
      },
      fieldName: 'name',
      label: '型号名称',
      rules: 'required',
    },
    {
      component: 'ApiSelect',
      componentProps: {
        api: () => fetchDeviceCategories(true),
        class: 'w-full',
        labelField: 'name',
        placeholder: '请选择分类',
        valueField: 'id',
      },
      fieldName: 'categoryId',
      label: '设备分类',
      rules: 'selectRequired',
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
        placeholder: '月租金额',
        precision: 2,
      },
      fieldName: 'monthlyRent',
      label: '月租（元）',
      rules: z.number().min(0, { message: '月租不能为负数' }),
    },
    {
      component: 'ApiSelect',
      componentProps: {
        api: fetchEnabledRegionOptions,
        allowClear: true,
        class: 'w-full',
        labelField: 'label',
        valueField: 'value',
        placeholder: '选择可租区域',
      },
      fieldName: 'region',
      label: '可租区域',
      help: REGION_SELECT_HELP,
      rules: 'selectRequired',
    },
    {
      component: 'Upload',
      componentProps: {
        accept: 'image/*',
        listType: 'picture-card',
        maxCount: 1,
        customRequest: async (options: any) => {
          const { file, onError, onSuccess } = options;
          try {
            const res = await uploadDeviceImage(file as File);
            (file as File & { url?: string; thumbUrl?: string }).url = res.url;
            (file as File & { thumbUrl?: string }).thumbUrl = res.url;
            onSuccess?.(res);
          } catch (error) {
            onError?.(error as Error);
          }
        },
      },
      fieldName: 'coverFileList',
      formItemClass: 'col-span-2',
      label: '设备主图',
      help: uploadHelp(
        '商品列表展示，单图上传将替换原图',
        UPLOAD_SIZE.DEVICE_COVER,
        '小程序列表缩略图、官网产品网格',
      ),
      renderComponentContent: () => ({
        default: () => '上传',
      }),
    },
    {
      component: 'Upload',
      componentProps: {
        accept: 'image/*',
        listType: 'picture-card',
        maxCount: 9,
        multiple: true,
        customRequest: async (options: any) => {
          const { file, onError, onSuccess } = options;
          try {
            const res = await uploadDeviceImage(file as File);
            (file as File & { url?: string; thumbUrl?: string }).url = res.url;
            (file as File & { thumbUrl?: string }).thumbUrl = res.url;
            onSuccess?.({ ...res, type: 'image' });
          } catch (error) {
            onError?.(error as Error);
          }
        },
      },
      fieldName: 'albumFileList',
      formItemClass: 'col-span-2',
      label: '设备图册',
      help: uploadHelp(
        '详情轮播图片，至少 1 张，最多 9 张',
        UPLOAD_SIZE.DEVICE_ALBUM,
        '小程序详情 1:1 轮播',
      ),
      renderComponentContent: () => ({
        default: () => '上传',
      }),
    },
    {
      component: 'Upload',
      componentProps: {
        accept: 'video/*,.mp4,.mov,.webm,.m4v',
        listType: 'picture-card',
        maxCount: 1,
        customRequest: async (options: any) => {
          const { file, onError, onSuccess } = options;
          try {
            const res = await uploadDeviceVideo(file as File);
            const thumb = res.posterUrl || VIDEO_POSTER_FALLBACK;
            (file as File & { url?: string; thumbUrl?: string }).url = res.url;
            (file as File & { thumbUrl?: string }).thumbUrl = thumb;
            onSuccess?.(res);
          } catch (error) {
            onError?.(error as Error);
          }
        },
        onPreview: previewDeviceMedia,
      },
      fieldName: 'videoFileList',
      formItemClass: 'col-span-2',
      label: '设备视频',
      help: uploadHelp(
        '非必填，单视频；有则小程序详情轮播首帧展示',
        UPLOAD_SIZE.DEVICE_VIDEO,
        '宽高比约 16:9',
      ),
      renderComponentContent: () => ({
        default: () => '上传',
      }),
    },
    {
      component: 'RichText',
      componentProps: { height: 320, placeholder: '设备详情，支持图文排版…' },
      fieldName: 'detailHtml',
      formItemClass: 'col-span-2',
      label: '设备详情',
      help: RICH_TEXT_UPLOAD_HELP,
    },
    // 设备参数已下线，保留字段兼容历史数据，不再在表单中维护
    // {
    //   component: 'Textarea',
    //   componentProps: {
    //     placeholder: '每行一条，格式：参数名|参数值\n例如：品牌|兄弟\n打印速度|38页/分',
    //     rows: 5,
    //   },
    //   fieldName: 'specsText',
    //   formItemClass: 'col-span-2',
    //   label: '设备参数',
    // },
  ];
}

/** 表格列 */
export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'seq', width: 56, title: '序号' },
    {
      field: 'coverUrl',
      title: '主图',
      width: 76,
      slots: { default: 'cover' },
    },
    {
      field: 'name',
      title: '型号',
      minWidth: 180,
      align: 'left',
    },
    {
      field: 'monthlyRent',
      title: '月租（元）',
      width: 120,
      formatter: ({ cellValue }) =>
        cellValue == null ? '-' : `¥ ${Number(cellValue).toFixed(2)}`,
    },
    {
      field: 'categoryName',
      title: '设备分类',
      minWidth: 120,
    },
    {
      field: 'regions',
      title: '可租区域',
      minWidth: 200,
      align: 'left',
      formatter: ({ cellValue }) =>
        Array.isArray(cellValue) ? cellValue.join('、') : '-',
    },
    {
      field: 'status',
      title: '上架状态',
      width: 120,
      slots: { default: 'status' },
    },
    {
      field: 'updatedAt',
      title: '更新时间',
      width: 170,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 140,
      fixed: 'right',
      showOverflow: false,
      slots: { default: 'actions' },
    },
  ];
}
