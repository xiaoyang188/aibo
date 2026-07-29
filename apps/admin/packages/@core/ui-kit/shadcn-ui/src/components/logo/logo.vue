<script setup lang="ts">
interface Props {
  /**
   * @zh_CN 是否收起文本
   */
  collapsed?: boolean;
  /**
   * @zh_CN Logo 图片适应方式
   */
  fit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
  /**
   * @zh_CN Logo 跳转地址
   */
  href?: string;
  /**
   * @zh_CN Logo 图片高度（横版字标按高度缩放，宽度自适应）
   */
  logoSize?: number;
  /**
   * @zh_CN Logo 图标
   */
  src?: string;
  /**
   * @zh_CN Logo 文本
   */
  text: string;
  /**
   * @zh_CN Logo 主题
   */
  theme?: string;
}

defineOptions({
  name: 'VbenLogo',
});

withDefaults(defineProps<Props>(), {
  collapsed: false,
  href: 'javascript:void 0',
  logoSize: 28,
  src: '',
  theme: 'light',
  fit: 'contain',
});
</script>

<template>
  <div :class="theme" class="flex h-full items-center text-lg">
    <a
      :class="$attrs.class"
      :href="href"
      class="flex h-full items-center gap-2 overflow-hidden px-3 text-lg leading-normal transition-all duration-500"
    >
      <img
        v-if="src"
        :alt="text"
        :src="src"
        :style="{
          height: `${logoSize}px`,
          maxWidth: collapsed ? `${logoSize + 8}px` : '160px',
          objectFit: fit,
          objectPosition: 'left center',
          width: 'auto',
        }"
        class="flex-shrink-0"
      />
      <!-- 字标 Logo 已含品牌名，避免再拼 app.name 造成「矮萝卜」重复 -->
      <template v-if="!collapsed && !src">
        <slot name="text">
          <span class="text-foreground truncate text-nowrap font-semibold">
            {{ text }}
          </span>
        </slot>
      </template>
    </a>
  </div>
</template>
