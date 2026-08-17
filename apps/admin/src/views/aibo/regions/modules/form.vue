<script lang="ts" setup>
import type { RegionItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createRegion, fetchRegion, updateRegion } from '#/api';

import { DrawerBody } from '../../modules/drawer';
import { CHINA_CITY_OPTIONS } from '../../modules/china-city-options';

const emit = defineEmits<{ success: [] }>();
const formData = ref<RegionItem>();
const getTitle = computed(() => (formData.value?.id ? '编辑区域' : '新增区域'));

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'name',
      label: '区域名称',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        filterOption: true,
        maxTagCount: 'responsive',
        mode: 'tags',
        optionFilterProp: 'label',
        options: CHINA_CITY_OPTIONS,
        placeholder: '搜索或选择城市，也可直接输入',
        showSearch: true,
      },
      fieldName: 'cities',
      label: '覆盖城市',
      rules: 'selectRequired',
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
        cities: [...new Set(
          ((values.cities as string[]) || [])
            .map((city) =>
              String(city || '')
                .trim()
                .replace(/市$/, ''),
            )
            .filter(Boolean),
        )],
        status: values.status === 0 ? 0 : 1,
      };
      if (formData.value?.id) {
        await updateRegion(formData.value.id, payload);
        message.success('区域已更新');
      } else {
        await createRegion(payload);
        message.success('区域已创建');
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
    const data = drawerApi.getData<RegionItem>();
    if (!data?.id) {
      await formApi.setValues({ status: 1, cities: [] });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchRegion(data.id);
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
