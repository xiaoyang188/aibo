<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import {
  Button,
  Input,
  InputSearch,
  Modal,
  RadioButton,
  RadioGroup,
  Table,
  message,
} from 'ant-design-vue';

import {
  fetchArticles,
  fetchCmsPages,
  fetchDevices,
  fetchSolutions,
} from '#/api';

import {
  type AdLinkChannel,
  type LinkCategory,
  buildEntityLink,
  inferLinkMode,
  isLinkCompatibleWithChannel,
  linkCategoriesForChannel,
} from './link-targets';

const props = defineProps<{
  /** ant-design / vben baseModelPropName=value */
  value?: string | null;
  /** vee-validate 默认 */
  modelValue?: string | null;
  /** 由广告位推导：web / mp；未选广告位时为空 */
  channel?: AdLinkChannel | '';
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:value': [string];
  'update:modelValue': [string];
  change: [string];
}>();

const mode = ref<'internal' | 'external'>('internal');
const localValue = ref('');
const pickerOpen = ref(false);
const activeCat = ref('fixed');
const keyword = ref('');
const loading = ref(false);
const selectedHref = ref('');
const selectedLabel = ref('');
const entityRows = ref<{ id: string; title: string; path?: string }[]>([]);
const page = ref(1);
const pageSize = 10;
const total = ref(0);

const boundPropValue = computed(
  () => props.value ?? props.modelValue ?? '',
);

const categories = computed(() =>
  props.channel ? linkCategoriesForChannel(props.channel) : [],
);

const currentCat = computed(
  () => categories.value.find((c) => c.key === activeCat.value) || categories.value[0],
);

const channelLabel = computed(() =>
  props.channel === 'mp' ? '小程序' : props.channel === 'web' ? '官网' : '',
);

const pickerDisabled = computed(
  () => props.disabled || !props.channel || mode.value !== 'internal',
);

const fixedRows = computed(() => {
  const pages = currentCat.value?.pages || [];
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return pages.map((p) => ({ id: p.value, title: p.label, href: p.value }));
  return pages
    .filter(
      (p) =>
        p.label.toLowerCase().includes(kw) ||
        p.value.toLowerCase().includes(kw),
    )
    .map((p) => ({ id: p.value, title: p.label, href: p.value }));
});

const tableData = computed(() => {
  if (currentCat.value?.pick) return entityRows.value;
  return fixedRows.value;
});

watch(
  boundPropValue,
  (v) => {
    const next = v || '';
    if (next !== localValue.value) {
      localValue.value = next;
      mode.value = inferLinkMode(next);
    }
  },
  { immediate: true },
);

watch(
  () => props.channel,
  (ch, prev) => {
    if (!ch || ch === prev) return;
    if (
      localValue.value &&
      !isLinkCompatibleWithChannel(localValue.value, ch)
    ) {
      message.warning(
        `当前链接不属于${ch === 'mp' ? '小程序' : '官网'}，已清空，请重新选择`,
      );
      setValue('');
      mode.value = 'internal';
    }
  },
);

function setValue(v: string) {
  localValue.value = v;
  emit('update:value', v);
  emit('update:modelValue', v);
  emit('change', v);
}

function onModeChange(v: any) {
  mode.value = v === 'external' ? 'external' : 'internal';
  if (mode.value === 'internal' && localValue.value && /^https?:\/\//i.test(localValue.value)) {
    setValue('');
  }
}

function onInput(v: string) {
  setValue(v);
  if (mode.value === 'external' && props.channel === 'mp' && v.trim()) {
    // 小程序站外仅作提示：运行时只识别 /pages/
  }
}

function openPicker() {
  if (!props.channel) {
    message.warning('请先选择广告位，以确定可跳转的端');
    return;
  }
  activeCat.value = categories.value[0]?.key || 'fixed';
  keyword.value = '';
  selectedHref.value = localValue.value || '';
  selectedLabel.value = '';
  pickerOpen.value = true;
  loadList();
}

function onCatChange(cat: LinkCategory) {
  activeCat.value = cat.key;
  keyword.value = '';
  page.value = 1;
  loadList();
}

async function loadList() {
  const cat = currentCat.value;
  if (!cat?.pick) {
    entityRows.value = [];
    total.value = 0;
    return;
  }
  loading.value = true;
  try {
    const kw = keyword.value.trim() || undefined;
    if (cat.pick === 'solution') {
      const data = await fetchSolutions({
        keyword: kw,
        status: 1,
        page: page.value,
        pageSize,
      });
      entityRows.value = (data.list || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        href: buildEntityLink(props.channel as AdLinkChannel, 'solution', r.id),
      }));
      total.value = data.total || 0;
    } else if (cat.pick === 'article') {
      const data = await fetchArticles({
        keyword: kw,
        status: 1,
        page: page.value,
        pageSize,
      });
      entityRows.value = (data.list || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        href: buildEntityLink(props.channel as AdLinkChannel, 'article', r.id),
      }));
      total.value = data.total || 0;
    } else if (cat.pick === 'device') {
      const data = await fetchDevices({
        keyword: kw,
        status: 1,
        page: page.value,
        pageSize,
      });
      entityRows.value = (data.list || []).map((r: any) => ({
        id: r.id,
        title: r.name,
        href: buildEntityLink(props.channel as AdLinkChannel, 'device', r.id),
      }));
      total.value = data.total || 0;
    } else if (cat.pick === 'cms') {
      const data = await fetchCmsPages({
        keyword: kw,
        status: 1,
        page: page.value,
        pageSize,
      });
      entityRows.value = (data.list || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        path: r.path,
        href: buildEntityLink(
          props.channel as AdLinkChannel,
          'cms',
          r.path || r.id,
        ),
      }));
      total.value = data.total || 0;
    }
  } finally {
    loading.value = false;
  }
}

function onRowClick(record: any) {
  selectedHref.value = record.href;
  selectedLabel.value = record.title;
}

function confirmPick() {
  if (!selectedHref.value) {
    message.warning('请先选择一项');
    return;
  }
  if (
    props.channel &&
    !isLinkCompatibleWithChannel(selectedHref.value, props.channel)
  ) {
    message.error(
      `${channelLabel.value}广告位只能跳转${channelLabel.value}页面`,
    );
    return;
  }
  setValue(selectedHref.value);
  mode.value = 'internal';
  pickerOpen.value = false;
}

function goSearch() {
  page.value = 1;
  loadList();
}

function onPageChange(p: number) {
  page.value = p;
  loadList();
}

const columns = [
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  {
    title: '链接',
    dataIndex: 'href',
    key: 'href',
    ellipsis: true,
    width: 280,
  },
];
</script>

<template>
  <div class="ad-link-field">
    <RadioGroup
      :value="mode"
      :disabled="disabled"
      button-style="solid"
      size="small"
      class="mb-2"
      @update:value="onModeChange"
    >
      <RadioButton value="internal">站内</RadioButton>
      <RadioButton value="external">站外</RadioButton>
    </RadioGroup>

    <Input.Group compact class="ad-link-input-group">
      <Input
        :value="localValue"
        :disabled="disabled"
        :placeholder="
          mode === 'external'
            ? channel === 'mp'
              ? '小程序请优先选站内页；外链小程序端无法直接打开'
              : '请输入 https:// 外链'
            : channel
              ? `选择或输入${channelLabel}站内路径`
              : '请先选择广告位'
        "
        class="ad-link-input"
        allow-clear
        @update:value="onInput"
      />
      <Button
        type="primary"
        ghost
        :disabled="pickerDisabled"
        @click="openPicker"
      >
        点击选择
      </Button>
    </Input.Group>

    <div v-if="channel" class="text-muted-foreground mt-1.5 text-xs">
      当前广告位属于
      <span class="font-medium text-foreground">{{ channelLabel }}</span>
      ：站内仅可选
      {{ channelLabel }}页面；站外可手动输入。
    </div>
    <div v-else class="text-muted-foreground mt-1.5 text-xs">
      请先选择广告位，以限制可选的官网 / 小程序页面范围。
    </div>

    <Modal
      v-model:open="pickerOpen"
      :title="`选择${channelLabel}站内链接`"
      width="860px"
      :footer="null"
      destroy-on-close
    >
      <div class="ad-link-picker">
        <aside class="ad-link-picker__nav">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            class="ad-link-picker__nav-item"
            :class="{ active: activeCat === cat.key }"
            @click="onCatChange(cat)"
          >
            {{ cat.label }}
          </button>
        </aside>
        <div class="ad-link-picker__main">
          <div class="mb-3 flex items-center gap-2">
            <InputSearch
              v-model:value="keyword"
              placeholder="请输入内容"
              allow-clear
              class="flex-1"
              @search="goSearch"
            />
            <Button type="primary" @click="confirmPick">确定选择</Button>
          </div>
          <div class="mb-2 text-sm text-red-500">
            当前选择的链接是：{{ selectedHref || '—' }}
            <span v-if="selectedLabel" class="text-muted-foreground">
              （{{ selectedLabel }}）
            </span>
          </div>
          <Table
            size="small"
            row-key="id"
            :loading="loading"
            :columns="columns"
            :data-source="tableData"
            :pagination="
              currentCat?.pick
                ? {
                    current: page,
                    pageSize,
                    total,
                    size: 'small',
                    onChange: onPageChange,
                  }
                : false
            "
            :row-class-name="
              (record: any) =>
                record.href === selectedHref ? 'ad-link-row-selected' : ''
            "
            :custom-row="
              (record: any) => ({
                onClick: () => onRowClick(record),
                style: { cursor: 'pointer' },
              })
            "
          />
        </div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.ad-link-input-group {
  display: flex;
  width: 100%;
}

.ad-link-input {
  flex: 1;
}

.ad-link-picker {
  display: flex;
  min-height: 420px;
  gap: 0;
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
  overflow: hidden;
}

.ad-link-picker__nav {
  width: 140px;
  flex-shrink: 0;
  background: hsl(var(--muted) / 40%);
  border-right: 1px solid hsl(var(--border));
  padding: 8px 0;
}

.ad-link-picker__nav-item {
  display: block;
  width: 100%;
  padding: 10px 16px;
  text-align: left;
  font-size: 13px;
  color: hsl(var(--foreground));
  background: transparent;
  border: 0;
  cursor: pointer;
}

.ad-link-picker__nav-item:hover {
  background: hsl(var(--accent) / 40%);
}

.ad-link-picker__nav-item.active {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
  font-weight: 600;
}

.ad-link-picker__main {
  flex: 1;
  padding: 12px 16px;
  min-width: 0;
}

:deep(.ad-link-row-selected) > td {
  background: hsl(var(--primary) / 8%) !important;
}
</style>
