<script lang="ts" setup>
import type { OrderItem } from '#/api';

import { computed, nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Popconfirm,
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
import ContractFilePreview from '../../modules/contract-file-preview.vue';
import { UPLOAD_SIZE, uploadHelp } from '../../modules/upload-size-hint';

const emit = defineEmits<{ success: [] }>();

const detail = ref<OrderItem>();
const focusProof = ref(false);
const submitting = ref(false);
const proofSectionRef = ref<HTMLElement | null>(null);
const proofFile = ref<{ key?: string; url: string; name: string } | null>(
  null,
);
const proofUploading = ref(false);

const title = computed(() =>
  detail.value ? `订单 ${detail.value.code}` : '订单详情',
);

const metaItems = computed<DrawerMetaItem[]>(() => {
  const d = detail.value;
  if (!d) return [];
  const items: DrawerMetaItem[] = [
    {
      label: '状态',
      value: d.statusLabel,
      tag: true,
      color: ORDER_STATUS_COLOR[d.status] || 'default',
    },
    { label: '客户', value: d.customerName || '—' },
  ];
  if (d.salesName) {
    items.push({ label: '商务', value: d.salesName });
  }
  if (d.monthlyRent != null) {
    items.push({
      label: '月租',
      value: `¥${Number(d.monthlyRent)}/月`,
      tabular: true,
    });
  }
  items.push({ label: '设备', value: d.deviceSummary || '—', span: 2 });
  return items;
});

/** 待装机且尚未关联商务 → 只做关联 */
const needBindSales = computed(() => {
  const d = detail.value;
  if (!d || d.status !== 'pending_install') return false;
  return !String(d.salesName || '').trim();
});

/** 待装机且已关联商务 → 上传装机凭证 */
const canUploadProof = computed(() => {
  const d = detail.value;
  if (!d || d.status !== 'pending_install') return false;
  return !!String(d.salesName || '').trim();
});

const isInstalled = computed(() => {
  const s = detail.value?.status;
  return s === 'fulfilling' || s === 'done';
});

const currentStepTitle = computed(() => {
  if (needBindSales.value) return '关联商务';
  if (canUploadProof.value) return '上传装机凭证';
  if (isInstalled.value) return '装机结果';
  return '';
});

const contactLine = computed(() => {
  const d = detail.value;
  if (!d) return '—';
  const name = d.customerContactName || d.customerName || '';
  const phone = d.customerPhone || '';
  if (name && phone) return `${name} · ${phone}`;
  return name || phone || '—';
});

const contractDisplayName = computed(() => {
  const d = detail.value;
  if (!d?.contractNo) return '合同附件';
  return `合同 ${d.contractNo}`;
});

const canCancel = computed(() => {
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

function confirmButtonText(item: OrderItem) {
  if (item.status === 'pending_install' && !String(item.salesName || '').trim()) {
    return '确认关联商务';
  }
  if (item.status === 'pending_install') {
    return '提交装机凭证';
  }
  return '关闭';
}

async function syncForms(item: OrderItem) {
  if (item.status !== 'pending_install') return;

  await nextTick();

  const qtyGuess =
    Number(String(item.deviceSummary || '').match(/×\s*(\d+)/)?.[1]) || 1;
  const installedAt = new Date().toISOString().slice(0, 10);

  if (!String(item.salesName || '').trim()) {
    await salesFormApi.setValues({ salesName: '' });
    return;
  }

  await proofFormApi.setValues({
    installQty: qtyGuess,
    installedAt,
  });
}

async function reloadDetail(id: string, seed?: OrderItem) {
  if (seed) {
    detail.value = seed;
    drawerApi.setState({
      confirmText: confirmButtonText(seed),
      showCancelButton: false,
    });
  }

  const item = await fetchOrder(id);
  detail.value = item;

  if (item.status === 'pending_install') {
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

  drawerApi.setState({
    confirmText: confirmButtonText(item),
    showCancelButton: false,
  });

  await syncForms(item);
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  resizeMinWidth: 480,
  async onConfirm() {
    if (!detail.value) return;

    if (needBindSales.value) {
      const { valid } = await salesFormApi.validate();
      if (!valid) return;
      drawerApi.lock();
      submitting.value = true;
      try {
        const values = await salesFormApi.getValues();
        await bindOrderSales(detail.value.id, String(values.salesName || ''));
        message.success('商务已关联，可上传装机凭证');
        emit('success');
        await drawerApi.close();
      } catch (err: any) {
        message.error(err?.message || '关联失败，请重试');
      } finally {
        submitting.value = false;
        drawerApi.unlock();
      }
      return;
    }

    if (canUploadProof.value) {
      if (proofUploading.value) {
        message.warning('凭证文件正在上传，请稍候');
        return;
      }
      if (!String(detail.value.salesName || '').trim()) {
        message.warning('请先关联商务人员');
        return;
      }
      if (!proofFile.value?.url) {
        message.warning('请先上传装机凭证文件');
        return;
      }
      const { valid } = await proofFormApi.validate();
      if (!valid) return;

      drawerApi.lock();
      submitting.value = true;
      try {
        const values = await proofFormApi.getValues();
        await submitOrderProof(detail.value.id, {
          proofUrl: proofFile.value.url,
          proofKey: proofFile.value.key,
          installQty: Number(values.installQty) || 1,
          installedAt: String(values.installedAt || ''),
        });
        message.success('凭证已提交，订单已装机');
        emit('success');
        await drawerApi.close();
      } catch (err: any) {
        message.error(err?.message || '提交失败，请重试');
      } finally {
        submitting.value = false;
        drawerApi.unlock();
      }
      return;
    }

    await drawerApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detail.value = undefined;
      focusProof.value = false;
      proofFile.value = null;
      proofUploading.value = false;
      salesFormApi.resetForm();
      proofFormApi.resetForm();
      drawerApi.setState({ submitting: false });
      return;
    }
    const data = drawerApi.getData<OrderItem & { focusProof?: boolean }>();
    if (!data?.id) return;
    focusProof.value = !!data.focusProof;
    detail.value = data;
    drawerApi.setState({
      confirmText: confirmButtonText(data),
      showCancelButton: false,
    });
    try {
      await reloadDetail(data.id, data);
      if (focusProof.value && canUploadProof.value) {
        await nextTick();
        proofSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err: any) {
      message.error(err?.message || '加载订单详情失败');
    }
  },
});

function beforeProofUpload(file: File) {
  void uploadProofFile(file);
  return false;
}

async function uploadProofFile(file: File) {
  proofUploading.value = true;
  try {
    const res = await uploadAdminFile(file, 'install-proof');
    proofFile.value = { url: res.url, key: res.key, name: file.name };
    message.success('凭证已上传');
  } catch (err: any) {
    message.error(err?.message || '凭证上传失败，请重试');
  } finally {
    proofUploading.value = false;
  }
  return false;
}

async function handleCancel() {
  if (!detail.value || !canCancel.value) return;
  submitting.value = true;
  drawerApi.lock();
  try {
    await setOrderStatus(detail.value.id, 'cancelled');
    message.success('订单已取消');
    emit('success');
    await reloadDetail(detail.value.id);
  } catch (err: any) {
    message.error(err?.message || '取消失败，请重试');
  } finally {
    submitting.value = false;
    drawerApi.unlock();
  }
}
</script>

<template>
  <Drawer :title="title" resizable>
    <DrawerBody v-if="detail" gap="6" class="order-detail-drawer">
      <div class="order-summary-card">
        <DrawerMeta :items="metaItems" />
      </div>

      <DrawerSection title="订单信息" tight>
        <Descriptions :column="2" bordered size="small" class="order-desc">
          <DescriptionsItem label="签约日">
            {{ detail.signedAt ? String(detail.signedAt).slice(0, 10) : '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="合同编号">
            {{ detail.contractNo || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="来源线索">
            <span class="font-mono">{{ detail.leadCode || '—' }}</span>
          </DescriptionsItem>
          <DescriptionsItem label="创建方式">
            {{ detail.createSourceLabel || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="联系人">
            {{ contactLine }}
          </DescriptionsItem>
          <DescriptionsItem label="城市">
            {{ detail.customerCity || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="租期">
            {{ detail.leaseMonths ? `${detail.leaseMonths} 个月` : '—' }}
          </DescriptionsItem>
        </Descriptions>

        <div v-if="detail.contractUrl" class="order-contract-row">
          <ContractFilePreview
            :url="detail.contractUrl"
            :file-key="detail.contractKey"
            :name="contractDisplayName"
            label="合同文件"
            compact
          />
        </div>
      </DrawerSection>

      <!-- 待装机：关联商务 -->
      <DrawerSection v-if="needBindSales">
        <template #title>
          <div class="order-step-head">
            <span class="order-step-badge">当前步骤</span>
            <span>关联商务</span>
          </div>
        </template>
        <div class="order-action-panel">
          <DrawerHint class="!mb-4 !text-xs">
            选择负责装机跟进的商务，关联后即可上传装机凭证。
          </DrawerHint>
          <SalesForm />
        </div>
      </DrawerSection>

      <!-- 待装机：上传凭证 -->
      <DrawerSection v-else-if="canUploadProof">
        <template #title>
          <div class="order-step-head">
            <span class="order-step-badge">当前步骤</span>
            <span>{{ currentStepTitle }}</span>
          </div>
        </template>
        <div ref="proofSectionRef" class="order-action-panel">
          <DrawerHint class="!mb-4 !text-xs">
            负责商务：<strong class="text-foreground font-medium">{{ detail.salesName }}</strong>。上传凭证并提交后，订单将变为「已装机」。
          </DrawerHint>

          <ProofForm />

          <div class="order-proof-upload">
            <ContractFilePreview
              v-if="proofFile"
              :url="proofFile.url"
              :file-key="proofFile.key"
              :name="proofFile.name"
              label="已上传凭证"
              compact
            />

            <Upload
              :show-upload-list="false"
              accept="image/*,.pdf"
              :before-upload="beforeProofUpload"
            >
              <button
                v-if="!proofFile"
                type="button"
                class="order-upload-trigger"
                :class="{ 'is-busy': proofUploading }"
                :disabled="proofUploading"
              >
                <span class="order-upload-title">
                  {{ proofUploading ? '正在上传…' : '点击上传凭证' }}
                </span>
                <span class="order-upload-hint">
                  支持 PDF、JPG、PNG，单文件；{{
                    uploadHelp('图片', UPLOAD_SIZE.DOCUMENT_IMAGE)
                  }}
                </span>
              </button>
              <Button
                v-else
                :loading="proofUploading"
                type="link"
                class="!px-0"
              >
                更换凭证文件
              </Button>
            </Upload>
          </div>
        </div>
      </DrawerSection>

      <!-- 已装机 / 已完成 -->
      <DrawerSection v-else-if="isInstalled" title="装机结果">
        <Descriptions :column="2" bordered size="small" class="order-desc">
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
        <div v-if="detail.installProofUrl" class="order-contract-row">
          <ContractFilePreview
            :url="detail.installProofUrl"
            :file-key="detail.installProofKey"
            name="装机凭证"
            label="装机凭证"
            compact
          />
        </div>
      </DrawerSection>
    </DrawerBody>

    <template v-if="canCancel" #prepend-footer>
      <div class="mr-auto">
        <Popconfirm
          title="确定取消该订单？"
          description="取消后不可恢复，请谨慎操作。"
          ok-text="确定取消"
          cancel-text="返回"
          ok-type="danger"
          @confirm="handleCancel"
        >
          <Button danger type="text" :disabled="submitting" class="!px-2">
            取消订单
          </Button>
        </Popconfirm>
      </div>
    </template>
  </Drawer>
</template>

<style scoped>
.order-summary-card {
  padding: 12px 14px;
  background: hsl(var(--accent) / 0.28);
  border: 1px solid hsl(var(--border));
  border-radius: 10px;
}

.order-desc :deep(.ant-descriptions-item-label) {
  width: 88px;
  color: hsl(var(--muted-foreground));
}

.order-contract-row {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed hsl(var(--border));
}

.order-step-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-step-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.4;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 0.1);
  border-radius: 999px;
}

.order-action-panel {
  padding: 14px 16px;
  background: hsl(var(--background));
  border: 1px solid hsl(var(--border));
  border-radius: 10px;
}

.order-proof-upload {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 4px;
}

.order-upload-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  min-height: 88px;
  padding: 16px;
  text-align: center;
  cursor: pointer;
  background: hsl(var(--accent) / 0.18);
  border: 1px dashed hsl(var(--border));
  border-radius: 10px;
  transition:
    border-color 0.15s,
    background 0.15s;
}

.order-upload-trigger:hover:not(:disabled) {
  background: hsl(var(--accent) / 0.32);
  border-color: hsl(var(--primary) / 0.45);
}

.order-upload-trigger.is-busy,
.order-upload-trigger:disabled {
  cursor: wait;
  opacity: 0.72;
}

.order-upload-title {
  font-size: 14px;
  font-weight: 500;
  color: hsl(var(--foreground));
}

.order-upload-hint {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
}

.order-detail-drawer :deep(.ant-form-item) {
  margin-bottom: 14px;
}
</style>
