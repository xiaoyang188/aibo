import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

export type AdSlotItem = {
  label: string;
  value: string;
  builtin?: boolean;
};

export const DEFAULT_AD_SLOTS: AdSlotItem[] = [
  { label: '首页轮播', value: 'home_banner', builtin: true },
  { label: '活动横幅', value: 'promo_banner', builtin: true },
  { label: '媒体背书', value: 'media_banner', builtin: true },
  { label: '企业实力', value: 'strength_banner', builtin: true },
  { label: '服务网络', value: 'map_banner', builtin: true },
  { label: '杂志横幅', value: 'mag_banner', builtin: true },
];

@Provide()
export class SettingService {
  @Inject()
  mysqlService: MysqlService;

  async get(key: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      [key]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '配置不存在');
    const raw = rows[0].setting_json;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw);
      } catch {
        return {};
      }
    }
    return raw || {};
  }

  async save(key: string, value: Record<string, any>) {
    await this.mysqlService.execute(
      `INSERT INTO app_setting (setting_key, setting_json)
       VALUES (?, CAST(? AS JSON))
       ON DUPLICATE KEY UPDATE setting_json = CAST(? AS JSON), updated_at = NOW()`,
      [key, JSON.stringify(value || {}), JSON.stringify(value || {})]
    );
    return this.get(key);
  }

  async getAdSlots(): Promise<{ slots: AdSlotItem[] }> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      ['ad_slots']
    );
    if (!rows.length) {
      return { slots: [...DEFAULT_AD_SLOTS] };
    }
    let raw: any = rows[0].setting_json;
    if (typeof raw === 'string') {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = {};
      }
    }
    const list = Array.isArray(raw?.slots) ? raw.slots : [];
    const slots: AdSlotItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || '').trim();
      const label = String(item?.label || '').trim();
      if (!value || !label || seen.has(value)) continue;
      seen.add(value);
      const builtin = DEFAULT_AD_SLOTS.some((s) => s.value === value);
      slots.push({ label, value, builtin });
    }
    for (const def of DEFAULT_AD_SLOTS) {
      if (!seen.has(def.value)) {
        slots.push({ ...def });
        seen.add(def.value);
      }
    }
    return { slots };
  }

  async saveAdSlots(input: { slots?: AdSlotItem[] }) {
    const list = Array.isArray(input?.slots) ? input.slots : [];
    const slots: AdSlotItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || '')
        .trim()
        .replace(/\s+/g, '_');
      const label = String(item?.label || '').trim();
      if (!value || !label) {
        throw new BizError(ErrorCode.VALIDATION, '广告位名称和编码不能为空');
      }
      if (!/^[a-z][a-z0-9_]{1,63}$/.test(value)) {
        throw new BizError(
          ErrorCode.VALIDATION,
          '广告位编码需为小写字母开头的英文/数字/下划线'
        );
      }
      if (seen.has(value)) {
        throw new BizError(ErrorCode.VALIDATION, `广告位编码重复：${value}`);
      }
      seen.add(value);
      const builtin = DEFAULT_AD_SLOTS.some((s) => s.value === value);
      slots.push({ label, value, builtin });
    }
    for (const def of DEFAULT_AD_SLOTS) {
      if (!seen.has(def.value)) {
        slots.push({ ...def });
        seen.add(def.value);
      }
    }
    await this.save('ad_slots', { slots });
    return this.getAdSlots();
  }

  async getAdSlotLabelMap(): Promise<Record<string, string>> {
    const { slots } = await this.getAdSlots();
    const map: Record<string, string> = {};
    for (const s of slots) {
      map[s.value] = s.label;
    }
    return map;
  }

  // —— 文章分类 ——
  static DEFAULT_ARTICLE_CATS: AdSlotItem[] = [
    { label: '帮助中心', value: 'help', builtin: true },
    { label: '关于我们', value: 'about', builtin: true },
  ];

  async getArticleCategories(): Promise<{ categories: AdSlotItem[] }> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      ['article_categories']
    );
    const defaults = SettingService.DEFAULT_ARTICLE_CATS;
    if (!rows.length) return { categories: [...defaults] };
    let raw: any = rows[0].setting_json;
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch { raw = {}; }
    }
    const list = Array.isArray(raw?.categories) ? raw.categories : [];
    const cats: AdSlotItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || '').trim();
      const label = String(item?.label || '').trim();
      if (!value || !label || seen.has(value)) continue;
      seen.add(value);
      cats.push({ label, value, builtin: defaults.some((d) => d.value === value) });
    }
    for (const def of defaults) {
      if (!seen.has(def.value)) { cats.push({ ...def }); seen.add(def.value); }
    }
    return { categories: cats };
  }

  async saveArticleCategories(input: { categories?: AdSlotItem[] }) {
    const defaults = SettingService.DEFAULT_ARTICLE_CATS;
    const list = Array.isArray(input?.categories) ? input.categories : [];
    const cats: AdSlotItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || '').trim().replace(/\s+/g, '_');
      const label = String(item?.label || '').trim();
      if (!value || !label) throw new BizError(ErrorCode.VALIDATION, '分类名称和编码不能为空');
      if (seen.has(value)) throw new BizError(ErrorCode.VALIDATION, `分类编码重复：${value}`);
      seen.add(value);
      cats.push({ label, value, builtin: defaults.some((d) => d.value === value) });
    }
    for (const def of defaults) {
      if (!seen.has(def.value)) { cats.push({ ...def }); seen.add(def.value); }
    }
    await this.save('article_categories', { categories: cats });
    return this.getArticleCategories();
  }

  async getArticleCategoryLabelMap(): Promise<Record<string, string>> {
    const { categories } = await this.getArticleCategories();
    const map: Record<string, string> = {};
    for (const c of categories) { map[c.value] = c.label; }
    return map;
  }
}
