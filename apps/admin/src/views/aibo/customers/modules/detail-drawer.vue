<script lang="ts" setup>
import type { CustomerItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { Button, Empty, Tag, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { fetchCustomer, updateCustomer } from '#/api';
import { optionalMobilePhone, phoneInputProps } from '#/utils/phone';

import {
  DrawerBody,
  DrawerList,
  DrawerListItem,
  DrawerMeta,
  DrawerSection,
  type DrawerMetaItem,
} from '../../modules/drawer';

const TYPE_COLOR: Record<string, string> = {
  contract: 'blue',
  mp_user: 'cyan',
};

const ORDER_STATUS_COLOR: Record<string, string> = {
  pending_install: 'warning',
  fulfilling: 'success',
  done: 'success',
  cancelled: 'default',
};

const emit = defineEmits<{ success: [] }>();

const detail = ref<CustomerItem>();
const saving = ref(false);

const title = computed(() =>
  detail.value ? `客户 · ${detail.value.name}` : '客户详情',
);

const metaItems = computed<DrawerMetaItem[]>(() => {
  const d = detail.value;
  if (!d) return [];
  return [
    {
      label: '客户类型',
      value: d.typeLabel,
      tag: true,
      color: TYPE_COLOR[d.type] || 'default',
    },
    {
      label: '关联订单',
      value: d.orderCount ?? d.orders?.length ?? 0,
      tabular: true,
    },
    {
      label: '最近活跃',
      value: d.lastActiveAt
        ? String(d.lastActiveAt).replace('T', ' ').slice(0, 19)
        : '—',
      span: 2,
      tabular: true,
    },
  ];
});

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      componentProps: { maxlength: 128 },
      fieldName: 'name',
      label: '客户名称',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'contactName',
      label: '联系人',
    },
    {
      component: 'Input',
      componentProps: phoneInputProps,
      fieldName: 'phone',
      label: '联系电话',
      rules: optionalMobilePhone(),
    },
    {
      component: 'Input',
      componentProps: { maxlength: 64 },
      fieldName: 'city',
      label: '城市',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

async function reload(id: string) {
  const item = await fetchCustomer(id);
  detail.value = item;
  await formApi.setValues({
    name: item.name,
    contactName: item.contactName || '',
    phone: item.phone || '',
    city: item.city || '',
  });
}

async function handleSave() {
  if (!detail.value?.id) return;
  const { valid } = await formApi.validate();
  if (!valid) return;
  saving.value = true;
  try {
    const values = await formApi.getValues();
    const item = await updateCustomer(detail.value.id, {
      name: String(values.name || '').trim(),
      contactName: String(values.contactName || '').trim() || null,
      phone: String(values.phone || '').trim() || null,
      city: String(values.city || '').trim() || null,
    });
    detail.value = item;
    message.success('客户资料已保存');
    emit('success');
  } finally {
    saving.value = false;
  }
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    await handleSave();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detail.value = undefined;
      formApi.resetForm();
      return;
    }
    const data = drawerApi.getData<CustomerItem>();
    if (!data?.id) return;
    drawerApi.lock();
    try {
      await reload(data.id);
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="title" resizable confirm-text="保存资料">
    <DrawerBody v-if="detail">
      <DrawerMeta :items="metaItems" />

      <DrawerSection title="客户资料">
        <Form />
      </DrawerSection>

      <DrawerSection title="关联订单" tight>
        <DrawerList v-if="detail.orders?.length">
          <DrawerListItem
            v-for="order in detail.orders"
            :key="order.id"
            :title="order.code"
            :subtitle="
              [
                order.deviceSummary,
                order.salesName,
                order.monthlyRent != null
                  ? `¥${Number(order.monthlyRent).toFixed(0)}/月`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')
            "
          >
            <template #action>
              <Tag
                class="!m-0"
                :color="ORDER_STATUS_COLOR[order.status] || 'default'"
              >
                {{ order.statusLabel }}
              </Tag>
            </template>
          </DrawerListItem>
        </DrawerList>
        <Empty
          v-else
          description="暂无关联订单"
          :image="Empty.PRESENTED_IMAGE_SIMPLE"
        />
      </DrawerSection>

      <div class="flex justify-end lg:hidden">
        <Button type="primary" :loading="saving" @click="handleSave">
          保存资料
        </Button>
      </div>
    </DrawerBody>
  </Drawer>
</template>
