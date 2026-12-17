/**
 * 后台上传尺寸建议（与官网 / 小程序前台展示对齐，单位 px）
 */
export const UPLOAD_SIZE = {
  /** 小程序设备列表 160rpx、官网产品 1:1 网格 */
  DEVICE_COVER: '400×400',
  /** 小程序设备详情轮播 750rpx 方图 */
  DEVICE_ALBUM: '750×750',
  /** 小程序详情轮播首帧视频区域 */
  DEVICE_VIDEO: '750×422',
  /** 官网首页全宽轮播（高约 800px） */
  AD_WEB_HERO: '1920×800',
  /** 小程序首页轮播 750×300rpx */
  AD_MP_BANNER: '750×300',
  /** 小程序启动页全屏竖图 */
  AD_MP_SPLASH: '750×1624',
  /** 官网企业视频介绍封面（16:9） */
  AD_WEB_VIDEO: '1280×720',
  /**
   * 官网首页「全场景行业解决方案」左侧竖图
   * 前台栏宽 280px，高度约对齐右侧两行方案卡（实测约 640px），按 2x 出图
   */
  AD_WEB_SOLUTION: '560×1280',
  /** 官网区块横幅 / 侧栏广告 */
  AD_WEB_PROMO: '1200×400',
  /** 方案列表与详情头图 */
  SOLUTION_COVER: '800×450',
  /** 页脚客服二维码展示约 128px */
  SITE_QRCODE: '256×256',
  /** 富文本正文插图（小程序详情宽约 750rpx） */
  RICH_TEXT_IMAGE: '750×auto',
  /** 富文本嵌入视频 */
  RICH_TEXT_VIDEO: '750×auto',
  /** 合同 / 凭证类扫描件 */
  DOCUMENT_IMAGE: '1200×auto',
} as const;

/** 生成「建议尺寸 400×400px」文案 */
export function sizeHint(size: string) {
  return `建议尺寸 ${size}px`;
}

/** 上传字段 help：说明 + 尺寸 */
export function uploadHelp(desc: string, size: string, extra?: string) {
  const parts = [desc, sizeHint(size)];
  if (extra) parts.push(extra);
  return parts.join('；');
}

/** 广告图：按广告位给出尺寸建议 */
export function adImageUploadHelp(slot?: string) {
  const s = String(slot || '').trim();
  if (s === 'mp_splash') {
    return uploadHelp(
      '单图上传',
      UPLOAD_SIZE.AD_MP_SPLASH,
      '用于小程序启动页，全屏竖图',
    );
  }
  if (s === 'strength_banner') {
    return uploadHelp(
      '单图上传',
      UPLOAD_SIZE.AD_WEB_VIDEO,
      '官网企业视频介绍封面，点击播放钮在卡片内播放',
    );
  }
  if (s === 'solution_banner') {
    return uploadHelp(
      '单图上传',
      UPLOAD_SIZE.AD_WEB_SOLUTION,
      '官网行业方案左侧竖图，宽高比约 7:16',
    );
  }
  if (s.startsWith('mp_')) {
    return uploadHelp(
      '单图上传',
      UPLOAD_SIZE.AD_MP_BANNER,
      '用于小程序轮播，宽高比约 5:2',
    );
  }
  if (
    s === 'home_banner' ||
    s.endsWith('_banner') ||
    s.includes('hero')
  ) {
    return uploadHelp(
      '单图上传',
      UPLOAD_SIZE.AD_WEB_HERO,
      '用于官网全宽轮播',
    );
  }
  return uploadHelp(
    '单图上传',
    UPLOAD_SIZE.AD_WEB_PROMO,
    '官网横幅；小程序位请改用小程序渠道广告位（750×300px）',
  );
}

/** 富文本内插图 / 视频 */
export const RICH_TEXT_UPLOAD_HELP = uploadHelp(
  '正文内插入图片或视频',
  UPLOAD_SIZE.RICH_TEXT_IMAGE,
  '宽度不超过 750px，高度随内容；视频同宽',
);
