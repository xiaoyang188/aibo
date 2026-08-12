/** 下拉筛选项前插入「全部」，空值表示不限 */
export function withAllOption<T extends string | number>(
  options: { label: string; value: T }[],
  allLabel = '全部',
) {
  return [{ label: allLabel, value: '' as const }, ...options];
}

export {
  defaultSelectFilterOption,
  searchableSelectProps,
  searchableTreeSelectProps,
} from '#/adapter/select-search';

