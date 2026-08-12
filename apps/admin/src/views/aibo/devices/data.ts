import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';
import { fetchDeviceCategories, uploadDeviceCover } from '#/api';

import { withAllOption } from '../modules/filter-select';

const REGION_OPTIONS = ['深圳', '广州', '东莞', '佛山', '惠州', '全国'].map(
  (r) => ({ label: r, value: r }),
);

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
      component: 'Select',
      componentProps: {
        allowClear: true,
        class: 'w-full',
        mode: 'multiple',
        options: REGION_OPTIONS,
        placeholder: '选择可租区域',
      },
      defaultValue: ['深圳'],
      fieldName: 'regions',
      label: '可租区域',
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
            const res = await uploadDeviceCover(file as File);
            onSuccess?.(res);
          } catch (error) {
            onError?.(error as Error);
          }
        },
      },
      fieldName: 'coverFileList',
      label: '商品主图',
      renderComponentContent: () => ({
        default: () => '上传',
      }),
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: '适合中小型办公室日常文印…',
        rows: 4,
      },
      fieldName: 'detailHtml',
      formItemClass: 'col-span-2',
      label: '详情说明',
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: '每行一条，格式：参数名|参数值\n例如：品牌|兄弟\n打印速度|38页/分',
        rows: 5,
      },
      fieldName: 'specsText',
      formItemClass: 'col-span-2',
      label: '设备参数',
    },
  ];
}

/** 表格列 */
export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'seq', width: 50 },
    {
      field: 'coverUrl',
      title: '主图',
      width: 80,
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
