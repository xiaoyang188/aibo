export interface ModuleFilter {
  label: string;
  options: string[];
}

export interface ModuleDef {
  key: string;
  title: string;
  subtitle: string;
  primaryAction?: string;
  secondaryAction?: string;
  filters: ModuleFilter[];
  columns: string[];
  /** 原型演示行（非业务数据） */
  demoRows: string[][];
  protoFile: string;
}

export const MODULE_CATALOG: Record<string, ModuleDef> = {
  leads: {
    key: 'leads',
    title: '留资线索',
    subtitle:
      '关联商务 → 跟进 → 上传合同 → 自动生成订单（待装机）· 官网合作咨询仅记录，可查看详情，无跟进操作',
    secondaryAction: '导出线索',
    filters: [
      {
        label: '来源',
        options: [
          '全部来源',
          '小程序 · 清单提交',
          '小程序 · 单设备咨询',
          '小程序 · 租机表单',
          '官网 · 合作咨询',
        ],
      },
      {
        label: '跟进状态',
        options: ['全部状态', '待跟进', '跟进中', '已签合同', '无效线索'],
      },
      { label: '关键词', options: [] },
    ],
    columns: [
      '意向编号',
      '留资时间',
      '来源',
      '如何称呼您',
      '联系方式',
      '企业所在城市',
      '月打印量',
      '关联商务',
      '跟进状态',
      '操作',
    ],
    demoRows: [
      [
        'LD-20260720-001',
        '07-20 09:12',
        '小程序 · 清单',
        '王总',
        '138****8000',
        '深圳',
        '8000+',
        '未分配',
        '待跟进',
        '跟进',
      ],
      [
        'LD-20260719-014',
        '07-19 16:40',
        '官网 · 合作',
        '李女士',
        '139****9001',
        '广州',
        '3000-5000',
        '—',
        '只读',
        '详情',
      ],
    ],
    protoFile: 'leads.html',
  },
  sales: {
    key: 'sales',
    title: '商务列表',
    subtitle: '线索关联、订单指派 · 维护商务人员与负责区域',
    primaryAction: '新增商务',
    filters: [
      { label: '状态', options: ['全部', '在职', '停用'] },
      { label: '关键词', options: [] },
    ],
    columns: ['姓名', '手机号', '负责区域', '关联线索', '在途订单', '状态', '操作'],
    demoRows: [
      ['陈商务', '137****2201', '深圳 / 东莞', '6', '2', '在职', '编辑'],
      ['周商务', '136****8802', '广州', '3', '1', '在职', '编辑'],
    ],
    protoFile: 'sales.html',
  },
  orders: {
    key: 'orders',
    title: '订单管理',
    subtitle: '合同履约 · 装机凭证 · 按状态推进租赁订单',
    primaryAction: '创建订单',
    secondaryAction: '导出',
    filters: [
      {
        label: '状态',
        options: ['全部', '待装机', '履约中', '已完成', '已取消'],
      },
      { label: '关键词', options: [] },
    ],
    columns: [
      '订单号',
      '客户',
      '设备',
      '商务',
      '签约日',
      '状态',
      '操作',
    ],
    demoRows: [
      [
        'AO-20260718-008',
        '深科智造',
        '复合机 ×2',
        '陈商务',
        '07-18',
        '待装机',
        '详情',
      ],
      [
        'AO-20260710-003',
        '南湾教育',
        '打印机 ×5',
        '周商务',
        '07-10',
        '履约中',
        '详情',
      ],
    ],
    protoFile: 'orders.html',
  },
  customers: {
    key: 'customers',
    title: '客户列表',
    subtitle: '签约客户 + 小程序用户，按「客户类型」区分',
    filters: [
      {
        label: '客户类型',
        options: ['全部', '签约客户', '小程序用户'],
      },
      { label: '关键词', options: [] },
    ],
    columns: ['客户名称', '类型', '联系人', '城市', '关联订单', '最近活跃', '操作'],
    demoRows: [
      ['深科智造', '签约客户', '王总', '深圳', '2', '07-18', '详情'],
      ['微信用户*6778', '小程序', '—', '—', '0', '07-20', '详情'],
    ],
    protoFile: 'customers.html',
  },
  deviceCategories: {
    key: 'deviceCategories',
    title: '设备分类',
    subtitle: '维护前台设备类目树，供官网与小程序筛选',
    primaryAction: '新增分类',
    filters: [{ label: '关键词', options: [] }],
    columns: ['分类名称', '排序', '设备数', '状态', '操作'],
    demoRows: [
      ['复合机', '1', '12', '启用', '编辑'],
      ['打印机', '2', '18', '启用', '编辑'],
    ],
    protoFile: 'device-categories.html',
  },
  devices: {
    key: 'devices',
    title: '设备管理',
    subtitle: '租赁设备 SKU、规格与上架状态',
    primaryAction: '新增设备',
    filters: [
      { label: '分类', options: ['全部', '复合机', '打印机'] },
      { label: '状态', options: ['全部', '上架', '下架'] },
    ],
    columns: ['设备名称', '分类', '参考月租', '库存口径', '状态', '操作'],
    demoRows: [
      ['A3 彩色复合机 Pro', '复合机', '¥680', '可租', '上架', '编辑'],
      ['桌面激光打印机', '打印机', '¥128', '可租', '上架', '编辑'],
    ],
    protoFile: 'devices.html',
  },
  regions: {
    key: 'regions',
    title: '区域配置',
    subtitle: '服务覆盖城市 / 区域，影响履约与商务归属',
    primaryAction: '新增区域',
    filters: [{ label: '关键词', options: [] }],
    columns: ['区域名称', '覆盖城市', '商务人数', '状态', '操作'],
    demoRows: [
      ['粤港澳大湾区', '深圳、广州、东莞…', '4', '启用', '编辑'],
      ['长三角', '上海、杭州、苏州…', '2', '启用', '编辑'],
    ],
    protoFile: 'regions.html',
  },
  homeConfig: {
    key: 'homeConfig',
    title: '首页推荐',
    subtitle: '配置小程序/官网首页推荐设备与服务优势展示',
    primaryAction: '保存配置',
    filters: [],
    columns: ['区块', '内容摘要', '排序', '状态', '操作'],
    demoRows: [
      ['推荐设备', '复合机 Pro 等 4 台', '1', '展示中', '编辑'],
      ['服务优势', '3 条卖点', '2', '展示中', '编辑'],
    ],
    protoFile: 'home-config.html',
  },
  solutionCategories: {
    key: 'solutionCategories',
    title: '行业分类',
    subtitle: '智慧教育、企业办公等方案行业类目',
    primaryAction: '新增分类',
    filters: [],
    columns: ['分类名称', '方案数', '排序', '状态', '操作'],
    demoRows: [
      ['智慧教育', '5', '1', '启用', '编辑'],
      ['企业办公', '8', '2', '启用', '编辑'],
    ],
    protoFile: 'solution-categories.html',
  },
  solutions: {
    key: 'solutions',
    title: '方案列表',
    subtitle: '行业解决方案内容与前台展示配置',
    primaryAction: '新建方案',
    filters: [
      { label: '行业', options: ['全部', '智慧教育', '企业办公'] },
    ],
    columns: ['方案标题', '行业', '更新时间', '状态', '操作'],
    demoRows: [
      ['校园打印一体方案', '智慧教育', '07-12', '已发布', '编辑'],
      ['中小企业租赁组合', '企业办公', '07-08', '已发布', '编辑'],
    ],
    protoFile: 'solutions.html',
  },
  ads: {
    key: 'ads',
    title: '广告管理',
    subtitle: '广告位 / 轮播 / 视频素材位管理',
    primaryAction: '新建广告',
    filters: [
      {
        label: '广告位',
        options: ['全部', '首页轮播', '活动横幅', '媒体背书', '企业实力', '服务网络'],
      },
    ],
    columns: ['标题', '广告位', '投放时段', '状态', '操作'],
    demoRows: [
      ['暑期租赁季', '首页轮播', '07-01 ~ 08-31', '投放中', '编辑'],
      ['新客首月优惠', '活动横幅', '长期', '投放中', '编辑'],
    ],
    protoFile: 'ads.html',
  },
  articles: {
    key: 'articles',
    title: '文章管理',
    subtitle: '帮助中心 / 关于我们等文章内容',
    primaryAction: '新建文章',
    filters: [
      { label: '分类', options: ['全部', '帮助中心', '关于我们'] },
    ],
    columns: ['标题', '分类', '更新时间', '状态', '操作'],
    demoRows: [
      ['如何提交租机意向', '帮助中心', '07-05', '已发布', '编辑'],
      ['关于矮萝卜', '关于我们', '06-20', '已发布', '编辑'],
    ],
    protoFile: 'articles.html',
  },
  pages: {
    key: 'pages',
    title: '单页管理',
    subtitle: '协议、说明等独立单页',
    primaryAction: '新建单页',
    filters: [],
    columns: ['页面标题', '路径', '更新时间', '状态', '操作'],
    demoRows: [
      ['用户协议', '/agreement', '06-01', '已发布', '编辑'],
      ['隐私政策', '/privacy', '06-01', '已发布', '编辑'],
    ],
    protoFile: 'pages.html',
  },
  messages: {
    key: 'messages',
    title: '站内信管理',
    subtitle: '面向小程序用户的站内信推送与记录',
    primaryAction: '新建站内信',
    filters: [
      { label: '状态', options: ['全部', '草稿', '已发送'] },
    ],
    columns: ['标题', '受众', '发送时间', '状态', '操作'],
    demoRows: [
      ['装机预约提醒', '订单用户', '07-18 10:00', '已发送', '查看'],
      ['活动通知', '全部用户', '—', '草稿', '编辑'],
    ],
    protoFile: 'messages.html',
  },
  siteConfig: {
    key: 'siteConfig',
    title: '客服与站点',
    subtitle: '客服热线、站点基础信息等全局配置',
    primaryAction: '保存',
    filters: [],
    columns: ['配置项', '当前值', '说明', '操作'],
    demoRows: [
      ['客服热线', '400-000-0000', '前台展示', '编辑'],
      ['工作时间', '工作日 9:00-18:00', '前台展示', '编辑'],
    ],
    protoFile: 'site-config.html',
  },
  feedback: {
    key: 'feedback',
    title: '意见反馈',
    subtitle: '收集小程序/官网用户反馈并跟进处理',
    filters: [
      { label: '状态', options: ['全部', '待处理', '已处理'] },
    ],
    columns: ['反馈时间', '来源', '内容摘要', '状态', '操作'],
    demoRows: [
      ['07-19 11:20', '小程序', '希望增加发票抬头…', '待处理', '处理'],
      ['07-15 09:02', '官网', '咨询覆盖城市…', '已处理', '查看'],
    ],
    protoFile: 'feedback.html',
  },
  apiDocs: {
    key: 'apiDocs',
    title: '接口文档',
    subtitle: '平台 API 契约说明（对齐 docs/platform-foundation）',
    filters: [],
    columns: ['模块', '说明', '文档', '操作'],
    demoRows: [
      ['鉴权', '短信 / 微信登录', '02-auth-security', '打开'],
      ['API 契约', '统一响应与错误码', '01-api-contract', '打开'],
      ['三方', '短信 / 微信 / OSS', '04-third-party', '打开'],
    ],
    protoFile: 'api-docs.html',
  },
};

export function resolveModule(key?: string): ModuleDef {
  if (key && MODULE_CATALOG[key]) return MODULE_CATALOG[key];
  return {
    key: 'unknown',
    title: '模块',
    subtitle: '业务期接入',
    filters: [],
    columns: [],
    demoRows: [],
    protoFile: '',
  };
}
