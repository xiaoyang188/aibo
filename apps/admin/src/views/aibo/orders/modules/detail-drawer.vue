<script lang="ts" setup>
import type { OrderItem } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Divider,
  Upload,
  message,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  bindOrderSales,
  fetchOrder,
  setOrderStatus,
  submitOrderProof,
  uploadAdminFile,
} from '#/api';

import {
  ORDER_STATUS_COLOR,
  useProofFormSchema,
  useSalesFormSchema,
} from '../data';
import {
  DrawerBody,
  DrawerHint,
  DrawerMeta,
  DrawerSection,
  type DrawerMetaItem,
} from '../../modules/drawer';

const emit = defineEmits<{ success: [] }>();

const detail = ref<OrderItem>();
const focusProof = ref(false);
const submitting = ref(false);
const proofFile = ref<{ key?: string; url: string; name: string } | null>(
  null,
);

const title = computed(() =>
  detail.value ? `订单 ${detail.value.code}` : '订单详情',
);

const metaItems = computed<DrawerMetaItem[]>(() => {
  const d = detail.value;
  if (!d) return [];
  return [
    {
      label: '状态',
      value: d.statusLabel,
      tag: true,
      color: ORDER_STATUS_COLOR[d.status] || 'default',
    },
    { label: '客户', value: d.customerName || '—' },
    { label: '设备', value: d.deviceSummary || '—', span: 2 },
  ];
});

const canProof = computed(
  () => detail.value?.status === 'pending_install',
);

const canBindSales = computed(() => {
  const s = detail.value?.status;
  return s === 'pending_install' || s === 'fulfilling';
});

const [SalesForm, salesFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useSalesFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [ProofForm, proofFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useProofFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

async function reloadDetail(id: string) {
  const item = await fetchOrder(id);
  detail.value = item;
  await salesFormApi.setValues({ salesName: item.salesName || '' });

  if (item.status === 'pending_install') {
    const qtyGuess =
      Number(String(item.deviceSummary || '').match(/×\s*(\d+)/)?.[1]) || 1;
    await proofFormApi.setValues({
      installQty: qtyGuess,
      installedAt: new Date().toISOString().slice(0, 10),
    });
    proofFile.value = null;
  } else {
    proofFile.value = item.installProofUrl
      ? {
          url: item.installProofUrl,
          key: item.installProofKey || undefined,
          name: '装机凭证',
        }
      : null;
  }
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    await drawerApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detail.value = undefined;
      focusProof.value = false;
      proofFile.value = null;
      salesFormApi.resetForm();
      proofFormApi.resetForm();
      return;
    }
    const data = drawerApi.getData<OrderItem & { focusProof?: boolean }>();
    if (!data?.id) return;
    focusProof.value = !!data.focusProof;
    drawerApi.lock();
    try {
      await reloadDetail(data.id);
    } finally {
      drawerApi.unlock();
    }
  },
});

async function handleBindSales() {
  if (!detail.value || !canBindSales.value) return;
  const { valid } = await salesFormApi.validate();
  if (!valid) return;
  submitting.value = true;
  drawerApi.lock();
  try {
    const values = await salesFormApi.getValues();
    const result = await bindOrderSales(
      detail.value.id,
      String(values.salesName || ''),
    );
    detail.value = result;
    message.success('商务已关联');
    emit('success');
  } finally {
    submitting.value = false;
    drawerApi.unlock();
  }
}

function beforeProofUpload(file: File) {
  void (async () => {
    const res = await uploadAdminFile(file, 'install-proof');
    proofFile.value = { url: res.url, key: res.key, name: file.name };
    message.success('凭证已上传');
  })();
  return false;
}

async function handleSubmitProof() {
  if (!detail.value || !canProof.value) return;
  if (!detail.value.salesName) {
    message.warning('请先关联商务人员');
    return;
  }
  if (!proofFile.value?.url) {
    message.warning('请先上传装机凭证文件');
    return;
  }
  const { valid } = await proofFormApi.validate();
  if (!valid) return;

  submitting.value = true;
  drawerApi.lock();
  try {
    const values = await proofFormApi.getValues();
    const result = await submitOrderProof(detail.value.id, {
      proofUrl: proofFile.value.url,
      proofKey: proofFile.value.key,
      installQty: Number(values.installQty) || 1,
      installedAt: String(values.installedAt || ''),
    });
    detail.value = result;
    message.success('凭证已提交，订单已装机');
    emit('success');
    await reloadDetail(detail.value.id);
  } finally {
    submitting.value = false;
    drawerApi.unlock();
  }
}

async function handleCancel() {
  if (!detail.value) return;
  if (detail.value.status === 'cancelled' || detail.value.status === 'done') {
    return;
  }
  submitting.value = true;
  drawerApi.lock();
  try {
    const result = await setOrderStatus(detail.value.id, 'cancelled');
    detail.value = result;
    message.success('订单已取消');
    emit('success');
  } finally {
    submitting.value = false;
    drawerApi.unlock();
  }
}
</script>

<template>
  <Drawer :title="title" resizable confirm-text="关闭" :show-cancel-button="false">
    <DrawerBody v-if="detail" gap="6">
      <DrawerMeta :items="metaItems" />

      <DrawerSection title="订单来源">
        <Descriptions :column="2" bordered size="small">
          <DescriptionsItem label="创建方式">
            {{ detail.createSourceLabel || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="来源线索">
            <span class="font-mono">{{ detail.leadCode || '—' }}</span>
          </DescriptionsItem>
          <DescriptionsItem label="签约日">
            {{
              detail.signedAt ? String(detail.signedAt).slice(0, 10) : '—'
            }}
          </DescriptionsItem>
          <DescriptionsItem label="合同编号">
            {{ detail.contractNo || '—' }}
          </DescriptionsItem>
        </Descriptions>
      </DrawerSection>

      <DrawerSection title="客户与设备">
        <Descriptions :column="2" bordered size="small">
          <DescriptionsItem label="客户">
            {{ detail.customerName }}
          </DescriptionsItem>
          <DescriptionsItem label="联系人">
            {{ detail.customerContactName || '—' }}
            <span v-if="detail.customerPhone">
              · {{ detail.customerPhone }}
            </span>
          </DescriptionsItem>
          <DescriptionsItem label="城市">
            {{ detail.customerCity || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="设备">
            {{ detail.deviceSummary }}
          </DescriptionsItem>
          <DescriptionsItem label="月租">
            <span v-if="detail.monthlyRent != null" class="tabular-nums">
              ¥{{ detail.monthlyRent }}/月
            </span>
            <span v-else>—</span>
          </DescriptionsItem>
          <DescriptionsItem label="租期">
            {{ detail.leaseMonths ? `${detail.leaseMonths} 个月` : '—' }}
          </DescriptionsItem>
        </Descriptions>
        <div v-if="detail.contractUrl" class="mt-3">
          <a
            :href="detail.contractUrl"
            class="text-primary text-sm"
            target="_blank"
            rel="noreferrer"
          >
            查看合同文件
          </a>
        </div>
      </DrawerSection>

      <Divider class="!my-0" />

      <DrawerSection title="关联商务">
        <DrawerHint class="mb-3 !text-xs">
          商务人员须先在「商务列表」录入，此处选择关联到本订单。
        </DrawerHint>
        <SalesForm />
        <div v-if="canBindSales" class="mt-3">
          <Button :loading="submitting" type="primary" @click="handleBindSales">
            确认关联商务
          </Button>
        </div>
        <div v-else class="text-muted-foreground mt-2 text-xs">
          当前商务：{{ detail.salesName || '—' }}
        </div>
      </DrawerSection>

      <DrawerSection title="装机凭证">
        <template v-if="detail.status === 'fulfilling' || detail.status === 'done'">
          <Descriptions :column="2" bordered size="small">
            <DescriptionsItem label="装机数量">
              {{ detail.installQty ?? '—' }}
            </DescriptionsItem>
            <DescriptionsItem label="装机日期">
              {{
                detail.installedAt
                  ? String(detail.installedAt).slice(0, 10)
                  : '—'
              }}
            </DescriptionsItem>
          </Descriptions>
          <div v-if="detail.installProofUrl" class="mt-3">
            <a
              :href="detail.installProofUrl"
              class="text-primary text-sm"
              target="_blank"
              rel="noreferrer"
            >
              查看装机凭证
            </a>
          </div>
        </template>

        <template v-else-if="canProof">
          <DrawerHint class="mb-3 !text-xs">
            上传装机凭证后，订单变为「已装机」，用户可在「我的订单」查看凭证。
          </DrawerHint>
          <ProofForm />
          <div class="mt-3">
            <Upload
              :show-upload-list="false"
              accept="image/*,.pdf"
              :before-upload="beforeProofUpload"
            >
              <Button>上传凭证（PDF / 图片）</Button>
            </Upload>
            <div v-if="proofFile" class="text-muted-foreground mt-2 text-xs">
              已上传：{{ proofFile.name }}
              <a
                :href="proofFile.url"
                class="text-primary ml-2"
                target="_blank"
                rel="noreferrer"
              >
                预览
              </a>
            </div>
          </div>
          <div class="mt-4 flex flex-wrap gap-2">
            <Button
              :loading="submitting"
              type="primary"
              @click="handleSubmitProof"
            >
              提交凭证并标记已装机
            </Button>
          </div>
        </template>

        <template v-else>
          <p class="text-muted-foreground text-xs">当前状态不可上传装机凭证。</p>
        </template>
      </DrawerSection>

      <div
        v-if="detail.status === 'pending_install' || detail.status === 'fulfilling'"
        class="border-border border-t pt-1"
      >
        <Button :loading="submitting" danger @click="handleCancel">
          取消订单
        </Button>
      </div>
    </DrawerBody>
  </Drawer>
</template>
