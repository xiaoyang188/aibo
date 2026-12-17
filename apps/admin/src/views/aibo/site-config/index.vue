<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Card, message, Upload } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  fetchSiteConfig,
  saveSiteConfig,
  uploadAdminFile,
} from '#/api';

import { UPLOAD_SIZE, uploadHelp } from '../modules/upload-size-hint';

defineOptions({ name: 'SiteConfigPage' });

const DEFAULT_STATS = [
  { value: '3,000+', label: '服务企业' },
  { value: '50,000+', label: '在租设备' },
  { value: '99.2%', label: '客户满意度' },
  { value: '4h', label: '上门响应' },
];

const saving = ref(false);
const qrcodeUrl = ref('');
const qrcodeKey = ref('');

const contactSchema = [
  {
    component: 'Input',
    fieldName: 'bizHotline',
    label: '全国服务热线',
    componentProps: { maxlength: 32 },
    rules: 'required',
  },
  {
    component: 'Input',
    fieldName: 'supportHotline',
    label: '售后服务热线',
    componentProps: { maxlength: 32 },
    rules: 'required',
  },
  {
    component: 'Input',
    fieldName: 'serviceHours',
    label: '工作时间',
    componentProps: { maxlength: 64 },
    rules: 'required',
  },
  {
    component: 'Input',
    fieldName: 'welcomeText',
    label: '官网欢迎语',
    componentProps: { maxlength: 128 },
  },
  {
    component: 'Textarea',
    fieldName: 'footerIntro',
    label: '页脚品牌说明',
    help: '官网页脚 Logo 下方文案；留空则使用默认说明',
    componentProps: {
      maxlength: 200,
      rows: 3,
      showCount: true,
      placeholder:
        '专注企业 IT 设备租赁。官网为品牌展示，不含在线交易；报价与方案请通过线上咨询或电话沟通。',
    },
    formItemClass: 'col-span-1 md:col-span-2',
  },
  {
    component: 'Input',
    fieldName: 'qrcodeHint',
    label: '二维码说明',
    componentProps: { maxlength: 64 },
  },
];

const statsSchema = [0, 1, 2, 3].flatMap((i) => [
  {
    component: 'Input' as const,
    fieldName: `statValue${i}`,
    label: `数据 ${i + 1} 数值`,
    help: i === 0 ? '如 3,000+、99.2%、4h' : undefined,
    rules: 'required',
  },
  {
    component: 'Input' as const,
    fieldName: `statLabel${i}`,
    label: `数据 ${i + 1} 说明`,
    help: i === 0 ? '如 服务企业、客户满意度' : undefined,
    rules: 'required',
  },
]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelClass: 'w-[100px]',
  },
  layout: 'horizontal',
  schema: contactSchema,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 gap-x-8',
});

const [StatsForm, statsFormApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelClass: 'w-[100px]',
  },
  layout: 'horizontal',
  schema: statsSchema,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 gap-x-8',
});

async function load() {
  const data = await fetchSiteConfig();
  qrcodeUrl.value = data.qrcodeUrl || '';
  qrcodeKey.value = data.qrcodeKey || '';
  await formApi.setValues(data);

  const stats = data.aboutStats?.length ? data.aboutStats : DEFAULT_STATS;
  const statValues: Record<string, string> = {};
  for (let i = 0; i < 4; i += 1) {
    statValues[`statValue${i}`] =
      stats[i]?.value || DEFAULT_STATS[i]?.value || '';
    statValues[`statLabel${i}`] =
      stats[i]?.label || DEFAULT_STATS[i]?.label || '';
  }
  await statsFormApi.setValues(statValues);
}

async function onUpload(file: File) {
  try {
    const res = await uploadAdminFile(file, 'site');
    qrcodeUrl.value = res.url;
    qrcodeKey.value = res.key;
    await formApi.setFieldValue('qrcodeUrl', res.url);
    await formApi.setFieldValue('qrcodeKey', res.key);
    message.success('二维码已上传');
  } catch (err: any) {
    message.error(err?.message || '二维码上传失败，请重试');
  }
  return false;
}

async function beforeUpload(file: File) {
  await onUpload(file);
  return false;
}

async function handleSave() {
  const [{ valid }, { valid: statsValid }] = await Promise.all([
    formApi.validate(),
    statsFormApi.validate(),
  ]);
  if (!valid || !statsValid) return;

  saving.value = true;
  try {
    const values = await formApi.getValues();
    const statValues = await statsFormApi.getValues();
    const aboutStats = [0, 1, 2, 3].map((i) => ({
      value: String(statValues[`statValue${i}`] || '').trim(),
      label: String(statValues[`statLabel${i}`] || '').trim(),
    }));
    await saveSiteConfig({
      ...values,
      qrcodeUrl: qrcodeUrl.value || values.qrcodeUrl || '',
      qrcodeKey: qrcodeKey.value || values.qrcodeKey || '',
      aboutStats,
    });
    message.success('配置已保存，官网将同步更新');
    await load();
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page
    auto-content-height
    description="配置官网联系方式、页脚品牌说明、微信客服二维码与关于页四宫格数据"
    title="客服与站点"
  >
    <template #extra>
      <Button :loading="saving" type="primary" @click="handleSave">保存</Button>
    </template>

    <Card :bordered="false" title="官网页脚 · 联系方式">
      <p class="text-muted-foreground mb-5 text-sm">
        配置官网顶栏热线与欢迎语、页脚品牌说明、联系方式与微信客服二维码。
      </p>
      <Form class="max-w-3xl" />

      <div class="mt-6 max-w-3xl">
        <div class="mb-1 text-sm font-medium">微信客服二维码</div>
        <p class="text-muted-foreground mb-3 text-xs">
          {{ uploadHelp('上传后保存，官网页脚展示该二维码', UPLOAD_SIZE.SITE_QRCODE, '正方形，仅保留一张，重新上传即替换') }}
        </p>

        <!-- 未上传：显示拖拽上传区 -->
        <Upload.Dragger
          v-if="!qrcodeUrl"
          :before-upload="beforeUpload"
          :show-upload-list="false"
          accept="image/*"
          class="qrcode-uploader"
        >
          <p class="ant-upload-text">点击或拖拽上传二维码图片</p>
          <p class="ant-upload-hint">支持 PNG / JPG，{{ uploadHelp('正方形', UPLOAD_SIZE.SITE_QRCODE) }}</p>
        </Upload.Dragger>

        <!-- 已上传：显示预览 + 替换按钮 -->
        <div v-else class="border-border inline-flex items-end gap-4 rounded border p-3">
          <img
            :src="qrcodeUrl"
            alt="qrcode"
            class="h-32 w-32 rounded object-contain"
          />
          <div class="flex flex-col gap-2">
            <span class="text-muted-foreground text-xs">当前二维码（保存后生效）</span>
            <Upload
              :before-upload="beforeUpload"
              :show-upload-list="false"
              accept="image/*"
            >
              <Button size="small">重新上传</Button>
            </Upload>
          </div>
        </div>
      </div>
    </Card>

    <Card :bordered="false" class="mt-4" title="关于页 · 四宫格数据">
      <p class="text-muted-foreground mb-4 text-sm">
        展示在官网「关于矮萝卜」页顶部的四项关键数据，保存后立即同步。
      </p>
      <StatsForm class="max-w-4xl" />
    </Card>
  </Page>
</template>

<style scoped>
.qrcode-uploader {
  max-width: 320px;
  flex: 1 1 auto;
}

:deep(.ant-form-item-label > label) {
  white-space: nowrap;
  word-break: keep-all;
}
</style>
