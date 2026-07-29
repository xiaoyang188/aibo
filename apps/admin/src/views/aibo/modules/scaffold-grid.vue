<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import type { ModuleDef } from './catalog';

import { Page } from '@vben/common-ui';

import { Button, Tag, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';

const props = defineProps<{
  mod: ModuleDef;
}>();

const STATUS_LABELS = new Set([
  '状态',
  '跟进状态',
  '上架状态',
  '客户类型',
]);

const STATUS_COLOR: Record<string, string> = {
  待跟进: 'warning',
  跟进中: 'processing',
  已签合同: 'success',
  无效线索: 'default',
  只读: 'default',
  在职: 'success',
  停用: 'default',
  待装机: 'warning',
  履约中: 'processing',
  已完成: 'success',
  已取消: 'default',
  启用: 'success',
  上架: 'success',
  下架: 'default',
  展示中: 'processing',
  已发布: 'success',
  投放中: 'processing',
  草稿: 'default',
  已发送: 'success',
  待处理: 'warning',
  已处理: 'success',
  签约客户: 'blue',
  小程序: 'cyan',
  小程序用户: 'cyan',
};

function isAllOption(label: string) {
  return label === '全部' || label.startsWith('全部');
}

const formSchema: VbenFormSchema[] = props.mod.filters.map((filter, index) => {
  if (!filter.options.length) {
    return {
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: `搜索${filter.label}`,
      },
      fieldName: `f${index}`,
      label: filter.label,
    };
  }
  const options = filter.options
    .filter((o) => !isAllOption(o))
    .map((o) => ({ label: o, value: o }));
  return {
    component: 'Select',
    componentProps: {
      allowClear: true,
      class: 'w-full',
      options,
      placeholder: `全部${filter.label}`,
    },
    fieldName: `f${index}`,
    label: filter.label,
  };
});

const actionColIndex = props.mod.columns.findIndex((c) => c === '操作');
const statusColIndexes = props.mod.columns
  .map((c, i) => (STATUS_LABELS.has(c) ? i : -1))
  .filter((i) => i >= 0);

const columns: VxeTableGridOptions['columns'] = [
  { type: 'seq', width: 56 },
  ...props.mod.columns.map((title, index) => {
    if (index === actionColIndex) {
      return {
        field: `c${index}`,
        title,
        width: 100,
        fixed: 'right' as const,
        slots: { default: 'action' },
      };
    }
    if (statusColIndexes.includes(index)) {
      return {
        field: `c${index}`,
        title,
        minWidth: 110,
        slots: { default: 'status' },
      };
    }
    return {
      field: `c${index}`,
      title,
      minWidth: title.length > 4 ? 140 : 110,
      align: 'left' as const,
      showOverflow: true,
    };
  }),
];

const hasSearch = formSchema.length > 0;

const [Grid] = useVbenVxeGrid({
  formOptions: hasSearch
    ? {
        collapsed: false,
        schema: formSchema,
        showCollapseButton: false,
      }
    : undefined,
  showSearchForm: hasSearch,
  gridOptions: {
    columns,
    height: 'auto',
    emptyText: '暂无数据',
    pagerConfig: {
      enabled: true,
      pageSize: 20,
    },
    proxyConfig: {
      ajax: {
        query: async () => {
          const rows = props.mod.demoRows.map((row, i) => {
            const item: Record<string, string | number> = { id: i };
            row.forEach((cell, idx) => {
              item[`c${idx}`] = cell;
            });
            return item;
          });
          return { items: rows, total: rows.length };
        },
      },
    },
    rowConfig: {
      isHover: true,
      keyField: 'id',
    },
    toolbarConfig: {
      custom: true,
      refresh: true,
      search: hasSearch,
      zoom: true,
    },
  },
});

function toastPending(action?: string) {
  if (!action) return;
  message.info(`「${action}」功能开发中`);
}

function statusColor(text: string) {
  return STATUS_COLOR[text] || 'default';
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="mod.title">
      <template #toolbar-actions>
        <Button
          v-if="mod.secondaryAction"
          class="mr-2"
          @click="toastPending(mod.secondaryAction)"
        >
          {{ mod.secondaryAction }}
        </Button>
        <Button
          v-if="mod.primaryAction"
          type="primary"
          @click="toastPending(mod.primaryAction)"
        >
          {{ mod.primaryAction }}
        </Button>
      </template>
      <template #status="{ row, column }">
        <Tag :color="statusColor(String(row[column.field] ?? ''))">
          {{ row[column.field] }}
        </Tag>
      </template>
      <template #action="{ row, column }">
        <Button type="link" class="px-0" @click="toastPending(String(row[column.field] || '操作'))">
          {{ row[column.field] || '查看' }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
