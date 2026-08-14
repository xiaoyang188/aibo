<script lang="ts" setup>
import { Button, Popconfirm, message } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    name: string;
    editLabel?: string;
    showDelete?: boolean;
    deleteFn?: () => Promise<unknown>;
  }>(),
  {
    editLabel: '编辑',
    showDelete: true,
  },
);

const emit = defineEmits<{
  edit: [];
  deleted: [];
}>();

async function handleConfirmDelete() {
  if (!props.deleteFn) return;
  try {
    await props.deleteFn();
    message.success('已删除');
    emit('deleted');
  } catch {
    /* 接口错误由 requestClient 提示 */
  }
}
</script>

<template>
  <div class="grid-row-actions">
    <Button
      type="link"
      size="small"
      class="action-btn action-edit"
      @click="emit('edit')"
    >
      {{ editLabel }}
    </Button>
    <slot />
    <Popconfirm
      v-if="showDelete && deleteFn"
      :title="`确定删除「${name}」吗？`"
      description="删除后不可恢复"
      cancel-text="取消"
      ok-text="删除"
      ok-type="danger"
      placement="topRight"
      @confirm="handleConfirmDelete"
    >
      <Button type="link" size="small" danger class="action-btn action-delete">
        删除
      </Button>
    </Popconfirm>
  </div>
</template>

<style scoped>
.grid-row-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 2px 0;
}

.grid-row-actions :deep(.action-btn) {
  height: 28px;
  padding: 0 10px;
  font-size: 13px;
  line-height: 26px;
  border-radius: 4px;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.grid-row-actions :deep(.action-edit) {
  color: hsl(var(--primary));
}

.grid-row-actions :deep(.action-edit:hover) {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
}

.grid-row-actions :deep(.action-delete:hover) {
  background: rgb(255 77 79 / 10%);
}
</style>
