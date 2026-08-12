<script lang="ts" setup>
import { Switch } from 'ant-design-vue';

defineProps<{
  checked: boolean;
  checkedText?: string;
  uncheckedText?: string;
  loading?: boolean;
}>();

const emit = defineEmits<{
  change: [checked: boolean];
}>();

function onChange(value: boolean | string | number) {
  emit('change', value === true || value === 1 || value === 'true');
}
</script>

<template>
  <Switch
    :checked="checked"
    :loading="loading"
    :checked-children="checkedText"
    :un-checked-children="uncheckedText"
    @change="onChange"
  />
</template>
