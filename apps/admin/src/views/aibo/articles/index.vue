<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page, useVbenDrawer } from '@vben/common-ui';

import { Button, Input, Space, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteArticle,
  fetchArticle,
  fetchArticleCategories,
  fetchArticles,
  saveArticle,
  saveArticleCategories,
  setArticleStatus,
  type ArticleCategoryItem,
} from '#/api';

import {
  DrawerBody,
  DrawerHint,
  DrawerList,
  DrawerListItem,
  DrawerPanel,
  DrawerSection,
} from '../modules/drawer';
import GridDeletePopconfirm from '../modules/grid-delete-popconfirm.vue';
import { withAllOption } from '../modules/filter-select';
import GridRowActions from '../modules/grid-row-actions.vue';
import GridStatusSwitch from '../modules/grid-status-switch.vue';
import { toggleRowStatus } from '../modules/toggle-row-status';
import { RICH_TEXT_UPLOAD_HELP } from '../modules/upload-size-hint';

defineOptions({ name: 'ArticlesPage' });

const catOptions = ref<{ label: string; value: string }[]>([]);
const catList = ref<ArticleCategoryItem[]>([]);
const newCat = reactive({ label: '' });

const editing = ref<any>();
const title = computed(() => (editing.value?.id ? '编辑文章' : '新建文章'));

function generateCatValue(label: string) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

async function loadCategories() {
  const data = await fetchArticleCategories();
  catList.value = data.categories || [];
  catOptions.value = catList.value.map((c) => ({
    label: c.label,
    value: c.value,
  }));
  formApi.updateSchema([
    {
      fieldName: 'category',
      componentProps: { class: 'w-full', options: catOptions.value },
    },
  ]);
  gridApi.formApi?.updateSchema?.([
    {
      fieldName: 'category',
      componentProps: {
        options: withAllOption(catOptions.value, '全部分类'),
      },
    },
  ]);
}

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 128 },
      fieldName: 'title',
      label: '标题',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: { class: 'w-full', options: [] },
      fieldName: 'category',
      label: '分类',
      rules: 'selectRequired',
    },
    {
      component: 'RichText',
      componentProps: { height: 360 },
      fieldName: 'content',
      formItemClass: 'col-span-2',
      label: '正文',
      help: RICH_TEXT_UPLOAD_HELP,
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
      await saveArticle(editing.value?.id || null, {
        ...values,
        status: values.status === 0 ? 0 : 1,
      });
      message.success('已保存');
      await drawerApi.close();
      gridApi.query();
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      editing.value = undefined;
      formApi.resetForm();
      return;
    }
    await loadCategories();
    const data = drawerApi.getData<any>();
    if (!data?.id) {
      await formApi.setValues({ status: 1, category: 'help' });
      return;
    }
    drawerApi.lock();
    try {
      const detail = await fetchArticle(data.id);
      editing.value = detail;
      await formApi.setValues(detail);
    } finally {
      drawerApi.unlock();
    }
  },
});

const [CatDrawer, catDrawerApi] = useVbenDrawer({
  showConfirmButton: false,
  cancelText: '关闭',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      newCat.label = '';
      return;
    }
    await loadCategories();
  },
});

async function handleAddCat() {
  const label = newCat.label.trim();
  const value = generateCatValue(label);
  if (!label || !value) {
    message.warning('请填写分类名称（需包含英文/数字以自动生成编码）');
    return;
  }
  if (catList.value.some((c) => c.value === value)) {
    message.warning('分类编码已存在');
    return;
  }
  catDrawerApi.lock();
  try {
    await saveArticleCategories({
      categories: [...catList.value, { label, value, builtin: false }],
    });
    newCat.label = '';
    message.success('分类已新增');
    await loadCategories();
  } finally {
    catDrawerApi.unlock();
  }
}

function onNewCatLabel(v: string) {
  newCat.label = v;
}

async function handleRemoveCat(item: ArticleCategoryItem) {
  if (item.builtin) {
    message.warning('内置分类不可删除');
    return;
  }
  catDrawerApi.lock();
  try {
    await saveArticleCategories({
      categories: catList.value.filter((c) => c.value !== item.value),
    });
    await loadCategories();
  } finally {
    catDrawerApi.unlock();
  }
}

async function toggleStatus(row: any, checked: boolean) {
  await toggleRowStatus(row, checked, setArticleStatus, {
    on: '已发布',
    off: '已转草稿',
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        component: 'Select',
        componentProps: {
          options: withAllOption([], '全部分类'),
        },
        defaultValue: '',
        fieldName: 'category',
        label: '分类',
      },
      {
        component: 'Input',
        componentProps: { allowClear: true, placeholder: '标题' },
        fieldName: 'keyword',
        label: '关键词',
      },
    ],
    showCollapseButton: false,
  },
  gridOptions: {
    columns: [
      { type: 'seq', width: 56 },
      { field: 'title', title: '标题', minWidth: 200, align: 'left' },
      { field: 'categoryLabel', title: '分类', width: 120 },
      {
        field: 'updatedAt',
        title: '更新时间',
        width: 170,
        formatter: 'formatDateTime',
      },
      { field: 'status', title: '状态', width: 120, slots: { default: 'status' } },
      { title: '操作', width: 140, fixed: 'right', showOverflow: false, slots: { default: 'actions' } },
    ],
    height: 'auto',
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await fetchArticles({
            category: formValues.category,
            keyword: formValues.keyword,
            page: page.currentPage,
            pageSize: page.pageSize,
          });
          return { items: data.list || [], total: data.total || 0 };
        },
      },
    },
    rowConfig: { isHover: true, keyField: 'id' },
    toolbarConfig: { custom: true, refresh: true, search: true, zoom: true },
  } as VxeTableGridOptions,
});

onMounted(() => {
  loadCategories().catch(() => undefined);
});
</script>

<template>
  <Page auto-content-height>
    <Drawer :title="title" resizable>
      <DrawerBody>
        <DrawerSection title="文章内容">
          <Form />
        </DrawerSection>
      </DrawerBody>
    </Drawer>

    <CatDrawer title="管理文章分类">
      <DrawerBody gap="6">
        <DrawerHint>
          新增后可在「新建/编辑文章」中选择。内置分类不可删除。
        </DrawerHint>
        <DrawerPanel>
          <div class="flex items-end gap-3">
            <div class="flex-1">
              <div class="mb-2 text-sm font-medium">分类名称</div>
              <Input
                :value="newCat.label"
                placeholder="例如：新闻动态"
                @update:value="onNewCatLabel"
              />
            </div>
            <Button type="primary" @click="handleAddCat">新增</Button>
          </div>
        </DrawerPanel>
        <DrawerList>
          <DrawerListItem
            v-for="item in catList"
            :key="item.value"
            :title="item.label"
            :subtitle="item.value"
          >
            <template #action>
              <span v-if="item.builtin" class="text-muted-foreground text-xs"
                >内置</span
              >
              <GridDeletePopconfirm
                :name="item.label"
                :delete-fn="() => handleRemoveCat(item)"
              />
            </template>
          </DrawerListItem>
        </DrawerList>
      </DrawerBody>
    </CatDrawer>

    <Grid table-title="文章管理">
      <template #toolbar-actions>
        <Space>
          <Button @click="catDrawerApi.open()">管理分类</Button>
          <Button type="primary" @click="drawerApi.setData(null).open()">
            新建文章
          </Button>
        </Space>
      </template>
      <template #status="{ row }">
        <GridStatusSwitch
          :key="row.id"
          :checked="row.status === 1"
          checked-text="已发布"
          unchecked-text="草稿"
          @change="(c) => toggleStatus(row, c)"
        />
      </template>
      <template #actions="{ row }">
        <GridRowActions
          :name="row.title"
          :delete-fn="() => deleteArticle(row.id)"
          @edit="drawerApi.setData(row).open()"
          @deleted="gridApi.query()"
        />
      </template>
    </Grid>
  </Page>
</template>
