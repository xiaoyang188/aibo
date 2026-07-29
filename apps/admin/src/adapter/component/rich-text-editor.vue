<script lang="ts" setup>
import {
  computed,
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
let isInnerChange = false;

const cssHeight = computed(() =>
  typeof props.height === 'number' ? `${props.height}px` : props.height,
);

onMounted(() => {
  if (!editorEl.value) return;

  const editorConfig: Partial<IEditorConfig> = {
    placeholder: props.placeholder,
    onChange(ed: IDomEditor) {
      const html = ed.getHtml();
      isInnerChange = true;
      emit('update:value', html);
      emit('change', html);
    },
    MENU_CONF: {},
  };

  const ed = createEditor({
    selector: editorEl.value,
    html: props.value || '<p><br></p>',
    config: editorConfig,
    mode: 'default',
  });

  if (toolbarEl.value) {
    const toolbarConfig: Partial<IToolbarConfig> = {
      excludeKeys: [
        'group-video',
        'insertVideo',
        'uploadVideo',
        'fullScreen',
      ],
    };
    createToolbar({
      editor: ed,
      selector: toolbarEl.value,
      config: toolbarConfig,
      mode: 'default',
    });
  }

  editor.value = ed;

  if (props.disabled) {
    ed.disable();
  }
});

watch(
  () => props.value,
  (v) => {
    if (isInnerChange) {
      isInnerChange = false;
      return;
    }
    const ed = editor.value;
    if (!ed) return;
    const newVal = v ?? '';
    const curVal = ed.getHtml();
    if (newVal !== curVal) {
      ed.setHtml(newVal || '<p><br></p>');
    }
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
  </div>
</template>

<style scoped>
.rich-text-toolbar {
  background-color: var(--bg-background, #fff);
}

:deep(.w-e-text-container) {
  background-color: var(--bg-background, #fff);
}

:deep(.w-e-toolbar) {
  flex-wrap: wrap;
}
</style>
