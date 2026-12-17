<script lang="ts" setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';

import {
  createEditor,
  createToolbar,
  type IDomEditor,
  type IEditorConfig,
  type IToolbarConfig,
} from '@wangeditor/editor';
import { message } from 'ant-design-vue';

import { uploadAdminFile } from '#/api';
import { captureVideoPoster } from '#/utils/video-poster';

import { RICH_TEXT_UPLOAD_HELP } from '../../views/aibo/modules/upload-size-hint';

import '@wangeditor/editor/dist/css/style.css';

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    height?: number | string;
    placeholder?: string;
    value?: string;
  }>(),
  {
    disabled: false,
    height: 360,
    placeholder: '请输入正文内容…',
    value: '',
  },
);

const emit = defineEmits<{
  (e: 'change', val: string): void;
  (e: 'update:value', val: string): void;
}>();

const toolbarEl = ref<HTMLDivElement>();
const editorEl = ref<HTMLDivElement>();
const editor = shallowRef<IDomEditor | null>(null);
/**
 * 外部回填 / 初始化时忽略 onChange。
 * wangEditor 的 setHtml、createEditor 会异步触发 onChange；若守卫过早放开，
 * 抽屉首次打开时「空编辑器 onChange」会把 formApi.setValues 刚写入的正文冲掉
 * （表现为第一次点编辑正文空白，关掉再进才正常）。
 */
let applyingExternal = false;
let applySeq = 0;
let pendingHtml: string | null = null;

function beginExternalApply() {
  applyingExternal = true;
  applySeq += 1;
  const seq = applySeq;
  return () => {
    void nextTick(() => {
      requestAnimationFrame(() => {
        if (seq === applySeq) applyingExternal = false;
      });
    });
  };
}

const IMAGE_MAX_MB = 10;
const VIDEO_MAX_MB = 100;

const cssHeight = computed(() =>
  typeof props.height === 'number' ? `${props.height}px` : props.height,
);

type InsertImageFn = (url: string, alt: string, href: string) => void;
type InsertVideoFn = (url: string, poster?: string) => void;

function isVideoFile(file: File) {
  return (
    (file.type || '').startsWith('video/') ||
    /\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(file.name || '')
  );
}

function assertUploadable(file: File, kind: 'image' | 'video') {
  const maxMb = kind === 'video' ? VIDEO_MAX_MB : IMAGE_MAX_MB;
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > maxMb) {
    throw new Error(
      kind === 'video'
        ? `视频不能超过 ${maxMb}MB（当前约 ${sizeMb.toFixed(1)}MB）`
        : `图片不能超过 ${maxMb}MB（当前约 ${sizeMb.toFixed(1)}MB）`,
    );
  }
  if (kind === 'video' && !isVideoFile(file)) {
    throw new Error('请上传 mp4 / webm / mov 等常见视频格式');
  }
}

function uploadErrorMessage(err: any, fallback: string) {
  const raw = String(err?.message || err || '');
  if (/timeout/i.test(raw)) return '上传超时，请压缩后重试或检查网络';
  if (/Network Error/i.test(raw)) {
    return '上传失败：请确认 API 已重启，且视频不超过 100MB（mp4/webm/mov）';
  }
  if (!raw || raw === 'Network Error') return fallback;
  return raw;
}

async function uploadEditorFile(file: File, kind: 'image' | 'video') {
  assertUploadable(file, kind);
  const res = await uploadAdminFile(file, `editor-${kind}`);
  const url = res?.url;
  if (!url) {
    throw new Error('上传成功但未返回地址');
  }
  if (kind !== 'video') return { url, posterUrl: '' };

  let posterUrl = '';
  try {
    const poster = await captureVideoPoster(file);
    if (poster) {
      const uploaded = await uploadAdminFile(poster, 'editor-image');
      posterUrl = uploaded?.url || '';
    }
  } catch {
    /* 截帧失败仍插入视频 */
  }
  return { url, posterUrl };
}

function encodeMediaUrlAmp(html: string) {
  return String(html || '').replace(
    /\s(src|href|poster)=("|')(.*?)\2/gi,
    (_m, attr: string, q: string, url: string) =>
      ` ${attr}=${q}${String(url).replace(/&/g, '&amp;')}${q}`,
  );
}

function toEditorHtml(html?: string) {
  const next = encodeMediaUrlAmp(String(html || '').trim());
  return next || '<p><br></p>';
}

function setEditorHtml(html?: string) {
  const next = toEditorHtml(html);
  const ed = editor.value;
  if (!ed) {
    pendingHtml = html ?? '';
    return;
  }
  if (ed.getHtml() === next) return;
  const endApply = beginExternalApply();
  try {
    ed.setHtml(next);
  } finally {
    endApply();
  }
}

function collectClipboardFiles(event: ClipboardEvent) {
  const files: File[] = [];
  const items = event.clipboardData?.items;
  if (!items?.length) return files;
  for (const item of Array.from(items)) {
    if (item.kind !== 'file') continue;
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return files;
}

onMounted(() => {
  if (!editorEl.value) return;

  const editorConfig: Partial<IEditorConfig> = {
    placeholder: props.placeholder,
    onChange(ed: IDomEditor) {
      if (applyingExternal) return;
      const html = ed.getHtml();
      emit('update:value', html);
      emit('change', html);
    },
    customPaste(ed: IDomEditor, event: ClipboardEvent) {
      const files = collectClipboardFiles(event);
      const media = files.filter(
        (f) =>
          f.type.startsWith('image/') ||
          f.type.startsWith('video/') ||
          /\.(png|jpe?g|gif|webp|mp4|webm|ogg|mov|m4v)$/i.test(f.name),
      );
      if (!media.length) return true;

      event.preventDefault();
      void (async () => {
        for (const file of media) {
          const video = isVideoFile(file);
          try {
            if (video) {
              const { url, posterUrl } = await uploadEditorFile(file, 'video');
              const posterAttr = posterUrl
                ? ` poster="${posterUrl}"`
                : '';
              ed.dangerouslyInsertHtml(
                `<p><video src="${url}"${posterAttr} controls style="max-width:100%"></video></p>`,
              );
            } else {
              const { url } = await uploadEditorFile(file, 'image');
              ed.dangerouslyInsertHtml(
                `<p><img src="${url}" alt="${file.name || 'image'}" style="max-width:100%"/></p>`,
              );
            }
          } catch (e: any) {
            message.error(
              uploadErrorMessage(e, video ? '粘贴视频失败' : '粘贴图片失败'),
            );
          }
        }
      })();
      return false;
    },
    MENU_CONF: {
      uploadImage: {
        base64LimitSize: 0,
        maxFileSize: IMAGE_MAX_MB * 1024 * 1024,
        allowedFileTypes: ['image/*'],
        async customUpload(file: File, insertFn: InsertImageFn) {
          try {
            const { url } = await uploadEditorFile(file, 'image');
            insertFn(url, file.name || 'image', url);
          } catch (e: any) {
            message.error(uploadErrorMessage(e, '图片上传失败'));
          }
        },
      },
      uploadVideo: {
        maxFileSize: VIDEO_MAX_MB * 1024 * 1024,
        maxNumberOfFiles: 1,
        allowedFileTypes: ['video/*'],
        async customUpload(file: File, insertFn: InsertVideoFn) {
          try {
            const { url, posterUrl } = await uploadEditorFile(file, 'video');
            insertFn(url, posterUrl || undefined);
          } catch (e: any) {
            message.error(uploadErrorMessage(e, '视频上传失败'));
          }
        },
      },
    },
  };

  // 初始化期间屏蔽 onChange，避免空文档回调冲掉后续 setValues
  const endApply = beginExternalApply();
  const initialHtml = toEditorHtml(pendingHtml ?? props.value);
  const ed = createEditor({
    selector: editorEl.value,
    html: initialHtml,
    config: editorConfig,
    mode: 'default',
  });

  if (toolbarEl.value) {
    const toolbarConfig: Partial<IToolbarConfig> = {
      excludeKeys: ['fullScreen'],
    };
    createToolbar({
      editor: ed,
      selector: toolbarEl.value,
      config: toolbarConfig,
      mode: 'default',
    });
  }

  editor.value = ed;
  const queued = pendingHtml;
  pendingHtml = null;
  // 异步组件晚挂载时，props / pending 可能已带上详情正文
  const latest = toEditorHtml(queued ?? props.value);
  if (ed.getHtml() !== latest) {
    ed.setHtml(latest);
  }
  endApply();

  // 抽屉首次打开：详情 setValues 常落在 createEditor 之后，再补一次同步
  void nextTick(() => {
    setEditorHtml(pendingHtml ?? props.value);
  });

  if (props.disabled) {
    ed.disable();
  }
});

watch(
  () => props.value,
  (v) => {
    setEditorHtml(v);
  },
);

watch(
  () => props.disabled,
  (v) => {
    const ed = editor.value;
    if (!ed) return;
    v ? ed.disable() : ed.enable();
  },
);

onBeforeUnmount(() => {
  const ed = editor.value;
  if (ed) {
    ed.destroy();
  }
});
</script>

<template>
  <div class="rich-text-editor border-border w-full overflow-hidden rounded border">
    <div ref="toolbarEl" class="rich-text-toolbar border-border border-b" />
    <div
      ref="editorEl"
      :style="{ height: cssHeight, overflowY: 'hidden' }"
    />
    <p class="rich-text-upload-hint">{{ RICH_TEXT_UPLOAD_HELP }}</p>
  </div>
</template>

<style scoped>
.rich-text-toolbar {
  background-color: var(--bg-background, #fff);
}

.rich-text-upload-hint {
  margin: 0;
  padding: 8px 12px;
  font-size: 12px;
  line-height: 1.5;
  color: hsl(var(--muted-foreground));
  background: hsl(var(--muted) / 0.35);
  border-top: 1px solid hsl(var(--border));
}

:deep(.w-e-text-container) {
  background-color: var(--bg-background, #fff);
}

:deep(.w-e-toolbar) {
  flex-wrap: wrap;
}

:deep(.w-e-text-container video) {
  max-width: 100%;
  height: auto;
}

:deep(.w-e-text-container img) {
  max-width: 100%;
  height: auto;
}
</style>
