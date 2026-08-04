<script lang="ts" setup>
import { Tag } from 'ant-design-vue';

import type { DrawerMetaItem } from './types';

defineOptions({ name: 'AiboDrawerMeta' });

defineProps<{
  items: DrawerMetaItem[];
}>();
</script>

<template>
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
    <div
      v-for="(item, idx) in items"
      :key="`${item.label}-${idx}`"
      class="flex items-baseline gap-2 text-sm"
      :class="item.span === 2 ? 'sm:col-span-2' : undefined"
    >
      <span class="text-muted-foreground shrink-0">{{ item.label }}</span>
      <Tag v-if="item.tag" class="!m-0" :color="item.color || 'default'">
        {{ item.value ?? '—' }}
      </Tag>
      <span
        v-else
        class="min-w-0 break-all"
        :class="{
          'font-mono': item.mono,
          'tabular-nums': item.tabular,
        }"
      >
        {{ item.value == null || item.value === '' ? '—' : item.value }}
      </span>
    </div>
  </div>
</template>
