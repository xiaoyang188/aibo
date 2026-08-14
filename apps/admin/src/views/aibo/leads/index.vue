<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { LeadItem } from '#/api';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Tag, message } from 'ant-design-vue';
import { nextTick, onMounted } from 'vue';
import { useRoute } from 'vue-router';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { fetchLeads, exportLeadsCsv } from '#/api';

import { LEAD_STATUS_COLOR, useGridColumns, useGridFormSchema } from './data';
import CreateDrawer from './modules/create-drawer.vue';
import FollowDrawer from './modules/follow-drawer.vue';

defineOptions({ name: 'LeadsPage' });

const route = useRoute();

const [FollowPanel, followDrawerApi] = useVbenDrawer({
  connectedComponent: FollowDrawer,
  destroyOnClose: true,
});

const [CreatePanel, createDrawerApi] = useVbenDrawer({
  connectedComponent: CreateDrawer,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleCreate() {
  createDrawerApi.open();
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

async function handleExport() {
  try {
    const values = (await gridApi.formApi?.getValues?.()) || {};
    await exportLeadsCsv({
      source: values.source,
      followStatus: values.followStatus,
      keyword: values.keyword,
    });
    message.success('已开始下载');
  } catch {
    message.error('导出失败');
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
    <CreatePanel @success="handleRefresh" />
    <FollowPanel @success="handleRefresh" />
    <Grid table-title="留资线索">
      <template #toolbar-actions>
        <Button type="primary" @click="handleCreate">录入线索</Button>
        <Button class="ml-2" @click="handleExport">导出线索</Button>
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
  </Page>
</template>
