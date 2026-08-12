<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { Image, Modal } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    url?: string | null;
    fileKey?: string | null;
    /** 上传时的原始文件名，优先展示 */
    name?: string | null;
    label?: string;
    /** 紧凑模式：更小缩略图，适合表单区内嵌 */
    compact?: boolean;
  }>(),
  {
    label: '合同文件',
    compact: false,
  },
);

const previewOpen = ref(false);
const imageLoadFailed = ref(false);

watch(
  () => [props.url, props.fileKey] as const,
  () => {
    imageLoadFailed.value = false;
  },
);

function onImageError() {
  imageLoadFailed.value = true;
}

type FileKind = 'image' | 'pdf' | 'doc' | 'xls' | 'file';

function pickPath() {
  const raw = props.fileKey || props.name || props.url || '';
  try {
    if (raw.startsWith('http')) {
      return decodeURIComponent(new URL(raw).pathname);
    }
  } catch {
    /* ignore */
  }
  return decodeURIComponent(String(raw).split('?')[0] || '');
}

const UUID_FILE_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/i;

const fileName = computed(() => {
  if (props.name?.trim()) return props.name.trim();
  const path = pickPath();
  const base = path.split('/').pop() || '';
  if (base && !UUID_FILE_RE.test(base)) return base;
  return props.label || '附件';
});

const thumbSize = computed(() => (props.compact ? 64 : 120));

const kind = computed<FileKind>(() => {
  const path = pickPath().toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|svg)$/.test(path)) return 'image';
  if (/\.pdf$/.test(path)) return 'pdf';
  if (/\.(doc|docx)$/.test(path)) return 'doc';
  if (/\.(xls|xlsx|csv)$/.test(path)) return 'xls';
  return 'file';
});

const kindLabel = computed(() => {
  switch (kind.value) {
    case 'image':
      return '图片';
    case 'pdf':
      return 'PDF';
    case 'doc':
      return 'Word';
    case 'xls':
      return '表格';
    default:
      return '文件';
  }
});

function openPreview() {
  if (!props.url) return;
  previewOpen.value = true;
}
</script>

<template>
  <div v-if="url" class="contract-file" :class="{ 'contract-file--compact': compact }">
    <div v-if="!compact" class="contract-file-label">{{ label }}</div>

    <!-- 图片：缩略图 + Ant Image 弹窗预览 -->
    <div v-if="kind === 'image' && !imageLoadFailed" class="contract-file-image">
      <Image
        :src="url"
        :width="thumbSize"
        :height="thumbSize"
        class="rounded object-cover"
        :preview="{ src: url }"
        :placeholder="false"
        @error="onImageError"
      />
      <div class="contract-file-image-name" :title="fileName">
        {{ fileName }}
      </div>
    </div>

    <!-- 图片加载失败时降级为文件名卡片 -->
    <button
      v-else-if="kind === 'image' && imageLoadFailed"
      type="button"
      class="contract-file-chip"
      @click="openPreview"
    >
      <span class="contract-file-icon" data-kind="image" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
          <path
            d="M7 2h7l5 5v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
            fill="#F3F4F6"
            stroke="#6B7280"
            stroke-width="1.4"
          />
          <path d="M14 2v5h5" stroke="#6B7280" stroke-width="1.4" />
          <path
            d="M8 13h8M8 16h6"
            stroke="#6B7280"
            stroke-width="1.4"
            stroke-linecap="round"
          />
        </svg>
      </span>
      <span class="contract-file-meta">
        <span class="contract-file-name" :title="fileName">{{ fileName }}</span>
        <span class="contract-file-type">图片 · 预览加载失败，点击重试</span>
      </span>
    </button>

    <!-- PDF / 其他：图标 + 文件名，点击弹窗 -->
    <button
      v-else
      type="button"
      class="contract-file-chip"
      @click="openPreview"
    >
      <span class="contract-file-icon" :data-kind="kind" aria-hidden="true">
        <svg
          v-if="kind === 'pdf'"
          viewBox="0 0 24 24"
          width="28"
          height="28"
          fill="none"
        >
          <path
            d="M7 2h7l5 5v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
            fill="#FEE2E2"
            stroke="#DC2626"
            stroke-width="1.4"
          />
          <path d="M14 2v5h5" stroke="#DC2626" stroke-width="1.4" />
          <text
            x="12"
            y="16.5"
            text-anchor="middle"
            fill="#DC2626"
            font-size="6"
            font-weight="700"
            font-family="system-ui,sans-serif"
          >
            PDF
          </text>
        </svg>
        <svg
          v-else-if="kind === 'doc'"
          viewBox="0 0 24 24"
          width="28"
          height="28"
          fill="none"
        >
          <path
            d="M7 2h7l5 5v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
            fill="#DBEAFE"
            stroke="#2563EB"
            stroke-width="1.4"
          />
          <path d="M14 2v5h5" stroke="#2563EB" stroke-width="1.4" />
          <path
            d="M8 12h8M8 15h8M8 18h5"
            stroke="#2563EB"
            stroke-width="1.4"
            stroke-linecap="round"
          />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="28" height="28" fill="none">
          <path
            d="M7 2h7l5 5v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
            fill="#F3F4F6"
            stroke="#6B7280"
            stroke-width="1.4"
          />
          <path d="M14 2v5h5" stroke="#6B7280" stroke-width="1.4" />
          <path
            d="M8 13h8M8 16h6"
            stroke="#6B7280"
            stroke-width="1.4"
            stroke-linecap="round"
          />
        </svg>
      </span>
      <span class="contract-file-meta">
        <span class="contract-file-name" :title="fileName">{{ fileName }}</span>
        <span class="contract-file-type">{{ kindLabel }} · 点击预览</span>
      </span>
    </button>

    <Modal
      v-model:open="previewOpen"
      :title="fileName"
      :footer="null"
      :width="kind === 'pdf' ? 880 : 520"
      destroy-on-close
      centered
    >
      <iframe
        v-if="kind === 'pdf'"
        class="contract-file-iframe"
        :src="url"
        title="合同预览"
      />
      <img
        v-else-if="kind === 'image'"
        class="contract-file-modal-image"
        :src="url"
        :alt="fileName"
      />
      <div v-else class="contract-file-fallback">
        <p>该文件类型暂不支持页内预览。</p>
        <p class="text-muted">文件名：{{ fileName }}</p>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.contract-file {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.contract-file--compact .contract-file-chip {
  max-width: none;
  padding: 8px 10px;
}

.contract-file--compact .contract-file-image-name {
  max-width: 180px;
  font-size: 12px;
}

.contract-file-label {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
}

.contract-file-image {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.contract-file-image :deep(.ant-image) {
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
  overflow: hidden;
  cursor: zoom-in;
}

.contract-file-image-name {
  max-width: 220px;
  font-size: 13px;
  color: hsl(var(--foreground));
  word-break: break-all;
}

.contract-file-chip {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: 420px;
  padding: 10px 12px;
  text-align: left;
  background: hsl(var(--accent) / 0.35);
  border: 1px solid hsl(var(--border));
  border-radius: 10px;
  cursor: pointer;
  transition:
    background 0.15s,
    border-color 0.15s;
}

.contract-file-chip:hover {
  background: hsl(var(--accent) / 0.55);
  border-color: hsl(var(--primary) / 0.35);
}

.contract-file-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.contract-file-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.contract-file-name {
  font-size: 13px;
  font-weight: 500;
  color: hsl(var(--foreground));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contract-file-type {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
}

.contract-file-iframe {
  width: 100%;
  height: min(70vh, 640px);
  border: 0;
  border-radius: 8px;
  background: #f5f5f5;
}

.contract-file-modal-image {
  display: block;
  max-width: 100%;
  max-height: min(70vh, 640px);
  margin: 0 auto;
  border-radius: 8px;
}

.contract-file-fallback {
  padding: 24px 8px;
  text-align: center;
  font-size: 14px;
  color: hsl(var(--foreground));
}

.text-muted {
  margin-top: 8px;
  font-size: 12px;
  color: hsl(var(--muted-foreground));
}
</style>
