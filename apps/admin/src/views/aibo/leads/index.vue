<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { LeadItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Checkbox, Modal, Switch, Tag, message } from 'ant-design-vue';
import { nextTick, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchLeads, exportLeadsCsv } from '#/api';

import {
  LEAD_EXPORT_FIELDS,
  LEAD_EXPORT_FIELD_VALUES,
  LEAD_STATUS_COLOR,
  useGridColumns,
  useGridFormSchema,
} from './data';
import FollowDrawer from './modules/follow-drawer.vue';

defineOptions({ name: 'LeadsPage' });

const route = useRoute();

const [FollowPanel, followDrawerApi] = useVbenDrawer({
  connectedComponent: FollowDrawer,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleOpen(row: LeadItem) {
  followDrawerApi.setData(row).open();
}

/** 操作列：按状态展示对应动作 */
function actionButtons(row: LeadItem) {
  const buttons: Array<{ key: string; label: string }> = [
    { key: 'detail', label: '查看详情' },
  ];
  if (row.readOnly) return buttons;
  if (row.followStatus === 'pending') {
    buttons.push({ key: 'assign', label: '关联商务' });
  } else if (row.followStatus === 'following') {
    buttons.push({ key: 'contract', label: '上传合同' });
  }
  return buttons;
}

const exportOpen = ref(false);
const exportMask = ref(true);
const exportFields = ref<string[]>([...LEAD_EXPORT_FIELD_VALUES]);
const exporting = ref(false);

function openExport() {
  exportOpen.value = true;
}

function toggleExportAll(checked: boolean) {
  exportFields.value = checked ? [...LEAD_EXPORT_FIELD_VALUES] : [];
}

async function handleExport() {
  if (!exportFields.value.length) {
    message.warning('请至少选择一个导出字段');
    return;
  }
  exporting.value = true;
  try {
    const values = (await gridApi.formApi?.getValues?.()) || {};
    await exportLeadsCsv({
      source: values.source,
      followStatus: values.followStatus,
      keyword: values.keyword,
      fields: exportFields.value,
      mask: exportMask.value,
    });
    exportOpen.value = false;
    message.success('已开始下载');
  } catch {
    message.error('导出失败');
  } finally {
    exporting.value = false;
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: false,
    schema: useGridFormSchema(),
    showCollapseButton: false,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchLeads({
            source: formValues.source,
            followStatus: formValues.followStatus,
            keyword: formValues.keyword,
            page: page.currentPage,
            pageSize: page.pageSize,
          });
          return {
            items: data.list || [],
            total: data.total || 0,
          };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: {
      custom: true,
      refresh: true,
      search: true,
      zoom: true,
    },
  } as VxeTableGridOptions<LeadItem>,
});

onMounted(async () => {
  const followStatus = String(route.query.followStatus || '').trim();
  if (!followStatus) return;
  await nextTick();
  await gridApi.formApi?.setValues({ followStatus });
  await gridApi.query();
});
</script>

<template>
  <Page auto-content-height>
    <FollowPanel @success="handleRefresh" />
    <Grid table-title="留资线索">
      <template #toolbar-actions>
        <Button @click="openExport">导出线索</Button>
      </template>
      <template #status="{ row }">
        <Tag :color="LEAD_STATUS_COLOR[row.followStatus] || 'default'">
          {{ row.followStatusLabel }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <Button
          v-for="btn in actionButtons(row)"
          :key="btn.key"
          type="link"
          size="small"
          @click="handleOpen(row)"
        >
          {{ btn.label }}
        </Button>
      </template>
    </Grid>
    <Modal
      v-model:open="exportOpen"
      title="导出线索"
      :confirm-loading="exporting"
      ok-text="下载 CSV"
      cancel-text="取消"
      @ok="handleExport"
    >
      <div class="mb-4 flex items-center justify-between">
        <span class="text-sm">导出字段（按当前筛选）</span>
        <Checkbox
          :checked="exportFields.length === LEAD_EXPORT_FIELD_VALUES.length"
          :indeterminate="
            exportFields.length > 0 &&
            exportFields.length < LEAD_EXPORT_FIELD_VALUES.length
          "
          @change="(e: any) => toggleExportAll(!!e?.target?.checked)"
        >
          全选
        </Checkbox>
      </div>
      <Checkbox.Group v-model:value="exportFields" class="grid grid-cols-2 gap-y-2">
        <Checkbox
          v-for="item in LEAD_EXPORT_FIELDS"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
          <span v-if="item.sensitive" class="text-muted-foreground text-xs">敏感</span>
        </Checkbox>
      </Checkbox.Group>
      <div class="border-border mt-5 flex items-start justify-between gap-4 border-t pt-4">
        <div>
          <div class="text-sm">脱敏导出</div>
          <div class="text-muted-foreground mt-1 text-xs">
            开启后手机为 138****1234，称呼保留首字。关闭将导出明文，请谨慎。
          </div>
        </div>
        <Switch v-model:checked="exportMask" />
      </div>
    </Modal>
  </Page>
</template>
