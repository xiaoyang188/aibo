import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';

import { withAllOption } from '../modules/filter-select';

export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: withAllOption(
          [
            { label: '启用', value: 1 },
            { label: '停用', value: 0 },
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
      componentProps: {
        allowClear: true,
        placeholder: '分类名称',
      },
      fieldName: 'keyword',
      label: '关键词',
    },
  ];
}

export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      componentProps: {
        placeholder: '如 复合机',
        maxlength: 64,
      },
      fieldName: 'name',
      label: '分类名称',
      rules: 'required',
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
        placeholder: '数字越小越靠前',
      },
      defaultValue: 0,
      fieldName: 'sort',
      label: '排序',
      rules: z.number().min(0),
    },
  ];
}

export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'seq', width: 56 },
    { field: 'name', title: '分类名称', minWidth: 160, align: 'left' },
    { field: 'sort', title: '排序', width: 90 },
    { field: 'deviceCount', title: '设备数', width: 100 },
    {
      field: 'status',
      title: '状态',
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
