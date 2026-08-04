export type DrawerMetaItem = {
  label: string;
  value?: string | number | null;
  /** 整行占两列 */
  span?: 1 | 2;
  tag?: boolean;
  color?: string;
  mono?: boolean;
  tabular?: boolean;
};
