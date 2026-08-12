<script lang="ts" setup>
import { Button, Popconfirm, message } from 'ant-design-vue';

const props = defineProps<{
  name: string;
  deleteFn: () => Promise<unknown>;
}>();

const emit = defineEmits<{
  deleted: [];
}>();

async function handleConfirmDelete() {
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
  <Popconfirm
    :title="`确定删除「${name}」吗？`"
    description="删除后不可恢复"
    cancel-text="取消"
    ok-text="删除"
    ok-type="danger"
    placement="topRight"
    @confirm="handleConfirmDelete"
  >
    <Button type="link" size="small" danger class="grid-delete-btn">
      删除
    </Button>
  </Popconfirm>
</template>

<style scoped>
.grid-delete-btn {
  height: 24px;
  padding: 0 8px;
  font-size: 13px;
  line-height: 22px;
  border-radius: 4px;
  transition: background-color 0.15s ease;
}

.grid-delete-btn:hover {
  background: rgb(255 77 79 / 10%);
}
</style>
