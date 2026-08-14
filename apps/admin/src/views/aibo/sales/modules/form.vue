<script lang="ts" setup>
import type { SalesItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createSales, fetchSalesPerson, updateSales } from '#/api';
import { phoneInputProps, requiredMobilePhone } from '#/utils/phone';

import { DrawerBody } from '../../modules/drawer';

const CITY_OPTIONS = [
  '深圳',
  '广州',
  '东莞',
  '佛山',
  '惠州',
  '珠海',
  '上海',
  '杭州',
  '苏州',
].map((v) => ({ label: v, value: v }));

const emit = defineEmits<{ success: [] }>();
const formData = ref<SalesItem>();
const getTitle = computed(() => (formData.value?.id ? '编辑商务' : '新增商务'));

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'name',
      label: '姓名',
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
        class: 'w-full',
        mode: 'multiple',
        options: CITY_OPTIONS,
      },
      fieldName: 'regions',
      label: '负责区域',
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
      const payload = {
        name: String(values.name || '').trim(),
        phone: String(values.phone || '').trim(),
        regions: (values.regions as string[]) || [],
        status: values.status === 0 ? 0 : 1,
      };
      if (formData.value?.id) {
        await updateSales(formData.value.id, payload);
        message.success('商务已更新');
      } else {
        await createSales(payload);
        message.success('商务已创建');
      }
      await drawerApi.close();
      emit('success');
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      formApi.resetForm();
      return;
    }
    const data = drawerApi.getData<SalesItem>();
    if (!data?.id) {
      await formApi.setValues({ status: 1, regions: [] });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchSalesPerson(data.id);
      formData.value = detail;
      await formApi.setValues(detail);
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="getTitle" resizable>
    <DrawerBody>
      <Form />
    </DrawerBody>
  </Drawer>
</template>
