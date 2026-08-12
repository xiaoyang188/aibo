<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Input,
  InputNumber,
  Space,
  Switch,
  Table,
  message,
} from 'ant-design-vue';

import {
  fetchMonthlyVolumeOptions,
  saveMonthlyVolumeOptions,
  type MonthlyVolumeOption,
} from '#/api';

type MonthlyVolumeRow = MonthlyVolumeOption & { _key: string };

function newRowKey() {
  return `mv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

defineOptions({ name: 'MonthlyVolumePage' });

const saving = ref(false);
const loading = ref(false);
const rows = ref<MonthlyVolumeRow[]>([]);

const columns = [
  { title: '选项文案', key: 'label', dataIndex: 'label' },
  { title: '排序', key: 'sort', width: 120 },
  { title: '启用', key: 'enabled', width: 100 },
  { title: '操作', key: 'actions', width: 100 },
];

async function load() {
  loading.value = true;
  try {
    const data = await fetchMonthlyVolumeOptions();
    rows.value = (data.options || []).map((item, index) => ({
      _key: newRowKey(),
      label: item.label,
      enabled: item.enabled !== false,
      sort: item.sort ?? index + 1,
    }));
  } finally {
    loading.value = false;
  }
}

function addRow() {
  rows.value = [
    ...rows.value,
    {
      _key: newRowKey(),
      label: '',
      enabled: true,
      sort: rows.value.length + 1,
    },
  ];
}

function removeRow(index: number) {
  rows.value = rows.value.filter((_, i) => i !== index);
}

async function onSave() {
  const options = rows.value
    .map((row, index) => ({
      label: String(row.label || '').trim(),
      enabled: row.enabled !== false,
      sort: Number(row.sort) || index + 1,
    }))
    .filter((row) => row.label);

  if (!options.length) {
    message.warning('请至少保留一个月打印量选项');
    return;
  }

  saving.value = true;
  try {
    const data = await saveMonthlyVolumeOptions({ options });
    rows.value = (data.options || []).map((item, index) => ({
      _key: newRowKey(),
      label: item.label,
      enabled: item.enabled !== false,
      sort: item.sort ?? index + 1,
    }));
    message.success('已保存');
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  void load();
});
</script>

<template>
  <Page auto-content-height title="月打印量选项">
    <Card :loading="loading" title="留资表单选项">
      <p class="hint">
        用于小程序「提交租机需求」与官网「合作咨询」表单的月打印量单选项。仅「启用」的选项会展示给前台用户。
      </p>

      <Table
        :columns="columns"
        :data-source="rows"
        :pagination="false"
        row-key="_key"
        size="middle"
        bordered
      >
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'label'">
            <Input
              v-model:value="record.label"
              placeholder="如：10-20包纸"
              maxlength="64"
            />
          </template>
          <template v-else-if="column.key === 'sort'">
            <InputNumber
              v-model:value="record.sort"
              :min="1"
              :max="999"
              class="w-full"
            />
          </template>
          <template v-else-if="column.key === 'enabled'">
            <Switch v-model:checked="record.enabled" />
          </template>
          <template v-else-if="column.key === 'actions'">
            <Button danger type="link" @click="removeRow(index)">删除</Button>
          </template>
        </template>
      </Table>

      <Space class="toolbar">
        <Button @click="addRow">新增选项</Button>
        <Button type="primary" :loading="saving" @click="onSave">保存</Button>
      </Space>
    </Card>
  </Page>
</template>

<style scoped>
.hint {
  margin: 0 0 16px;
  color: rgba(0, 0, 0, 0.55);
  line-height: 1.6;
}

.toolbar {
  margin-top: 16px;
}

.w-full {
  width: 100%;
}
</style>
