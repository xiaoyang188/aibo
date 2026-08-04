<script lang="ts" setup>
import type { LeadItem } from '#/api';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenDrawer } from '@vben/common-ui';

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
  useContractFormSchema,
  useFollowFormSchema,
} from '../data';
import {
  DrawerBody,
  DrawerHint,
  DrawerMeta,
  DrawerSection,
  type DrawerMetaItem,
} from '../../modules/drawer';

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

const canConvert = computed(() => {
  const d = detail.value;
  if (!d || d.readOnly) return false;
  return d.followStatus !== 'contracted' && d.followStatus !== 'invalid';
});

const [FollowForm, followFormApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useFollowFormSchema(false),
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

async function reloadDetail(id: string) {
  const item = await fetchLead(id);
  detail.value = item;
  const locked =
    item.readOnly || item.followStatus === 'contracted';
  followFormApi.setState({
    schema: useFollowFormSchema(locked),
  });
  await followFormApi.setValues({
    salesName: item.salesName || '',
    followStatus:
      item.followStatus === 'contracted' ? 'following' : item.followStatus,
    followNote: item.followNote || '',
  });

  if (item.followStatus === 'contracted') {
    contractFile.value = item.contractUrl
      ? { url: item.contractUrl, key: item.contractKey || undefined, name: '合同文件' }
      : null;
  } else {
    const suggestRent = calcDevicesMonthlyRent(item.devices);
    await contractFormApi.setValues({
      signedAt: new Date().toISOString().slice(0, 10),
      monthlyRent: suggestRent || 0,
      leaseMonths: 24,
      contractNo: '',
    });
    contractFile.value = null;
  }

  drawerApi.setState({
    confirmText: locked ? '关闭' : '保存跟进',
    showCancelButton: !locked,
  });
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
    const { valid } = await followFormApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values = await followFormApi.getValues();
      await followLead(detail.value.id, {
        salesName: (values.salesName as string) || null,
        followStatus: values.followStatus as any,
        followNote: (values.followNote as string) || null,
      });
      message.success('跟进信息已保存');
      await drawerApi.close();
      emit('success');
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detail.value = undefined;
      contractFile.value = null;
      followFormApi.resetForm();
      contractFormApi.resetForm();
      return;
    }
    const data = drawerApi.getData<LeadItem>();
    if (!data?.id) return;
    drawerApi.lock();
    try {
      await reloadDetail(data.id);
    } finally {
      drawerApi.unlock();
    }
  },
});

async function onContractUpload(file: File) {
  const res = await uploadAdminFile(file, 'contract');
  contractFile.value = { url: res.url, key: res.key, name: file.name };
  message.success('合同已上传');
}

function beforeContractUpload(file: File) {
  void onContractUpload(file);
  return false;
}

async function handleSignContract() {
  if (!detail.value || !canConvert.value) return;
  const followValues = await followFormApi.getValues();
  const salesName = String(followValues.salesName || '').trim();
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
    // 先落库商务，再签约
    await followLead(detail.value.id, {
      salesName,
      followStatus: 'following',
      followNote: (followValues.followNote as string) || null,
    });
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
    detail.value = result;
    message.success(`已生成订单 ${result.orderCode || ''}`);
    emit('success');
    await reloadDetail(detail.value.id);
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
            {{ detail.createdAt }}
          </DescriptionsItem>
          <DescriptionsItem label="月打印量">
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
            <a
              :href="detail.contractUrl"
              class="text-primary text-sm"
              target="_blank"
              rel="noreferrer"
            >
              查看合同文件
            </a>
          </div>
          <div class="mt-3">
            <Button type="primary" @click="goOrders">前往订单列表</Button>
          </div>
        </DrawerSection>
      </template>

      <template v-else>
        <Divider class="!my-0" />
        <DrawerSection title="① 关联商务与跟进">
          <FollowForm />
        </DrawerSection>

        <DrawerSection v-if="canConvert" title="② 上传合同（签约转化）">
          <DrawerHint class="mb-3 !text-xs">
            上传已签合同后，线索变为「已签合同」，并自动生成正式订单（待装机）进入订单列表。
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
            <div v-if="contractFile" class="text-muted-foreground mt-2 text-xs">
              已上传：{{ contractFile.name }}
              <a
                :href="contractFile.url"
                class="text-primary ml-2"
                target="_blank"
                rel="noreferrer"
              >
                预览
              </a>
            </div>
          </div>
          <div class="mt-4">
            <Button
              :loading="converting"
              type="primary"
              @click="handleSignContract"
            >
              上传合同并转入订单
            </Button>
          </div>
        </DrawerSection>
      </template>
    </DrawerBody>
  </Drawer>
</template>
