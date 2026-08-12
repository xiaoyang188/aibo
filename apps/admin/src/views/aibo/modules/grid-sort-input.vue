<script lang="ts" setup>
import { ref, watch } from 'vue';

import { InputNumber } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    value: number;
    min?: number;
    max?: number;
    disabled?: boolean;
  }>(),
  {
    min: 0,
    max: 9999,
    disabled: false,
  },
);

const emit = defineEmits<{
  change: [value: number];
}>();

const local = ref<number>(Number(props.value) || 0);

watch(
  () => props.value,
  (v) => {
    local.value = Number(v) || 0;
  },
);

function commit() {
  const next = Number.isFinite(Number(local.value))
    ? Math.trunc(Number(local.value))
    : 0;
  local.value = next;
  if (next === (Number(props.value) || 0)) return;
  emit('change', next);
}
</script>

<template>
  <InputNumber
    v-model:value="local"
    class="w-full"
    size="small"
    :min="min"
    :max="max"
    :disabled="disabled"
    :controls="false"
    @blur="commit"
    @press-enter="commit"
  />
</template>
