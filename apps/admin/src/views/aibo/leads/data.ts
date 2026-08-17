import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';
import { fetchSales } from '#/api';

import { withAllOption } from '../modules/filter-select';

export const LEAD_SOURCE_OPTIONS = [
  { label: '小程序 · 清单提交', value: 'mp_list' },
  { label: '小程序 · 单设备咨询', value: 'mp_device' },
  { label: '小程序 · 租机表单', value: 'mp_rent' },
  { label: '官网 · 合作咨询', value: 'web_coop' },
  { label: '后台 · 手工录入', value: 'admin' },
];

export const LEAD_STATUS_OPTIONS = [
  { label: '待跟进', value: 'pending' },
  { label: '跟进中', value: 'following' },
  { label: '已签合同', value: 'contracted' },
  { label: '无效线索', value: 'invalid' },
];

/** 跟进表单不可手动选「已签合同」，须走上传合同转化 */
export const LEAD_FOLLOW_STATUS_OPTIONS = [
  { label: '待跟进', value: 'pending' },
  { label: '跟进中', value: 'following' },
  { label: '无效线索', value: 'invalid' },
];

export const LEAD_STATUS_COLOR: Record<string, string> = {
  pending: 'warning',
  following: 'processing',
  contracted: 'success',
  invalid: 'default',
};

export const LEAD_EXPORT_FIELDS = [
  { label: '线索编号', value: 'code' },
  { label: '来源', value: 'source' },
  { label: '称呼', value: 'contactName', sensitive: true },
  { label: '手机', value: 'phone', sensitive: true },
  { label: '城市', value: 'city' },
  { label: '月打印量', value: 'monthlyVolume' },
  { label: '行业及需求', value: 'industryNeed' },
  { label: '跟进状态', value: 'followStatus' },
  { label: '商务', value: 'salesName' },
  { label: '跟进备注', value: 'followNote' },
  { label: '合同编号', value: 'contractNo' },
  { label: '确认月租', value: 'monthlyRent' },
  { label: '租期月数', value: 'leaseMonths' },
  { label: '留资时间', value: 'createdAt' },
] as const;

export const LEAD_EXPORT_FIELD_VALUES = LEAD_EXPORT_FIELDS.map((f) => f.value);

export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: withAllOption(LEAD_SOURCE_OPTIONS, '全部来源'),
      },
      defaultValue: '',
      fieldName: 'source',
      label: '来源',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: withAllOption(LEAD_STATUS_OPTIONS, '全部状态'),
      },
      defaultValue: '',
      fieldName: 'followStatus',
      label: '跟进状态',
    },
    {
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '称呼 / 电话 / 城市 / 编号',
      },
      fieldName: 'keyword',
      label: '关键词',
    },
  ];
}

/** 步骤一：仅关联商务（状态由系统自动变为跟进中） */
export function useAssignSalesFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: false,
        api: async () => {
          try {
            const list = await fetchSales({ status: 1 });
            return list.map((s) => ({
              label: `${s.name} · ${s.phone}${s.regions?.length ? ` · ${s.regions.join('/')}` : ''}`,
              value: s.name,
            }));
          } catch {
            return [];
          }
        },
        class: 'w-full',
        placeholder: '选择商务人员',
      },
      fieldName: 'salesName',
      label: '关联商务',
      rules: z.string().min(1, { message: '请选择商务人员' }),
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: '可选：首次沟通纪要、下次联系时间等',
        rows: 3,
        maxlength: 2000,
      },
      fieldName: 'followNote',
      label: '跟进备注',
    },
  ];
}

/** 步骤二：跟进中可改备注 / 标记无效；商务已关联 */
export function useFollowingFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: false,
        api: async () => {
          try {
            const list = await fetchSales({ status: 1 });
            return list.map((s) => ({
              label: `${s.name} · ${s.phone}${s.regions?.length ? ` · ${s.regions.join('/')}` : ''}`,
              value: s.name,
            }));
          } catch {
            return [];
          }
        },
        class: 'w-full',
        placeholder: '选择商务人员',
      },
      fieldName: 'salesName',
      label: '关联商务',
      rules: z.string().min(1, { message: '请选择商务人员' }),
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: [
          { label: '跟进中', value: 'following' },
          { label: '无效线索', value: 'invalid' },
        ],
      },
      fieldName: 'followStatus',
      label: '跟进状态',
      rules: z.string().min(1, { message: '请选择跟进状态' }),
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: '跟进纪要、下次联系时间等',
        rows: 4,
        maxlength: 2000,
      },
      fieldName: 'followNote',
      formItemClass: 'col-span-2',
      label: '跟进备注',
    },
  ];
}

/** @deprecated 使用分步 schema：useAssignSalesFormSchema / useFollowingFormSchema */
export function useFollowFormSchema(readOnly = false): VbenFormSchema[] {
  return [
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: true,
        api: async () => {
          try {
            const list = await fetchSales({ status: 1 });
            return list.map((s) => ({
              label: `${s.name} · ${s.phone}${s.regions?.length ? ` · ${s.regions.join('/')}` : ''}`,
              value: s.name,
            }));
          } catch {
            return [];
          }
        },
        class: 'w-full',
        disabled: readOnly,
        placeholder: '选择商务人员',
      },
      fieldName: 'salesName',
      label: '关联商务',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        disabled: readOnly,
        options: LEAD_FOLLOW_STATUS_OPTIONS,
      },
      fieldName: 'followStatus',
      label: '跟进状态',
      rules: z.string().min(1, { message: '请选择跟进状态' }),
    },
    {
      component: 'Textarea',
      componentProps: {
        disabled: readOnly,
        placeholder: '跟进纪要、下次联系时间等',
        rows: 4,
        maxlength: 2000,
      },
      fieldName: 'followNote',
      formItemClass: 'col-span-2',
      label: '跟进备注',
    },
  ];
}

export function useContractFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      componentProps: {
        placeholder: '留空则自动生成',
      },
      fieldName: 'contractNo',
      label: '合同编号',
    },
    {
      component: 'DatePicker',
      componentProps: {
        class: 'w-full',
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'signedAt',
      label: '签约日期',
      rules: 'required',
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
        precision: 2,
      },
      fieldName: 'monthlyRent',
      label: '确认月租（元/月）',
      rules: z.number().min(0),
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: [
          { label: '12 个月', value: 12 },
          { label: '24 个月', value: 24 },
          { label: '36 个月', value: 36 },
        ],
      },
      defaultValue: 24,
      fieldName: 'leaseMonths',
      label: '租期',
      rules: z.number().min(1),
    },
  ];
}

export function calcDevicesMonthlyRent(
  devices?: Array<{ qty?: number; monthlyRent?: number }>,
) {
  if (!devices?.length) return 0;
  return devices.reduce((sum, d) => {
    const qty = Number(d.qty) || 1;
    const rent = Number(d.monthlyRent) || 0;
    return sum + qty * rent;
  }, 0);
}

export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'seq', width: 56 },
    {
      field: 'code',
      title: '意向编号',
      minWidth: 150,
      align: 'left',
    },
    {
      field: 'createdAt',
      title: '留资时间',
      width: 170,
      formatter: 'formatDateTime',
    },
    {
      field: 'sourceLabel',
      title: '来源',
      minWidth: 150,
      align: 'left',
    },
    {
      field: 'contactName',
      title: '如何称呼您',
      minWidth: 110,
    },
    {
      field: 'phone',
      title: '联系方式',
      minWidth: 130,
    },
    {
      field: 'city',
      title: '城市',
      width: 90,
    },
    {
      field: 'monthlyVolume',
      title: '月打印量',
      minWidth: 110,
    },
    {
      field: 'salesName',
      title: '关联商务',
      minWidth: 110,
      formatter: ({ cellValue }) => cellValue || '待关联',
    },
    {
      field: 'followStatus',
      title: '跟进状态',
      width: 120,
      slots: { default: 'status' },
    },
    {
      title: '操作',
      width: 200,
      fixed: 'right',
      showOverflow: false,
      slots: { default: 'actions' },
    },
  ];
}
