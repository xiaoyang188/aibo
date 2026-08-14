<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Card, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { fetchDevices, fetchHomeConfig, saveHomeConfig } from '#/api';

defineOptions({ name: 'HomeConfigPage' });

const saving = ref(false);
const activeTab = ref<'web' | 'mp'>('web');
const deviceOptions = ref<{ label: string; value: string }[]>([]);

const tabs = [
  {
    key: 'web' as const,
    label: '官网',
    sub: '服务优势',
    desc: '配置官网首页「服务优势」四宫格的标题与说明',
  },
  {
    key: 'mp' as const,
    label: '小程序',
    sub: '推荐设备',
    desc: '配置小程序首页 4 个推荐设备位，仅可选已上架设备',
  },
];

const currentTab = computed(
  () => tabs.find((t) => t.key === activeTab.value) || tabs[0],
);

const deviceSchema = computed(() =>
  [1, 2, 3, 4].map((n, i) => ({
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
);

const advantageSchema = [1, 2, 3, 4].flatMap((n, i) => [
  {
    component: 'Input' as const,
    fieldName: `advTitle${i}`,
    label: `优势 ${n} 标题`,
    componentProps: { maxlength: 64 },
  },
  {
    component: 'Input' as const,
    fieldName: `advDesc${i}`,
    label: `优势 ${n} 说明`,
    componentProps: { maxlength: 128 },
  },
]);

const [DeviceForm, deviceFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: deviceSchema.value,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

const [AdvantageForm, advantageFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: advantageSchema,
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
  deviceFormApi.setState({ schema: deviceSchema.value });

  const deviceIds = home.deviceIds || ['', '', '', ''];
  const advantages = home.advantages || [];
  const deviceValues: Record<string, any> = {};
  const advValues: Record<string, any> = {};
  deviceIds.forEach((id, i) => {
    deviceValues[`device${i}`] = id || undefined;
  });
  for (let i = 0; i < 4; i += 1) {
    advValues[`advTitle${i}`] = advantages[i]?.title || '';
    advValues[`advDesc${i}`] = advantages[i]?.desc || '';
  }
  await Promise.all([
    deviceFormApi.setValues(deviceValues),
    advantageFormApi.setValues(advValues),
  ]);
}

async function handleSave() {
  saving.value = true;
  try {
    const [deviceValues, advValues] = await Promise.all([
      deviceFormApi.getValues(),
      advantageFormApi.getValues(),
    ]);
    const deviceIds = [0, 1, 2, 3].map((i) =>
      String(deviceValues[`device${i}`] || ''),
    );
    const advantages = [0, 1, 2, 3].map((i) => ({
      title: String(advValues[`advTitle${i}`] || ''),
      desc: String(advValues[`advDesc${i}`] || ''),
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
    description="分别配置官网服务优势与小程序推荐设备"
    title="首页推荐"
  >
    <template #extra>
      <Button :loading="saving" type="primary" @click="handleSave">
        保存配置
      </Button>
    </template>

    <div class="home-config-seg" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        role="tab"
        class="home-config-seg__item"
        :class="{ 'is-active': activeTab === tab.key }"
        :aria-selected="activeTab === tab.key"
        @click="activeTab = tab.key"
      >
        <span class="home-config-seg__label">{{ tab.label }}</span>
        <span class="home-config-seg__sub">{{ tab.sub }}</span>
      </button>
    </div>

    <Card :bordered="false" class="home-config-panel">
      <div class="home-config-panel__head">
        <h3 class="home-config-panel__title">
          {{ currentTab.label }} · {{ currentTab.sub }}
        </h3>
        <p class="home-config-panel__desc">{{ currentTab.desc }}</p>
      </div>

      <AdvantageForm v-show="activeTab === 'web'" class="max-w-4xl" />
      <DeviceForm v-show="activeTab === 'mp'" class="max-w-4xl" />
    </Card>
  </Page>
</template>

<style scoped>
.home-config-seg {
  display: inline-flex;
  margin-bottom: 20px;
  padding: 4px;
  gap: 4px;
  background: hsl(var(--muted) / 55%);
  border: 1px solid hsl(var(--border));
  border-radius: 10px;
}

.home-config-seg__item {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  min-width: 148px;
  padding: 10px 18px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.home-config-seg__item:hover {
  color: hsl(var(--foreground));
}

.home-config-seg__item.is-active {
  background: hsl(var(--primary));
  color: #fff;
  box-shadow: 0 1px 3px hsl(var(--primary) / 35%);
}

.home-config-seg__item.is-active .home-config-seg__sub {
  opacity: 0.88;
}

.home-config-seg__label {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.home-config-seg__sub {
  font-size: 12px;
  opacity: 0.72;
  font-weight: 400;
}

.home-config-panel {
  margin-top: 4px;
}

.home-config-panel__head {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid hsl(var(--border));
}

.home-config-panel__title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}

.home-config-panel__desc {
  margin: 0;
  font-size: 13px;
  color: hsl(var(--muted-foreground));
  line-height: 1.5;
}
</style>
