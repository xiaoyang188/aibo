/**
 * One-shot: inject onShareAppMessage / onShareTimeline into mp pages.
 * Run: node apps/mp/scripts/inject-share.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '../pages');

const requireLine =
  "const { shareAppMessage, shareTimeline } = require('../../utils/share');\n";

const pages = {
  'devices/devices': `
  onShareAppMessage() {
    const city = this.data.city || '全国';
    const q = city && city !== '全国' ? '?city=' + encodeURIComponent(city) : '';
    return shareAppMessage({
      title: '矮萝卜 · 可租设备',
      path: '/pages/devices/devices' + q,
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 可租设备' });
  },
`,
  'device-detail/device-detail': `
  onShareAppMessage() {
    const d = this.data.device;
    const id = this.data.id || (d && d.id) || '';
    return shareAppMessage({
      title: d && d.name ? d.name + ' · 矮萝卜租赁' : '矮萝卜 · 设备详情',
      path: id
        ? '/pages/device-detail/device-detail?id=' + id
        : '/pages/index/index',
      imageUrl: (d && d.coverUrl) || '',
    });
  },
  onShareTimeline() {
    const d = this.data.device;
    const id = this.data.id || (d && d.id) || '';
    return shareTimeline({
      title: d && d.name ? d.name + ' · 矮萝卜租赁' : '矮萝卜 · 设备详情',
      query: id ? 'id=' + id : '',
      imageUrl: (d && d.coverUrl) || '',
    });
  },
`,
  'solutions/solutions': `
  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜 · 行业解决方案',
      path: '/pages/solutions/solutions',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 行业解决方案' });
  },
`,
  'solution-detail/solution-detail': `
  onShareAppMessage() {
    const item = this.data.item;
    const id = (item && item.id) || '';
    return shareAppMessage({
      title: item && item.title ? item.title + ' · 矮萝卜' : '矮萝卜 · 方案详情',
      path: id
        ? '/pages/solution-detail/solution-detail?id=' + id
        : '/pages/solutions/solutions',
      imageUrl: (item && item.coverUrl) || '',
    });
  },
  onShareTimeline() {
    const item = this.data.item;
    const id = (item && item.id) || '';
    return shareTimeline({
      title: item && item.title ? item.title + ' · 矮萝卜' : '矮萝卜 · 方案详情',
      query: id ? 'id=' + id : '',
      imageUrl: (item && item.coverUrl) || '',
    });
  },
`,
  'help/help': `
  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜 · 帮助中心',
      path: '/pages/help/help',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 帮助中心' });
  },
`,
  'article-detail/article-detail': `
  onShareAppMessage() {
    const item = this.data.item;
    const id = (item && item.id) || '';
    return shareAppMessage({
      title: (item && item.title) || '矮萝卜 · 帮助文章',
      path: id
        ? '/pages/article-detail/article-detail?id=' + id
        : '/pages/help/help',
    });
  },
  onShareTimeline() {
    const item = this.data.item;
    const id = (item && item.id) || '';
    return shareTimeline({
      title: (item && item.title) || '矮萝卜 · 帮助文章',
      query: id ? 'id=' + id : '',
    });
  },
`,
  'about/about': `
  onShareAppMessage() {
    return shareAppMessage({
      title: '关于矮萝卜 · 企业 IT 设备租赁',
      path: '/pages/about/about',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '关于矮萝卜 · 企业 IT 设备租赁' });
  },
`,
  'cms-page/cms-page': `
  onShareAppMessage() {
    const pagePath = this.data.path || '';
    const title = this.data.title || '矮萝卜';
    return shareAppMessage({
      title: title + ' · 矮萝卜',
      path: pagePath
        ? '/pages/cms-page/cms-page?path=' + encodeURIComponent(pagePath)
        : '/pages/index/index',
    });
  },
  onShareTimeline() {
    const pagePath = this.data.path || '';
    const title = this.data.title || '矮萝卜';
    return shareTimeline({
      title: title + ' · 矮萝卜',
      query: pagePath ? 'path=' + encodeURIComponent(pagePath) : '',
    });
  },
`,
  'service/service': `
  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜客服 · 欢迎咨询租赁方案',
      path: '/pages/service/service',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜客服 · 欢迎咨询租赁方案' });
  },
`,
};

const homeSharePages = [
  'cart/cart',
  'mine/mine',
  'login/login',
  'lead-form/lead-form',
  'submissions/submissions',
  'orders/orders',
  'order-detail/order-detail',
  'feedback/feedback',
  'messages/messages',
  'message-detail/message-detail',
];

const homeMethods = `
  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜 · 企业 IT 设备租赁',
      path: '/pages/index/index',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 企业 IT 设备租赁' });
  },
`;

function inject(filePath, methods) {
  let src = fs.readFileSync(filePath, 'utf8');
  if (src.includes('onShareAppMessage')) {
    console.log('skip:', path.relative(root, filePath));
    return;
  }
  if (!src.includes("utils/share")) {
    const lines = src.split('\n');
    let cut = lines.findIndex((l) => l.startsWith('Page('));
    if (cut < 0) throw new Error('no Page( in ' + filePath);
    lines.splice(cut, 0, requireLine.trimEnd());
    src = lines.join('\n');
  }
  if (!/\}\);\s*$/.test(src)) {
    throw new Error('unexpected end: ' + filePath);
  }
  src = src.replace(/\n\}\);\s*$/, ',\n' + methods + '});\n');
  src = src.replace(/,(\s*),(\s*onShareAppMessage)/, ',$2');
  fs.writeFileSync(filePath, src);
  console.log('ok:', path.relative(root, filePath));
}

for (const [rel, methods] of Object.entries(pages)) {
  inject(path.join(root, rel + '.js'), methods);
}
for (const rel of homeSharePages) {
  inject(path.join(root, rel + '.js'), homeMethods);
}

// page json flags
const allRels = [...Object.keys(pages), ...homeSharePages, 'index/index'];
for (const rel of allRels) {
  const jp = path.join(root, rel + '.json');
  if (!fs.existsSync(jp)) continue;
  const j = JSON.parse(fs.readFileSync(jp, 'utf8'));
  let changed = false;
  if (j.enableShareAppMessage !== true) {
    j.enableShareAppMessage = true;
    changed = true;
  }
  if (j.enableShareTimeline !== true) {
    j.enableShareTimeline = true;
    changed = true;
  }
  if (changed) {
    fs.writeFileSync(jp, JSON.stringify(j, null, 2) + '\n');
    console.log('json:', path.relative(root, jp));
  }
}
