import { fetchRegions } from '#/api';

/** 区域配置 → 已启用的区域名称列表 */
export async function fetchEnabledRegionOptions() {
  const regions = await fetchRegions({ status: 1 });
  return regions
    .map((region) => {
      const name = String(region.name || '').trim();
      if (!name) return null;
      const cities = (region.cities || []).filter(Boolean);
      const suffix = cities.length ? `（${cities.join('、')}）` : '';
      return { label: `${name}${suffix}`, value: name };
    })
    .filter(Boolean) as { label: string; value: string }[];
}

/** 新建设备时的默认可租区域（取第一个已启用区域） */
export async function fetchDefaultDeviceRegion() {
  const options = await fetchEnabledRegionOptions();
  return options.length ? options[0]!.value : '';
}

export const REGION_SELECT_HELP =
  '单选「区域配置」中已启用的区域名称；小程序按用户所选城市匹配该区域下的覆盖城市';
