const { absUrl } = require('./url');

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function looksLikeHtml(value) {
  return /<[a-z][\s\S]*>/i.test(value);
}

function plainTextToHtml(text) {
  const raw = String(text || '').trim();
  if (!raw) return '';
  return raw
    .split(/\n+/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

function stripUnsafeHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\s(on\w+)=["'][^"']*["']/gi, '');
}

/** 从 video 块或 wangEditor 包裹中提取视频地址（支持 source 子标签） */
function extractVideoUrl(block) {
  const raw = String(block || '');
  const direct = raw.match(/<video[^>]*\ssrc=["']([^"']+)["']/i);
  if (direct) return absUrl(direct[1]);
  const source = raw.match(/<source[^>]*\ssrc=["']([^"']+)["']/i);
  if (source) return absUrl(source[1]);
  const loose = raw.match(/src=["']([^"']+\.(?:mp4|webm|mov|m4v)[^"']*)["']/i);
  return loose ? absUrl(loose[1]) : '';
}

function extractVideoPoster(block) {
  const raw = String(block || '');
  const poster = raw.match(/\sposter=["']([^"']+)["']/i);
  if (!poster || !poster[1]) return '';
  const url = String(poster[1]).trim();
  if (!url || /^data:/i.test(url)) return '';
  return absUrl(url);
}

const VIDEO_BLOCK_RE =
  /<div[^>]*data-w-e-type=["']video["'][^>]*>[\s\S]*?<\/div>|<video[\s\S]*?<\/video>/gi;

/** 富文本片段：补全图片/链接，供 rich-text 渲染（不含 video） */
function normalizeRichHtmlFragment(html) {
  let content = stripUnsafeHtml(String(html || '').trim());
  if (!content) return '';

  content = content.replace(
    /<img([^>]*?)src=["']([^"']+)["']([^>]*)>/gi,
    (_m, before, src, after) => {
      const url = absUrl(src);
      return `<img${before}src="${url}"${after} style="max-width:100%;height:auto;display:block;" />`;
    }
  );

  content = content.replace(
    /<a([^>]*?)href=["']([^"']+)["']/gi,
    (m, before, href) => {
      if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) return m;
      return `<a${before}href="${absUrl(href)}"`;
    }
  );

  return content;
}

/**
 * 拆分为 rich-text 片段 + 原生 video 片段（小程序 rich-text 不支持 video）
 */
function parseRichHtmlContent(html) {
  let content = String(html || '').trim();
  if (!content) return { segments: [] };

  if (!looksLikeHtml(content)) {
    content = plainTextToHtml(content);
  }

  content = stripUnsafeHtml(content);

  const segments = [];
  let lastIndex = 0;
  let videoIndex = 0;
  let match;

  VIDEO_BLOCK_RE.lastIndex = 0;
  while ((match = VIDEO_BLOCK_RE.exec(content)) !== null) {
    const before = content.slice(lastIndex, match.index);
    const rich = normalizeRichHtmlFragment(before);
    if (rich && !isEmptyRichHtml(rich)) {
      segments.push({ type: 'rich', id: `rich-${segments.length}`, content: rich });
    }

    const url = extractVideoUrl(match[0]);
    if (url) {
      segments.push({
        type: 'video',
        id: `detail-video-${videoIndex++}`,
        url,
        poster: extractVideoPoster(match[0]),
      });
    }

    lastIndex = match.index + match[0].length;
  }

  const tail = normalizeRichHtmlFragment(content.slice(lastIndex));
  if (tail && !isEmptyRichHtml(tail)) {
    segments.push({ type: 'rich', id: `rich-${segments.length}`, content: tail });
  }

  if (!segments.length) {
    const rich = normalizeRichHtmlFragment(content);
    if (rich && !isEmptyRichHtml(rich)) {
      segments.push({ type: 'rich', id: 'rich-0', content: rich });
    }
  }

  return { segments };
}

function isEmptyRichHtml(html) {
  const raw = String(html || '');
  if (!raw.trim()) return true;
  // 纯图 / 视频也算有内容（后台方案正文常只上传长图，无文字）
  if (/<(img|video|source)\b/i.test(raw)) return false;
  const text = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  return !text;
}

function hasRichContent(segments) {
  if (!Array.isArray(segments) || !segments.length) return false;
  return segments.some((seg) => {
    if (seg.type === 'video') return !!seg.url;
    return seg.content && !isEmptyRichHtml(seg.content);
  });
}

/**
 * 小程序 rich-text 兼容（无分段）：纯文本转段落、图片地址补全；视频降级为链接
 */
function normalizeRichHtml(html) {
  const { segments } = parseRichHtmlContent(html);
  if (!segments.length) return '';

  return segments
    .map((seg) => {
      if (seg.type === 'video') {
        return `<p><a href="${seg.url}">点击查看视频</a></p>`;
      }
      return seg.content || '';
    })
    .join('');
}

function hasRichHtmlContent(html) {
  return hasRichContent(parseRichHtmlContent(html).segments);
}

module.exports = {
  extractVideoUrl,
  hasRichContent,
  hasRichHtmlContent,
  isEmptyRichHtml,
  normalizeRichHtml,
  normalizeRichHtmlFragment,
  parseRichHtmlContent,
};
