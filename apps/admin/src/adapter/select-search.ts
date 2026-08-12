/** Select 默认可搜索：按 label 联想过滤 */
export function defaultSelectFilterOption(input: string, option: any) {
  const keyword = String(input || '')
    .trim()
    .toLowerCase();
  if (!keyword) return true;
  const label = String(
    option?.label ?? option?.title ?? option?.name ?? '',
  ).toLowerCase();
  const children =
    typeof option?.children === 'string'
      ? option.children.toLowerCase()
      : '';
  return label.includes(keyword) || children.includes(keyword);
}

export const searchableSelectProps = {
  showSearch: true,
  optionFilterProp: 'label',
  filterOption: defaultSelectFilterOption,
} as const;

export const searchableTreeSelectProps = {
  showSearch: true,
  treeNodeFilterProp: 'title',
} as const;
