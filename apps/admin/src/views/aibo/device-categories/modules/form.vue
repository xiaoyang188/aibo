<script lang="ts" setup>
import type { DeviceCategory } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createDeviceCategory,
  fetchDeviceCategory,
  updateDeviceCategory,
} from '#/api';

import { useFormSchema } from '../data';
import { DrawerBody } from '../../modules/drawer';

const emit = defineEmits<{ success: [] }>();

const formData = ref<DeviceCategory>();
const getTitle = computed(() =>
  formData.value?.id ? '编辑分类' : '新增分类',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
  },
  layout: 'horizontal',
  schema: useFormSchema(),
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
        sort: Number(values.sort) || 0,
        status: values.status === 0 ? 0 : 1,
      };
      if (formData.value?.id) {
        await updateDeviceCategory(formData.value.id, payload);
        message.success('分类已更新');
      } else {
        await createDeviceCategory(payload);
        message.success('分类已创建');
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
    const data = drawerApi.getData<DeviceCategory>();
    if (!data?.id) {
      await formApi.setValues({ sort: 0, status: 1 });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchDeviceCategory(data.id);
      formData.value = detail;
      await formApi.setValues({
        name: detail.name,
        sort: detail.sort,
        status: detail.status,
      });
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
