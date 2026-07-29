<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Card, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { fetchDevices, fetchHomeConfig, saveHomeConfig } from '#/api';

defineOptions({ name: 'HomeConfigPage' });

const saving = ref(false);
const deviceOptions = ref<{ label: string; value: string }[]>([]);

const schema = computed(() => [
  ...[1, 2, 3, 4].map((n, i) => ({
    component: 'Select' as const,
    componentProps: {
      allowClear: true,
      class: 'w-full',
      options: deviceOptions.value,
      placeholder: '选择已上架设备',
    },
    fieldName: `device${i}`,
    label: `推荐位 ${n}`,
  })),
  ...[1, 2, 3, 4].flatMap((n, i) => [
    {
      component: 'Input' as const,
      fieldName: `advTitle${i}`,
      label: `优势 ${n} 标题`,
    },
    {
      component: 'Input' as const,
      fieldName: `advDesc${i}`,
      label: `优势 ${n} 说明`,
    },
  ]),
]);

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: schema.value,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function load() {
  const [devices, home] = await Promise.all([
    fetchDevices({ status: 1, page: 1, pageSize: 100 }),
    fetchHomeConfig(),
  ]);
  deviceOptions.value = (devices.list || []).map((d) => ({
    label: d.name,
    value: d.id,
  }));
  formApi.setState({ schema: schema.value });

  const deviceIds = home.deviceIds || ['', '', '', ''];
  const advantages = home.advantages || [];
  const values: Record<string, any> = {};
  deviceIds.forEach((id, i) => {
    values[`device${i}`] = id || undefined;
  });
  for (let i = 0; i < 4; i += 1) {
    values[`advTitle${i}`] = advantages[i]?.title || '';
    values[`advDesc${i}`] = advantages[i]?.desc || '';
  }
  await formApi.setValues(values);
}

async function handleSave() {
  saving.value = true;
  try {
    const values = await formApi.getValues();
    const deviceIds = [0, 1, 2, 3].map((i) => String(values[`device${i}`] || ''));
    const advantages = [0, 1, 2, 3].map((i) => ({
      title: String(values[`advTitle${i}`] || ''),
      desc: String(values[`advDesc${i}`] || ''),
    }));
    await saveHomeConfig({ deviceIds, advantages });
    message.success('首页推荐已保存');
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page
    auto-content-height
    description="配置小程序推荐设备与官网服务优势四卡"
    title="首页推荐"
  >
    <template #extra>
      <Button :loading="saving" type="primary" @click="handleSave">
        保存配置
      </Button>
    </template>
    <Card :bordered="false">
      <Form class="max-w-4xl" />
    </Card>
  </Page>
</template>
