<script lang="ts" setup>
import type { CustomerItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Divider,
  Empty,
  Tag,
  message,
} from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { fetchCustomer, updateCustomer } from '#/api';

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

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'name',
      label: '客户名称',
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'contactName',
      label: '联系人',
    },
    {
      component: 'Input',
      fieldName: 'phone',
      label: '联系电话',
      rules: z
        .string()
        .optional()
        .refine((v) => !v || /^1\d{10}$/.test(v), {
          message: '请输入正确手机号',
        }),
    },
    {
      component: 'Input',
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
    <template v-if="detail">
      <Descriptions :column="1" size="small" bordered class="mb-4">
        <DescriptionsItem label="客户类型">
          <Tag :color="TYPE_COLOR[detail.type] || 'default'">
            {{ detail.typeLabel }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="关联订单">
          {{ detail.orderCount ?? detail.orders?.length ?? 0 }}
        </DescriptionsItem>
        <DescriptionsItem label="最近活跃">
          {{
            detail.lastActiveAt
              ? String(detail.lastActiveAt).replace('T', ' ').slice(0, 19)
              : '—'
          }}
        </DescriptionsItem>
      </Descriptions>

      <Form />

      <Divider>关联订单</Divider>
      <div v-if="detail.orders?.length" class="space-y-2">
        <div
          v-for="order in detail.orders"
          :key="order.id"
          class="border-border flex items-start justify-between gap-3 rounded border px-3 py-2 text-sm"
        >
          <div>
            <div class="font-medium">{{ order.code }}</div>
            <div class="text-muted-foreground mt-1">
              {{ order.deviceSummary }}
              <span v-if="order.salesName"> · {{ order.salesName }}</span>
              <span v-if="order.monthlyRent != null">
                · ¥{{ Number(order.monthlyRent).toFixed(0) }}/月
              </span>
            </div>
          </div>
          <Tag :color="ORDER_STATUS_COLOR[order.status] || 'default'">
            {{ order.statusLabel }}
          </Tag>
        </div>
      </div>
      <Empty v-else description="暂无关联订单" :image="Empty.PRESENTED_IMAGE_SIMPLE" />

      <div class="mt-4 flex justify-end lg:hidden">
        <Button type="primary" :loading="saving" @click="handleSave">
          保存资料
        </Button>
      </div>
    </template>
  </Drawer>
</template>
