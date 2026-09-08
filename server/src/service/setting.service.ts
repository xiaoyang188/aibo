import { Provide, Inject } from "@midwayjs/core";
import { RowDataPacket } from "mysql2";
import { MysqlService } from "./mysql.service";
import { BizError } from "../common/biz-error";
import { ErrorCode } from "../common/error-codes";

export type AdChannel = "web" | "mp";

export type AdSlotItem = {
  label: string;
  value: string;
  channel: AdChannel;
  builtin?: boolean;
};

export type CategoryItem = {
  label: string;
  value: string;
  builtin?: boolean;
};

export type MonthlyVolumeOption = {
  label: string;
  enabled?: boolean;
  sort?: number;
};

/** 已下线广告位编码（读取/保存时剔除） */
const RETIRED_AD_SLOTS = new Set(["media_banner", "mag_banner", "mp_qi"]);

export const DEFAULT_AD_SLOTS: AdSlotItem[] = [
  { label: "首页轮播", value: "home_banner", channel: "web", builtin: true },
  { label: "活动横幅", value: "promo_banner", channel: "web", builtin: true },
  {
    label: "企业视频介绍",
    value: "strength_banner",
    channel: "web",
    builtin: true,
  },
  { label: "服务网络", value: "map_banner", channel: "web", builtin: true },
  { label: "方案侧栏", value: "solution_banner", channel: "web", builtin: true },
  { label: "首页轮播", value: "mp_home_banner", channel: "mp", builtin: true },
  { label: "启动页", value: "mp_splash", channel: "mp", builtin: true },
];

const CHANNEL_LABEL: Record<AdChannel, string> = {
  web: "官网",
  mp: "小程序",
};

function normalizeChannel(raw: unknown, value: string): AdChannel {
  if (raw === "mp" || raw === "web") return raw;
  return value.startsWith("mp_") ? "mp" : "web";
}

function displaySlotLabel(slot: AdSlotItem): string {
  return `${CHANNEL_LABEL[slot.channel]} · ${slot.label}`;
}

@Provide()
export class SettingService {
  @Inject()
  mysqlService: MysqlService;

  async get(key: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      [key],
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, "配置不存在");
    const raw = rows[0].setting_json;
    if (typeof raw === "string") {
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
      [key, JSON.stringify(value || {}), JSON.stringify(value || {})],
    );
    return this.get(key);
  }

  private normalizeSlotList(list: any[]): AdSlotItem[] {
    const slots: AdSlotItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || "").trim();
      if (!value || seen.has(value) || RETIRED_AD_SLOTS.has(value)) continue;
      const def = DEFAULT_AD_SLOTS.find((s) => s.value === value);
      const label = def ? def.label : String(item?.label || "").trim();
      if (!label) continue;
      seen.add(value);
      const channel = normalizeChannel(item?.channel, value);
      slots.push({
        label,
        value,
        channel,
        builtin: Boolean(def),
      });
    }
    for (const def of DEFAULT_AD_SLOTS) {
      if (!seen.has(def.value)) {
        slots.push({ ...def });
        seen.add(def.value);
      }
    }
    return slots;
  }

  async getAdSlots(): Promise<{ slots: AdSlotItem[] }> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      ["ad_slots"],
    );
    if (!rows.length) {
      return { slots: [...DEFAULT_AD_SLOTS] };
    }
    let raw: any = rows[0].setting_json;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = {};
      }
    }
    const list = Array.isArray(raw?.slots) ? raw.slots : [];
    return { slots: this.normalizeSlotList(list) };
  }

  async saveAdSlots(input: { slots?: AdSlotItem[] }) {
    const list = Array.isArray(input?.slots) ? input.slots : [];
    const slots: AdSlotItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || "")
        .trim()
        .replace(/\s+/g, "_");
      if (RETIRED_AD_SLOTS.has(value)) continue;
      const def = DEFAULT_AD_SLOTS.find((s) => s.value === value);
      const label = def ? def.label : String(item?.label || "").trim();
      if (!value || !label) {
        throw new BizError(ErrorCode.VALIDATION, "广告位名称和编码不能为空");
      }
      if (!/^[a-z][a-z0-9_]{1,63}$/.test(value)) {
        throw new BizError(
          ErrorCode.VALIDATION,
          "广告位编码需为小写字母开头的英文/数字/下划线",
        );
      }
      if (seen.has(value)) {
        throw new BizError(ErrorCode.VALIDATION, `广告位编码重复：${value}`);
      }
      seen.add(value);
      const channel = normalizeChannel(item?.channel, value);
      slots.push({
        label,
        value,
        channel,
        builtin: Boolean(def),
      });
    }
    for (const def of DEFAULT_AD_SLOTS) {
      if (!seen.has(def.value)) {
        slots.push({ ...def });
        seen.add(def.value);
      }
    }
    await this.save("ad_slots", { slots });
    return this.getAdSlots();
  }

  async getAdSlotLabelMap(): Promise<Record<string, string>> {
    const { slots } = await this.getAdSlots();
    const map: Record<string, string> = {};
    for (const s of slots) {
      map[s.value] = displaySlotLabel(s);
    }
    return map;
  }

  // —— 文章分类 ——
  static DEFAULT_ARTICLE_CATS: CategoryItem[] = [
    { label: "帮助中心", value: "help", builtin: true },
    { label: "关于我们", value: "about", builtin: true },
  ];

  async getArticleCategories(): Promise<{ categories: CategoryItem[] }> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      ["article_categories"],
    );
    const defaults = SettingService.DEFAULT_ARTICLE_CATS;
    if (!rows.length) return { categories: [...defaults] };
    let raw: any = rows[0].setting_json;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = {};
      }
    }
    const list = Array.isArray(raw?.categories) ? raw.categories : [];
    const cats: CategoryItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || "").trim();
      const label = String(item?.label || "").trim();
      if (!value || !label || seen.has(value)) continue;
      seen.add(value);
      cats.push({
        label,
        value,
        builtin: defaults.some((d) => d.value === value),
      });
    }
    for (const def of defaults) {
      if (!seen.has(def.value)) {
        cats.push({ ...def });
        seen.add(def.value);
      }
    }
    return { categories: cats };
  }

  async saveArticleCategories(input: { categories?: CategoryItem[] }) {
    const defaults = SettingService.DEFAULT_ARTICLE_CATS;
    const list = Array.isArray(input?.categories) ? input.categories : [];
    const cats: CategoryItem[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const value = String(item?.value || "")
        .trim()
        .replace(/\s+/g, "_");
      const label = String(item?.label || "").trim();
      if (!value || !label)
        throw new BizError(ErrorCode.VALIDATION, "分类名称和编码不能为空");
      if (seen.has(value))
        throw new BizError(ErrorCode.VALIDATION, `分类编码重复：${value}`);
      seen.add(value);
      cats.push({
        label,
        value,
        builtin: defaults.some((d) => d.value === value),
      });
    }
    for (const def of defaults) {
      if (!seen.has(def.value)) {
        cats.push({ ...def });
        seen.add(def.value);
      }
    }
    await this.save("article_categories", { categories: cats });
    return this.getArticleCategories();
  }

  async getArticleCategoryLabelMap(): Promise<Record<string, string>> {
    const { categories } = await this.getArticleCategories();
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.value] = c.label;
    }
    return map;
  }

  static DEFAULT_MONTHLY_VOLUME_OPTIONS: MonthlyVolumeOption[] = [
    { label: "5-10包纸", enabled: true, sort: 1 },
    { label: "10-20包纸", enabled: true, sort: 2 },
    { label: "20-30包纸", enabled: true, sort: 3 },
    { label: "30包纸以上", enabled: true, sort: 4 },
  ];

  private normalizeMonthlyVolumeOptions(list: any[]): MonthlyVolumeOption[] {
    const options: MonthlyVolumeOption[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const label = String(item?.label || "").trim();
      if (!label || seen.has(label)) continue;
      seen.add(label);
      options.push({
        label,
        enabled: item?.enabled !== false,
        sort: Number(item?.sort) || options.length + 1,
      });
    }
    options.sort((a, b) => (a.sort || 0) - (b.sort || 0));
    return options;
  }

  async getMonthlyVolumeOptions(): Promise<{ options: MonthlyVolumeOption[] }> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT setting_json FROM app_setting WHERE setting_key = ? LIMIT 1`,
      ["monthly_volume_options"],
    );
    const defaults = SettingService.DEFAULT_MONTHLY_VOLUME_OPTIONS;
    if (!rows.length) {
      return { options: defaults.map((o) => ({ ...o })) };
    }
    let raw: any = rows[0].setting_json;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = {};
      }
    }
    const list = Array.isArray(raw?.options) ? raw.options : [];
    const normalized = this.normalizeMonthlyVolumeOptions(list);
    return {
      options: normalized.length ? normalized : defaults.map((o) => ({ ...o })),
    };
  }

  async saveMonthlyVolumeOptions(input: { options?: MonthlyVolumeOption[] }) {
    const list = Array.isArray(input?.options) ? input.options : [];
    const options: MonthlyVolumeOption[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const label = String(item?.label || "").trim();
      if (!label) {
        throw new BizError(ErrorCode.VALIDATION, "月打印量选项不能为空");
      }
      if (label.length > 64) {
        throw new BizError(ErrorCode.VALIDATION, "月打印量选项最多 64 个字符");
      }
      if (seen.has(label)) {
        throw new BizError(ErrorCode.VALIDATION, `月打印量选项重复：${label}`);
      }
      seen.add(label);
      options.push({
        label,
        enabled: item?.enabled !== false,
        sort: Number(item?.sort) || options.length + 1,
      });
    }
    if (!options.length) {
      throw new BizError(ErrorCode.VALIDATION, "请至少保留一个月打印量选项");
    }
    options.sort((a, b) => (a.sort || 0) - (b.sort || 0));
    await this.save("monthly_volume_options", { options });
    return this.getMonthlyVolumeOptions();
  }

  async listEnabledMonthlyVolumeLabels(): Promise<string[]> {
    const { options } = await this.getMonthlyVolumeOptions();
    return options.filter((o) => o.enabled !== false).map((o) => o.label);
  }

  async assertMonthlyVolume(label: string) {
    const value = String(label || "").trim();
    if (!value) {
      throw new BizError(ErrorCode.VALIDATION, "请选择月打印量");
    }
    const allowed = await this.listEnabledMonthlyVolumeLabels();
    if (!allowed.includes(value)) {
      throw new BizError(ErrorCode.VALIDATION, "月打印量选项无效，请重新选择");
    }
  }
}
