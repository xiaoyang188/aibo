<script lang="ts" setup>
import { Page } from '@vben/common-ui';

import { Card, Table, Tag } from 'ant-design-vue';

defineOptions({ name: 'ApiDocsPage' });

const foundationDocs = [
  {
    title: 'API 契约',
    desc: '统一响应、分页、错误码约定',
    path: 'docs/platform-foundation/01-api-contract.md',
  },
  {
    title: '鉴权与安全',
    desc: '短信登录、JWT、刷新令牌',
    path: 'docs/platform-foundation/02-auth-security.md',
  },
  {
    title: '部署与环境',
    desc: '宝塔 / Nginx / PM2 / 环境变量',
    path: 'docs/platform-foundation/03-deployment-env.md',
  },
  {
    title: '三方能力',
    desc: '短信 / 微信 / OSS',
    path: 'docs/platform-foundation/04-third-party.md',
  },
  {
    title: '错误码表',
    desc: '平台错误码区间与扩展约定',
    path: 'docs/platform-foundation/references/error-codes.md',
  },
];

type ApiRow = {
  name: string;
  method: string;
  path: string;
  note: string;
};

const groups: { title: string; rows: ApiRow[] }[] = [
  {
    title: '内容运营',
    rows: [
      {
        name: '首页推荐',
        method: 'GET/PUT',
        path: '/v1/admin/settings/home',
        note: '推荐设备 + 服务优势',
      },
      {
        name: '行业分类列表',
        method: 'GET',
        path: '/v1/admin/cms/solution-categories',
        note: '含方案数',
      },
      {
        name: '行业分类详情/保存/启停',
        method: 'GET/POST/PUT',
        path: '/v1/admin/cms/solution-categories[/:id|/status]',
        note: '启停：POST …/:id/status',
      },
      {
        name: '方案 CRUD',
        method: 'GET/POST/PUT',
        path: '/v1/admin/cms/solutions',
        note: '支持 categoryId 筛选；POST …/:id/status',
      },
      {
        name: '广告 CRUD',
        method: 'GET/POST/PUT',
        path: '/v1/admin/cms/ads',
        note: '广告位 slot；POST …/:id/status',
      },
      {
        name: '文章 CRUD',
        method: 'GET/POST/PUT',
        path: '/v1/admin/cms/articles',
        note: 'help / about；POST …/:id/status',
      },
      {
        name: '单页 CRUD',
        method: 'GET/POST/PUT',
        path: '/v1/admin/cms/pages',
        note: 'path 唯一；POST …/:id/status',
      },
      {
        name: '站内信',
        method: 'GET/POST/PUT',
        path: '/v1/admin/cms/messages',
        note: '发送：POST …/:id/send；已发送不可编辑',
      },
    ],
  },
  {
    title: '商品配置',
    rows: [
      {
        name: '设备分类',
        method: 'GET/POST/PUT',
        path: '/v1/admin/device-categories',
        note: '启停靠 status',
      },
      {
        name: '设备管理',
        method: 'GET/POST/PUT',
        path: '/v1/admin/devices',
        note: '上下架 POST …/:id/status；封面上传',
      },
      {
        name: '区域配置',
        method: 'GET/POST/PUT',
        path: '/v1/admin/regions',
        note: '覆盖城市 JSON',
      },
    ],
  },
  {
    title: '租赁业务',
    rows: [
      {
        name: '留资线索',
        method: 'GET/PUT',
        path: '/v1/admin/leads',
        note: '跟进 PUT …/:id/follow；签约 PUT …/:id/sign-contract',
      },
      {
        name: '商务 / 客户',
        method: 'GET/POST/PUT',
        path: '/v1/admin/sales · /customers',
        note: '商务启停；客户列表',
      },
      {
        name: '订单',
        method: 'GET/PUT/POST',
        path: '/v1/admin/orders',
        note: '绑商务 PUT …/:id/sales；装机凭证 POST …/:id/proof',
      },
    ],
  },
  {
    title: '官网公开（无需登录）',
    rows: [
      {
        name: '站点配置',
        method: 'GET',
        path: '/v1/web/site-config',
        note: '热线 / 欢迎语 / 二维码',
      },
      {
        name: '首页推荐',
        method: 'GET',
        path: '/v1/web/home',
        note: '服务优势等',
      },
      {
        name: '广告 / 方案 / 文章 / 单页',
        method: 'GET',
        path: '/v1/web/ads|solutions|articles|pages',
        note: '仅已发布；pages?path=/about',
      },
      {
        name: '合作咨询留资',
        method: 'POST',
        path: '/v1/web/coop-leads',
        note: 'web_coop 只读线索；需 captchaToken',
      },
    ],
  },
  {
    title: '系统设置',
    rows: [
      {
        name: '客服与站点',
        method: 'GET/PUT',
        path: '/v1/admin/settings/site',
        note: '热线 / 欢迎语 / 二维码',
      },
      {
        name: '意见反馈',
        method: 'GET/PUT',
        path: '/v1/admin/cms/feedback',
        note: '管理端处理；用户侧提交另开',
      },
      {
        name: '鉴权',
        method: 'POST/GET',
        path: '/v1/admin/auth/*',
        note: 'sms-login / me / logout',
      },
      {
        name: '通用上传',
        method: 'POST',
        path: '/v1/common/upload',
        note: '需登录；返回 key/url',
      },
    ],
  },
];

const columns = [
  { title: '接口', dataIndex: 'name', key: 'name', width: 180 },
  { title: '方法', dataIndex: 'method', key: 'method', width: 120 },
  { title: '路径', dataIndex: 'path', key: 'path' },
  { title: '说明', dataIndex: 'note', key: 'note', width: 260 },
];
</script>

<template>
  <Page
    auto-content-height
    description="平台契约 + 后台导航对应的业务 API 清单（只读索引）"
    title="接口文档"
  >
    <div class="mb-6">
      <div class="mb-3 text-base font-medium">平台奠基文档</div>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card
          v-for="item in foundationDocs"
          :key="item.path"
          :bordered="false"
          class="hover:shadow-md"
        >
          <div class="text-base font-medium">{{ item.title }}</div>
          <p class="text-muted-foreground mt-2 text-sm leading-relaxed">
            {{ item.desc }}
          </p>
          <code class="text-muted-foreground mt-3 block text-xs">{{
            item.path
          }}</code>
        </Card>
      </div>
    </div>

    <div
      v-for="group in groups"
      :key="group.title"
      class="mb-6 overflow-hidden rounded-lg border border-border"
    >
      <div
        class="bg-muted/40 flex items-center justify-between border-b border-border px-4 py-3"
      >
        <div class="font-medium">{{ group.title }}</div>
        <Tag>{{ group.rows.length }} 组</Tag>
      </div>
      <Table
        :columns="columns"
        :data-source="group.rows"
        :pagination="false"
        row-key="path"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'method'">
            <code class="text-xs">{{ record.method }}</code>
          </template>
          <template v-else-if="column.key === 'path'">
            <code class="text-xs">{{ record.path }}</code>
          </template>
        </template>
      </Table>
    </div>
  </Page>
</template>
