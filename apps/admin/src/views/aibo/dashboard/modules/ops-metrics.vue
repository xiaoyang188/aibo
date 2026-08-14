<script lang="ts" setup>
export interface OpsMetricItem {
  title: string;
  value: number;
  totalTitle: string;
  totalValue: number;
  warn?: boolean;
  to: string;
}

defineProps<{
  items: OpsMetricItem[];
}>();

const emit = defineEmits<{
  click: [item: OpsMetricItem];
}>();
</script>

<template>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
    <button
      v-for="item in items"
      :key="item.title"
      type="button"
      class="border-border bg-card hover:bg-accent/40 rounded-lg border p-4 text-left transition-colors"
      @click="emit('click', item)"
    >
      <div class="text-muted-foreground text-sm">{{ item.title }}</div>
      <div
        class="mt-2 text-3xl font-medium tabular-nums tracking-tight"
        :class="
          item.warn && item.value > 0
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-foreground'
        "
      >
        {{ item.value }}
      </div>
      <div class="text-muted-foreground mt-3 flex justify-between text-xs">
        <span>{{ item.totalTitle }}</span>
        <span class="tabular-nums">{{ item.totalValue }}</span>
      </div>
    </button>
  </div>
</template>
