<script lang="ts" setup>
import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createLead, fetchMonthlyVolumeOptions, fetchSales } from '#/api';
import { phoneInputProps, requiredMobilePhone } from '#/utils/phone';

import { LEAD_SOURCE_OPTIONS } from '../data';
import { DrawerBody, DrawerHint } from '../../modules/drawer';

const CITY_OPTIONS = ['深圳', '广州', '东莞', '佛山', '惠州', '珠海'].map(
  (v) => ({ label: v, value: v }),
);

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: LEAD_SOURCE_OPTIONS,
      },
      defaultValue: 'admin',
      fieldName: 'source',
      label: '来源',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'contactName',
      label: '联系人',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: phoneInputProps,
      fieldName: 'phone',
      label: '手机号',
      rules: requiredMobilePhone(),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        class: 'w-full',
        options: CITY_OPTIONS,
      },
      fieldName: 'city',
      label: '城市',
    },
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: true,
        class: 'w-full',
        api: async () => {
          const data = await fetchMonthlyVolumeOptions();
          return (data.options || [])
            .filter((o) => o.enabled !== false)
            .map((o) => ({ label: o.label, value: o.label }));
        },
        placeholder: '请选择月打印量',
      },
      fieldName: 'monthlyVolume',
      label: '月打印量',
    },
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: true,
        api: async () => {
          const list = await fetchSales({ status: 1 });
          return list.map((s) => ({
            label: `${s.name} · ${s.phone}`,
            value: s.name,
          }));
        },
        class: 'w-full',
        placeholder: '可选，稍后跟进时再关联',
      },
      fieldName: 'salesName',
      label: '关联商务',
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: '行业、设备意向、备注等',
        rows: 4,
        maxlength: 2000,
      },
      fieldName: 'industryNeed',
      label: '需求说明',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: '如：HP M404dn ×2（可选）',
      },
      fieldName: 'deviceText',
      label: '意向设备',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [Drawer, drawerApi] = useVbenDrawer({
  confirmText: '确认录入',
  resizable: true,
  resizeMinWidth: 420,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      const deviceText = String(values.deviceText || '').trim();
      await createLead({
        source: (values.source as any) || 'admin',
        contactName: String(values.contactName || '').trim(),
        phone: String(values.phone || '').trim(),
        city: (values.city as string) || null,
        monthlyVolume: String(values.monthlyVolume || '').trim() || null,
        industryNeed: String(values.industryNeed || '').trim() || null,
        salesName: String(values.salesName || '').trim() || null,
        devices: deviceText ? [{ name: deviceText, qty: 1 }] : [],
      });
      message.success('线索已录入');
      await drawerApi.close();
      emit('success');
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formApi.resetForm();
      return;
    }
    await formApi.setValues({ source: 'admin' });
  },
});
</script>

<template>
  <Drawer
    confirm-text="确认录入"
    resizable
    title="录入线索"
  >
    <DrawerBody>
      <DrawerHint>
        前台留资未接通前，可用此入口手工建线索，再跟进 / 签合同转入订单。
      </DrawerHint>
      <Form />
    </DrawerBody>
  </Drawer>
</template>
