<script lang="ts" setup>
import type { UploadFile } from 'ant-design-vue';

import type { DeviceItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createDevice, fetchDevice, updateDevice } from '#/api';

import { useFormSchema } from '../data';
import { DrawerBody, DrawerSection } from '../../modules/drawer';

const emit = defineEmits<{ success: [] }>();

const formData = ref<DeviceItem>();
const getTitle = computed(() =>
  formData.value?.id ? '编辑设备' : '新增设备',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

function buildCoverFileList(row?: DeviceItem | null): UploadFile[] {
  if (!row?.coverUrl) return [];
  return [
    {
      uid: '-1',
      name: 'cover',
      status: 'done',
      url: row.coverUrl,
      response: {
        key: row.coverKey,
        url: row.coverUrl,
      },
    },
  ];
}

function specsToText(specs?: { label: string; value: string }[] | null) {
  if (!Array.isArray(specs) || !specs.length) return '';
  return specs.map((s) => `${s.label}|${s.value}`).join('\n');
}

function textToSpecs(text?: string) {
  const lines = String(text || '').split(/\r?\n/);
  const specs: { label: string; value: string }[] = [];
  for (const line of lines) {
    const raw = line.trim();
    if (!raw) continue;
    const sep = raw.includes('|') ? '|' : raw.includes('：') ? '：' : ':';
    const idx = raw.indexOf(sep);
    if (idx <= 0) continue;
    const label = raw.slice(0, idx).trim();
    const value = raw.slice(idx + sep.length).trim();
    if (label && value) specs.push({ label, value });
  }
  return specs;
}

function pickCover(fileList?: UploadFile[]) {
  const file = fileList?.[0];
  const response = (file?.response || {}) as {
    key?: string;
    url?: string;
  };
  return {
    coverKey: response.key || formData.value?.coverKey || null,
    coverUrl: response.url || file?.url || formData.value?.coverUrl || null,
  };
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;

    drawerApi.lock();
    try {
      const values = await formApi.getValues();
      const cover = pickCover(values.coverFileList as UploadFile[]);
      const payload = {
        name: String(values.name || '').trim(),
        categoryId: String(values.categoryId || ''),
        monthlyRent: Number(values.monthlyRent) || 0,
        status: values.status === 0 ? 0 : 1,
        regions: (values.regions as string[]) || [],
        coverKey: cover.coverKey,
        coverUrl: cover.coverUrl,
        detailHtml: (values.detailHtml as string) || null,
        specs: textToSpecs(values.specsText as string),
      };

      if (formData.value?.id) {
        await updateDevice(formData.value.id, payload);
        message.success('设备已更新');
      } else {
        await createDevice(payload);
        message.success('设备已创建');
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

    const data = drawerApi.getData<DeviceItem>();
    if (!data?.id) {
      formData.value = undefined;
      await formApi.setValues({
        status: 1,
        regions: ['深圳'],
        monthlyRent: 0,
        coverFileList: [],
        specsText: '',
      });
      return;
    }

    drawerApi.lock();
    try {
      const detail = await fetchDevice(data.id);
      formData.value = detail;
      await formApi.setValues({
        name: detail.name,
        categoryId: detail.categoryId,
        monthlyRent: detail.monthlyRent,
        status: detail.status,
        regions: detail.regions || [],
        detailHtml: detail.detailHtml || '',
        specsText: specsToText(detail.specs),
        coverFileList: buildCoverFileList(detail),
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
      <DrawerSection title="基本信息">
        <Form />
      </DrawerSection>
    </DrawerBody>
  </Drawer>
</template>
