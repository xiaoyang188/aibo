import type { VbenFormSchema } from '#/adapter/form';

import { z } from '#/adapter/form';
import { fetchSales } from '#/api';

export const ORDER_STATUS_OPTIONS = [
  { label: '待装机', value: 'pending_install' },
  { label: '已装机', value: 'fulfilling' },
  { label: '已完成', value: 'done' },
  { label: '已取消', value: 'cancelled' },
];

export const ORDER_STATUS_COLOR: Record<string, string> = {
  pending_install: 'warning',
  fulfilling: 'success',
  done: 'success',
  cancelled: 'default',
};

export function useSalesFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: true,
        api: async () => {
          const list = await fetchSales({ status: 1 });
          return list.map((s) => ({
            label: `${s.name} · ${s.phone}${s.regions?.length ? ` · ${s.regions.join('/')}` : ''}`,
            value: s.name,
          }));
        },
        class: 'w-full',
        placeholder: '选择商务人员',
      },
      fieldName: 'salesName',
      label: '关联商务',
      rules: z.string().min(1, { message: '请选择商务人员' }),
    },
  ];
}

export function useProofFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 1,
        precision: 0,
      },
      defaultValue: 1,
      fieldName: 'installQty',
      label: '装机数量',
      rules: z.number().min(1),
    },
    {
      component: 'DatePicker',
      componentProps: {
        class: 'w-full',
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'installedAt',
      label: '装机日期',
      rules: 'required',
    },
  ];
}
