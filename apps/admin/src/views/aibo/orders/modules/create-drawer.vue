<script lang="ts" setup>
import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { createOrder, fetchSales } from '#/api';
import { optionalMobilePhone, phoneInputProps } from '#/utils/phone';

import { DrawerBody, DrawerHint, DrawerSection } from '../../modules/drawer';

const CITY_OPTIONS = ['深圳', '广州', '东莞', '佛山', '惠州', '珠海'].map(
  (v) => ({ label: v, value: v }),
);

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 128 },
      fieldName: 'customerName',
      label: '客户名称',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'contactName',
      label: '联系人',
    },
    {
      component: 'Input',
      componentProps: phoneInputProps,
      fieldName: 'phone',
      label: '联系电话',
      rules: optionalMobilePhone(),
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
      component: 'Input',
      componentProps: {
        placeholder: '如：HP M404dn ×2、复合机 ×1',
        maxlength: 255,
      },
      fieldName: 'deviceSummary',
      formItemClass: 'col-span-2',
      label: '设备摘要',
      rules: 'required',
    },
    {
      component: 'ApiSelect',
      componentProps: {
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
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
        precision: 0,
      },
      fieldName: 'monthlyRent',
      label: '确认月租',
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
      component: 'Input',
      componentProps: {
        placeholder: '留空则自动生成',
      },
      fieldName: 'contractNo',
      label: '合同编号',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      await createOrder({
        customerName: String(values.customerName || '').trim(),
        contactName: String(values.contactName || '').trim() || null,
        phone: String(values.phone || '').trim() || null,
        city: (values.city as string) || null,
        deviceSummary: String(values.deviceSummary || '').trim(),
        salesName: String(values.salesName || '').trim(),
        signedAt: values.signedAt as string,
        monthlyRent:
          values.monthlyRent == null || values.monthlyRent === ''
            ? null
            : Number(values.monthlyRent),
        leaseMonths:
          values.leaseMonths == null ? null : Number(values.leaseMonths),
        contractNo: String(values.contractNo || '').trim() || null,
      });
      message.success('订单已创建（待装机）');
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
    await formApi.setValues({
      leaseMonths: 24,
      signedAt: new Date().toISOString().slice(0, 10),
    });
  },
});
</script>

<template>
  <Drawer resizable title="手工建单">
    <DrawerBody>
      <DrawerHint>
        少数场景手工录入。创建后自动关联/新建签约客户，订单状态为「待装机」。
      </DrawerHint>
      <DrawerSection title="订单信息">
        <Form />
      </DrawerSection>
    </DrawerBody>
  </Drawer>
</template>
