export type AdLinkChannel = 'web' | 'mp';

export interface LinkPageItem {
  label: string;
  value: string;
  /** 需要再选实体（方案/文章/设备/单页） */
  needPick?: 'solution' | 'article' | 'device' | 'cms';
}

export interface LinkCategory {
  key: string;
  label: string;
  pages?: LinkPageItem[];
  /** 动态列表类型 */
  pick?: 'solution' | 'article' | 'device' | 'cms';
}

/** 官网固定页 */
export const WEB_FIXED_PAGES: LinkPageItem[] = [
  { label: '首页', value: '/' },
  { label: '关于我们', value: '/about.html' },
  { label: '合作咨询', value: '/consult.html' },
  { label: '方案列表', value: '/solutions.html' },
  { label: '帮助中心', value: '/help.html' },
];

/** 小程序固定页（含 Tab） */
export const MP_FIXED_PAGES: LinkPageItem[] = [
  { label: '首页', value: '/pages/index/index' },
  { label: '设备列表', value: '/pages/devices/devices' },
  { label: '清单', value: '/pages/cart/cart' },
  { label: '客服', value: '/pages/service/service' },
  { label: '我的', value: '/pages/mine/mine' },
  { label: '方案列表', value: '/pages/solutions/solutions' },
  { label: '帮助中心', value: '/pages/help/help' },
  { label: '关于我们', value: '/pages/about/about' },
  { label: '租机表单', value: '/pages/lead-form/lead-form' },
  { label: '意见反馈', value: '/pages/feedback/feedback' },
];

export function linkCategoriesForChannel(
  channel: AdLinkChannel,
): LinkCategory[] {
  if (channel === 'mp') {
    return [
      { key: 'fixed', label: '固定页面', pages: MP_FIXED_PAGES },
      { key: 'solution', label: '方案详情', pick: 'solution' },
      { key: 'device', label: '设备详情', pick: 'device' },
      { key: 'article', label: '文章详情', pick: 'article' },
      { key: 'cms', label: 'CMS 单页', pick: 'cms' },
    ];
  }
  return [
    { key: 'fixed', label: '固定页面', pages: WEB_FIXED_PAGES },
    { key: 'solution', label: '方案详情', pick: 'solution' },
    { key: 'article', label: '文章详情', pick: 'article' },
    { key: 'cms', label: 'CMS 单页', pick: 'cms' },
  ];
}

/** 根据实体拼站内链接 */
export function buildEntityLink(
  channel: AdLinkChannel,
  pick: NonNullable<LinkCategory['pick']>,
  idOrPath: string,
): string {
  if (channel === 'mp') {
    switch (pick) {
      case 'solution':
        return `/pages/solution-detail/solution-detail?id=${encodeURIComponent(idOrPath)}`;
      case 'device':
        return `/pages/device-detail/device-detail?id=${encodeURIComponent(idOrPath)}`;
      case 'article':
        return `/pages/article-detail/article-detail?id=${encodeURIComponent(idOrPath)}`;
      case 'cms':
        return `/pages/cms-page/cms-page?path=${encodeURIComponent(idOrPath)}`;
    }
  }
  switch (pick) {
    case 'solution':
      return `/solution.html?id=${encodeURIComponent(idOrPath)}`;
    case 'article':
      return `/help.html?id=${encodeURIComponent(idOrPath)}`;
    case 'cms':
      return `/page.html?path=${encodeURIComponent(idOrPath)}`;
    case 'device':
      return `/`;
  }
}

/** 链接是否匹配当前端（边界校验） */
export function isLinkCompatibleWithChannel(
  link: string,
  channel: AdLinkChannel,
): boolean {
  const url = (link || '').trim();
  if (!url) return true;
  if (channel === 'mp') {
    // 站内：仅 /pages/...
    if (url.startsWith('/pages/')) return true;
    // 站外：允许 https（端上需自行处理；禁止官网相对路径）
    if (/^https?:\/\//i.test(url)) return true;
    // 官网 .html / 相对路径禁止
    if (url.includes('.html') || url.startsWith('/')) return false;
    return true;
  }
  // 官网：禁止小程序路径
  if (url.startsWith('/pages/')) return false;
  return true;
}

export function inferLinkMode(link: string): 'internal' | 'external' {
  const url = (link || '').trim();
  if (!url) return 'internal';
  if (/^https?:\/\//i.test(url)) return 'external';
  return 'internal';
}
