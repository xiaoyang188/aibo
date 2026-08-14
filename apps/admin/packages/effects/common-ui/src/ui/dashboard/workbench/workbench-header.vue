<script lang="ts" setup>
import { VbenAvatar } from '@vben-core/shadcn-ui';

export interface WorkbenchHeaderStat {
  label: string;
  value: number | string;
  to?: string;
  warn?: boolean;
}

interface Props {
  avatar?: string;
  /** 右侧摘要指标；不传则使用默认占位 */
  stats?: WorkbenchHeaderStat[];
}

defineOptions({
  name: 'WorkbenchHeader',
});

withDefaults(defineProps<Props>(), {
  avatar: '',
  stats: () => [
    { label: '待办', value: '2/10' },
    { label: '项目', value: 8 },
    { label: '团队', value: 300 },
  ],
});

const emit = defineEmits<{
  statClick: [stat: WorkbenchHeaderStat];
}>();
</script>
<template>
  <div class="card-box p-4 py-6 lg:flex">
    <VbenAvatar :src="avatar" class="size-20" />
    <div
      v-if="$slots.title || $slots.description"
      class="flex flex-col justify-center md:ml-6 md:mt-0"
    >
      <h1 v-if="$slots.title" class="text-md font-semibold md:text-xl">
        <slot name="title"></slot>
      </h1>
      <span v-if="$slots.description" class="text-foreground/80 mt-1">
        <slot name="description"></slot>
      </span>
    </div>
    <div class="mt-4 flex flex-1 justify-end md:mt-0">
      <button
        v-for="(stat, index) in stats"
        :key="stat.label"
        type="button"
        :disabled="!stat.to"
        :class="[
          'flex flex-col justify-center text-right',
          index === 0 ? '' : 'ml-10 md:ml-14',
          index === stats.length - 1 ? 'mr-2 md:mr-6' : '',
          stat.to
            ? 'hover:bg-accent/50 cursor-pointer rounded-md px-1 transition-colors'
            : 'cursor-default',
        ]"
        @click="stat.to && emit('statClick', stat)"
      >
        <span class="text-foreground/80">{{ stat.label }}</span>
        <span
          class="text-2xl tabular-nums"
          :class="
            stat.warn && Number(stat.value) > 0
              ? 'text-amber-600 dark:text-amber-400'
              : ''
          "
        >{{ stat.value }}</span>
      </button>
    </div>
  </div>
</template>
