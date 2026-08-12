import { message } from 'ant-design-vue';

type StatusRow = { id: string; status: number };

/** 表格行状态切换：乐观更新 + 失败回滚，避免整表刷新导致 Switch 错位 */
export async function toggleRowStatus(
  row: StatusRow,
  checked: boolean | string | number,
  updateFn: (id: string, status: number) => Promise<unknown>,
  labels: { on: string; off: string },
) {
  const next =
    checked === true || checked === 1 || checked === 'true' ? 1 : 0;
  const prev = row.status;
  if (prev === next) return;
  row.status = next;
  try {
    await updateFn(row.id, next);
    message.success(next === 1 ? labels.on : labels.off);
  } catch {
    row.status = prev;
  }
}
