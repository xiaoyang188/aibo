<script lang="ts" setup>
import type { LeadItem } from '#/api';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenDrawer } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Divider,
  Table,
  Upload,
  message,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  fetchLead,
  followLead,
  signLeadContract,
  uploadAdminFile,
} from '#/api';

import {
  LEAD_STATUS_COLOR,
  calcDevicesMonthlyRent,
  useAssignSalesFormSchema,
  useContractFormSchema,
  useFollowingFormSchema,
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
const router = useRouter();

const detail = ref<LeadItem>();
const converting = ref(false);
const contractFile = ref<{ key?: string; url: string; name: string } | null>(
  null,
);

const title = computed(() => {
  if (!detail.value) return '线索详情';
  if (detail.value.readOnly) return `查看线索 ${detail.value.code}`;
  if (detail.value.followStatus === 'contracted') {
    return `已转化 ${detail.value.code}`;
  }
  return `跟进线索 ${detail.value.code}`;
});

const metaItems = computed<DrawerMetaItem[]>(() => {
  const d = detail.value;
  if (!d) return [];
  const items: DrawerMetaItem[] = [
    {
      label: '状态',
      value: d.followStatusLabel,
      tag: true,
      color: LEAD_STATUS_COLOR[d.followStatus] || 'default',
    },
  ];
  if (d.readOnly) {
    items.push({ label: '权限', value: '仅查看', tag: true });
  }
  items.push(
    { label: '称呼', value: d.contactName || '—' },
    { label: '联系方式', value: d.phone || '—' },
    { label: '城市', value: d.city || '—', span: 2 },
  );
  return items;
});

/** 待跟进：只做关联商务 */
const isPendingStep = computed(
  () =>
    !!detail.value &&
    !detail.value.readOnly &&
    detail.value.followStatus === 'pending',
);

/** 跟进中：可上传合同 */
const isFollowingStep = computed(
  () =>
    !!detail.value &&
    !detail.value.readOnly &&
    detail.value.followStatus === 'following',
);

const createdAtText = computed(() => {
  const raw = detail.value?.createdAt;
  if (!raw) return '—';
  try {
    return formatDateTime(raw);
  } catch {
    return String(raw).replace('T', ' ').slice(0, 19);
  }
});

const [AssignForm, assignFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useAssignSalesFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [FollowForm, followFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useFollowingFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [ContractForm, contractFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useContractFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

const deviceColumns = [
  { title: '机型', dataIndex: 'name', key: 'name' },
  { title: '数量', dataIndex: 'qty', key: 'qty', width: 80 },
  {
    title: '参考月租',
    dataIndex: 'monthlyRent',
    key: 'monthlyRent',
    width: 120,
  },
];

function confirmButtonText(item: LeadItem) {
  if (item.readOnly || item.followStatus === 'contracted') return '关闭';
  if (item.followStatus === 'pending') return '确认关联并开始跟进';
  if (item.followStatus === 'following') return '上传合同并转入订单';
  if (item.followStatus === 'invalid') return '保存';
  return '保存跟进';
}

async function saveFollowInfo() {
  if (!detail.value) return false;
  const { valid } = await followFormApi.validate();
  if (!valid) return false;
  const values = await followFormApi.getValues();
  const salesName = String(values.salesName || '').trim();
  if (!salesName) {
    message.warning('请选择商务人员');
    return false;
  }
  await followLead(detail.value.id, {
    salesName,
    followStatus: values.followStatus as LeadItem['followStatus'],
    followNote: (values.followNote as string) || null,
  });
  return true;
}

async function handleSaveFollow() {
  if (!detail.value) return;
  drawerApi.lock();
  try {
    const ok = await saveFollowInfo();
    if (!ok) return;
    message.success('跟进信息已保存');
    emit('success');
    const values = await followFormApi.getValues();
    if (values.followStatus === 'invalid') {
      await drawerApi.close();
      return;
    }
    const item = await reloadDetail(detail.value.id);
    await hydrateFollowForms(item);
  } catch (err: any) {
    message.error(err?.message || '保存失败，请重试');
  } finally {
    drawerApi.unlock();
  }
}

async function hydrateFollowForms(item: LeadItem) {
  if (item.followStatus === 'pending') {
    await assignFormApi.setValues({
      salesName: item.salesName || '',
      followNote: item.followNote || '',
    });
    contractFile.value = null;
    return;
  }
  await followFormApi.setValues({
    salesName: item.salesName || '',
    followStatus: item.followStatus === 'invalid' ? 'invalid' : 'following',
    followNote: item.followNote || '',
  });
  if (item.followStatus === 'following') {
    const suggestRent = calcDevicesMonthlyRent(item.devices);
    await contractFormApi.setValues({
      signedAt: new Date().toISOString().slice(0, 10),
      monthlyRent: suggestRent || 0,
      leaseMonths: 24,
      contractNo: '',
    });
    contractFile.value = null;
  }
}

async function reloadDetail(id: string) {
  const item = await fetchLead(id);
  detail.value = item;
  const locked = item.readOnly || item.followStatus === 'contracted';

  if (item.followStatus === 'contracted') {
    contractFile.value = item.contractUrl
      ? {
          url: item.contractUrl,
          key: item.contractKey || undefined,
          name: '合同文件',
        }
      : null;
  } else {
    contractFile.value = null;
  }

  drawerApi.setState({
    confirmText: confirmButtonText(item),
    showCancelButton: !locked,
  });
  return item;
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  resizeMinWidth: 480,
  async onConfirm() {
    if (!detail.value) return;
    if (detail.value.readOnly || detail.value.followStatus === 'contracted') {
      await drawerApi.close();
      return;
    }

    // 步骤一：关联商务 → 自动变为跟进中
    if (detail.value.followStatus === 'pending') {
      const { valid } = await assignFormApi.validate();
      if (!valid) return;
      drawerApi.lock();
      try {
        const values = await assignFormApi.getValues();
        const salesName = String(values.salesName || '').trim();
        if (!salesName) {
          message.warning('请选择商务人员');
          return;
        }
        await followLead(detail.value.id, {
          salesName,
          followStatus: 'following',
          followNote: (values.followNote as string) || null,
        });
        message.success('已关联商务，进入跟进中');
        emit('success');
        await drawerApi.close();
      } catch (err: any) {
        message.error(err?.message || '关联失败，请重试');
      } finally {
        drawerApi.unlock();
      }
      return;
    }

    // 步骤二：跟进中 → 底部主按钮「上传合同并转入订单」
    if (detail.value.followStatus === 'following') {
      await handleSignContract();
      return;
    }

    // 无效线索等：保存跟进
    drawerApi.lock();
    try {
      const ok = await saveFollowInfo();
      if (!ok) return;
      message.success('跟进信息已保存');
      await drawerApi.close();
      emit('success');
    } catch (err: any) {
      message.error(err?.message || '保存失败，请重试');
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detail.value = undefined;
      contractFile.value = null;
      assignFormApi.resetForm();
      followFormApi.resetForm();
      contractFormApi.resetForm();
      return;
    }
    const data = drawerApi.getData<LeadItem>();
    if (!data?.id) return;
    drawerApi.lock();
    try {
      const item = await reloadDetail(data.id);
      drawerApi.unlock();
      if (item && !item.readOnly && item.followStatus !== 'contracted') {
        try {
          await hydrateFollowForms(item);
        } catch {
          /* 商务下拉失败不挡住详情 */
        }
      }
    } catch (err: any) {
      message.error(err?.message || '加载线索详情失败');
      drawerApi.unlock();
    }
  },
});

async function onContractUpload(file: File) {
  try {
    const res = await uploadAdminFile(file, 'contract');
    contractFile.value = { url: res.url, key: res.key, name: file.name };
    message.success('合同已上传');
  } catch (err: any) {
    message.error(err?.message || '合同上传失败，请重试');
  }
}

function beforeContractUpload(file: File) {
  void onContractUpload(file);
  return false;
}

async function handleSignContract() {
  if (!detail.value || !isFollowingStep.value) return;
  const followValues = await followFormApi.getValues();
  const salesName = String(
    followValues.salesName || detail.value.salesName || '',
  ).trim();
  if (!salesName) {
    message.warning('请先关联商务人员');
    return;
  }
  if (!contractFile.value?.url) {
    message.warning('请先上传已签合同文件');
    return;
  }
  const { valid } = await contractFormApi.validate();
  if (!valid) return;

  converting.value = true;
  drawerApi.lock();
  try {
    if (
      detail.value.followStatus !== 'following' ||
      detail.value.salesName !== salesName ||
      (followValues.followNote as string) !== (detail.value.followNote || '')
    ) {
      await followLead(detail.value.id, {
        salesName,
        followStatus: 'following',
        followNote: (followValues.followNote as string) || null,
      });
    }
    const values = await contractFormApi.getValues();
    const result = await signLeadContract(detail.value.id, {
      salesName,
      contractUrl: contractFile.value.url,
      contractKey: contractFile.value.key,
      contractNo: (values.contractNo as string) || undefined,
      signedAt: String(values.signedAt || ''),
      monthlyRent: Number(values.monthlyRent) || 0,
      leaseMonths: Number(values.leaseMonths) || 24,
    });
    message.success(`已生成订单 ${result.orderCode || ''}`);
    emit('success');
    await drawerApi.close();
  } catch (err: any) {
    message.error(err?.message || '签约转化失败，请重试');
  } finally {
    converting.value = false;
    drawerApi.unlock();
  }
}

function goOrders() {
  drawerApi.close();
  router.push('/lease/orders');
}
</script>

<template>
  <Drawer :title="title" resizable>
    <DrawerBody v-if="detail" gap="6">
      <DrawerMeta :items="metaItems" />

      <DrawerSection title="意向信息">
        <Descriptions :column="2" bordered size="small">
          <DescriptionsItem label="来源">
            {{ detail.sourceLabel }}
          </DescriptionsItem>
          <DescriptionsItem label="留资时间">
            {{ createdAtText }}
          </DescriptionsItem>
          <DescriptionsItem label="月打印量" :span="2">
            {{ detail.monthlyVolume || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="行业及需求" :span="2">
            {{ detail.industryNeed || '—' }}
          </DescriptionsItem>
        </Descriptions>
      </DrawerSection>

      <DrawerSection v-if="detail.devices?.length" title="意向设备清单">
        <Table
          :columns="deviceColumns"
          :data-source="detail.devices"
          :pagination="false"
          row-key="name"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'monthlyRent'">
              <span v-if="record.monthlyRent != null" class="tabular-nums">
                ¥{{ record.monthlyRent }}/台/月
              </span>
              <span v-else>—</span>
            </template>
          </template>
        </Table>
        <div class="text-muted-foreground mt-2 text-xs">
          参考月租合计
          <span class="text-foreground font-medium tabular-nums">
            ¥{{ calcDevicesMonthlyRent(detail.devices) }}
          </span>
          /月 · 最终以签约合同为准
        </div>
      </DrawerSection>

      <!-- 已签合同：转化结果 -->
      <template v-if="detail.followStatus === 'contracted'">
        <Divider class="!my-0" />
        <DrawerSection title="转化结果">
          <Descriptions :column="2" bordered size="small">
            <DescriptionsItem label="线索状态">已签合同</DescriptionsItem>
            <DescriptionsItem label="关联订单">
              <span class="font-mono">{{
                detail.orderCode || detail.orderId
              }}</span>
            </DescriptionsItem>
            <DescriptionsItem label="订单状态">
              {{ detail.orderStatusLabel || '待装机' }}
            </DescriptionsItem>
            <DescriptionsItem label="合同编号">
              {{ detail.contractNo || '—' }}
            </DescriptionsItem>
            <DescriptionsItem label="确认月租">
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
            <ContractFilePreview
              :url="detail.contractUrl"
              :file-key="detail.contractKey"
              label="合同文件"
            />
          </div>
          <div class="mt-3">
            <Button type="primary" @click="goOrders">前往订单列表</Button>
          </div>
        </DrawerSection>
      </template>

      <!-- 步骤一：待跟进 → 只关联商务 -->
      <template v-else-if="isPendingStep">
        <Divider class="!my-0" />
        <DrawerSection title="① 关联商务">
          <DrawerHint class="mb-3 !text-xs">
            选择负责跟进的商务后，线索将自动变为「跟进中」，随后可上传合同转入订单。
          </DrawerHint>
          <AssignForm />
        </DrawerSection>
      </template>

      <!-- 步骤二：跟进中 → 跟进备注 + 上传合同 -->
      <template v-else-if="isFollowingStep">
        <Divider class="!my-0" />
        <DrawerSection title="① 跟进信息">
          <DrawerHint class="mb-3 !text-xs">
            可更换商务、更新备注或标记无效。修改后请先点「保存跟进」，与下方签约转化互不影响。
          </DrawerHint>
          <FollowForm />
          <div class="mt-3">
            <Button type="primary" ghost @click="handleSaveFollow">
              保存跟进
            </Button>
          </div>
        </DrawerSection>

        <DrawerSection title="② 上传合同（签约转化）">
          <DrawerHint class="mb-3 !text-xs">
            填写合同信息并上传附件后，点击底部「上传合同并转入订单」完成转化。
            {{ uploadHelp('支持 PDF / 图片', UPLOAD_SIZE.DOCUMENT_IMAGE) }}
          </DrawerHint>
          <ContractForm />
          <div class="mt-3">
            <Upload
              :show-upload-list="false"
              accept="image/*,.pdf"
              :before-upload="beforeContractUpload"
            >
              <Button>上传合同（PDF / 图片）</Button>
            </Upload>
            <div v-if="contractFile" class="mt-3">
              <ContractFilePreview
                :url="contractFile.url"
                :file-key="contractFile.key"
                :name="contractFile.name"
                label="已上传合同"
              />
            </div>
          </div>
        </DrawerSection>
      </template>

      <!-- 无效线索等：仅跟进信息 -->
      <template v-else-if="!detail.readOnly">
        <Divider class="!my-0" />
        <DrawerSection title="跟进信息">
          <FollowForm />
        </DrawerSection>
      </template>
    </DrawerBody>
  </Drawer>
</template>
