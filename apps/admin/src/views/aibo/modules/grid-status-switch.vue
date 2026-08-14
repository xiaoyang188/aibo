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
  <div class="grid-status-switch">
    <Switch
      :checked="checked"
      :loading="loading"
      :checked-children="checkedText"
      :un-checked-children="uncheckedText"
      @change="onChange"
    />
  </div>
</template>

<style scoped>
.grid-status-switch {
  display: inline-flex;
  align-items: center;
  padding: 2px 0;
}
</style>
