import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { SettingService } from './setting.service';
import { CaptchaService } from './captcha.service';
import { RedisService } from './redis.service';
import { UploadService } from './upload.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { isMobilePhone, newId, randomDigits } from '../common/crypto';

function ymd(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

@Provide()
export class WebPublicService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  settingService: SettingService;

  @Inject()
  captchaService: CaptchaService;

  @Inject()
  redisService: RedisService;

  @Inject()
  uploadService: UploadService;

  async getSiteConfig() {
    const raw = (await this.settingService.get('site_config')) || {};
    const cfg: Record<string, any> = { ...raw };
    // 页脚二维码：有 key 则每次下发长有效签名 URL，避免过期后官网裂图
    if (cfg.qrcodeKey) {
      try {
        cfg.qrcodeUrl = await this.uploadService.signUrl(
          String(cfg.qrcodeKey),
          7 * 24 * 3600
        );
      } catch {
        /* 保留已存 url */
      }
    }
    const defaultStats = [
      { value: '3,000+', label: '服务企业' },
      { value: '50,000+', label: '在租设备' },
      { value: '99.2%', label: '客户满意度' },
      { value: '4h', label: '上门响应' },
    ];
    const aboutStats = Array.isArray(cfg.aboutStats)
      ? cfg.aboutStats
          .slice(0, 4)
          .map((s: any) => ({
            value: String(s?.value || '').trim(),
            label: String(s?.label || '').trim(),
          }))
          .filter((s: { value: string; label: string }) => s.value || s.label)
      : [];
    const footerColumns = this.normalizeFooterColumns(cfg.footerColumns);
    return {
      bizHotline: cfg.bizHotline || '400-888-6688',
      supportHotline: cfg.supportHotline || '',
      serviceHours: cfg.serviceHours || '工作日 9:00 – 18:00',
      welcomeText: cfg.welcomeText || '',
      qrcodeUrl: cfg.qrcodeUrl || '',
      qrcodeHint: cfg.qrcodeHint || '扫码添加企业客服',
      aboutStats: aboutStats.length ? aboutStats : defaultStats,
      footerColumns,
    };
  }

  private defaultFooterColumns() {
    return [
      {
        title: '关于我们',
        showServiceHours: false,
        links: [
          { label: '公司介绍', type: 'url', value: '/about.html' },
          {
            label: '用户协议',
            type: 'url',
            value: '/page.html?path=/agreement',
          },
          {
            label: '隐私政策',
            type: 'url',
            value: '/page.html?path=/privacy',
          },
        ],
      },
      {
        title: '行业方案',
        showServiceHours: false,
        links: [
          { label: '全部方案', type: 'url', value: '/solutions.html' },
          {
            label: '智慧教育',
            type: 'url',
            value: '/solutions.html?categoryId=scat_edu',
          },
          {
            label: '企业办公',
            type: 'url',
            value: '/solutions.html?categoryId=scat_office',
          },
        ],
      },
      {
        title: '服务中心',
        showServiceHours: true,
        links: [
          { label: '在线咨询', type: 'url', value: '/consult.html' },
          { label: '帮助中心', type: 'url', value: '/help.html' },
          { label: '常见问题', type: 'url', value: '/help.html' },
        ],
      },
    ];
  }

  private resolveFooterHref(type: string, value: string) {
    const v = value.trim();
    if (!v) return '';
    if (type === 'article') {
      return `/help.html?id=${encodeURIComponent(v)}`;
    }
    if (type === 'solution') {
      return `/solution.html?id=${encodeURIComponent(v)}`;
    }
    return v;
  }

  private normalizeFooterColumns(raw: unknown) {
    const defaults = this.defaultFooterColumns().map((col) => ({
      ...col,
      links: col.links.map((l) => ({
        ...l,
        href: this.resolveFooterHref(l.type, l.value),
      })),
    }));
    if (!Array.isArray(raw) || !raw.length) return defaults;
    return raw.slice(0, 3).map((col: any, i: number) => {
      const fallback = defaults[i] || defaults[0];
      const links = Array.isArray(col?.links)
        ? col.links
            .slice(0, 8)
            .map((link: any) => {
              const type = ['article', 'solution', 'url'].includes(link?.type)
                ? String(link.type)
                : 'url';
              const value = String(link?.value || '').trim();
              const label = String(link?.label || '').trim();
              const href = this.resolveFooterHref(type, value);
              if (!label || !href) return null;
              return { label, type, value, href };
            })
            .filter(Boolean)
        : fallback.links;
      return {
        title: String(col?.title || fallback.title).trim() || fallback.title,
        showServiceHours: Boolean(
          col?.showServiceHours ?? fallback.showServiceHours
        ),
        links: links.length ? links : fallback.links,
      };
    });
  }

  async getHomeConfig() {
    return this.settingService.get('home_config');
  }

  async listAds(slot?: string) {
    const where = [`status = 1`, `(start_at IS NULL OR start_at <= CURDATE())`, `(end_at IS NULL OR end_at >= CURDATE())`];
    const params: any[] = [];
    if (slot?.trim()) {
      where.push('slot = ?');
      params.push(slot.trim());
    }
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, title, slot, image_url, link_url, video_url, start_at, end_at, sort
       FROM ad_item
       WHERE ${where.join(' AND ')}
       ORDER BY sort ASC, updated_at DESC`
    , params);
    const slotLabel = await this.settingService.getAdSlotLabelMap();
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      slot: r.slot,
      slotLabel: slotLabel[r.slot] || r.slot,
      imageUrl: r.image_url,
      linkUrl: r.link_url,
      videoUrl: r.video_url || null,
      startAt: r.start_at,
      endAt: r.end_at,
      sort: r.sort,
    }));
  }

  async listSolutionCategories() {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, name, sort FROM solution_category WHERE status = 1 ORDER BY sort ASC, created_at ASC`
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      sort: r.sort,
    }));
  }

  async listSolutions(query: {
    categoryId?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
    const where = ['s.status = 1'];
    const params: any[] = [];
    if (query.categoryId?.trim()) {
      where.push('s.category_id = ?');
      params.push(query.categoryId.trim());
    }
    const keyword = String(query.keyword || '').trim();
    if (keyword) {
      where.push('(s.title LIKE ? OR s.summary LIKE ?)');
      const like = `%${keyword}%`;
      params.push(like, like);
    }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM solution s ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT s.id, s.title, s.category_id, s.summary, s.cover_url, s.cover_key, s.created_at, s.updated_at, c.name AS category_name
       FROM solution s
       LEFT JOIN solution_category c ON c.id = s.category_id
       ${whereSql}
       ORDER BY s.updated_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    const list = [];
    for (const r of rows) {
      let coverUrl = r.cover_url || null;
      if (r.cover_key) {
        try {
          coverUrl = await this.uploadService.signUrl(
            String(r.cover_key),
            7 * 24 * 3600
          );
        } catch {
          /* keep cover_url */
        }
      }
      list.push({
        id: r.id,
        title: r.title,
        categoryId: r.category_id,
        categoryName: r.category_name || '',
        summary: r.summary,
        coverUrl,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    }
    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  async getSolution(id: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT s.*, c.name AS category_name
       FROM solution s
       LEFT JOIN solution_category c ON c.id = s.category_id
       WHERE s.id = ? AND s.status = 1 LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '方案不存在或未发布');
    const r = rows[0];
    let coverUrl = r.cover_url || null;
    if (r.cover_key) {
      try {
        coverUrl = await this.uploadService.signUrl(
          String(r.cover_key),
          7 * 24 * 3600
        );
      } catch {
        /* keep */
      }
    }
    return {
      id: r.id,
      title: r.title,
      categoryId: r.category_id,
      categoryName: r.category_name || '',
      summary: r.summary,
      content: r.content,
      coverUrl,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async listArticles(query: { category?: string; page?: number; pageSize?: number }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
    const where = ['status = 1'];
    const params: any[] = [];
    if (query.category?.trim()) {
      where.push('category = ?');
      params.push(query.category.trim());
    }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM article ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, title, category, content, updated_at, created_at
       FROM article ${whereSql}
       ORDER BY updated_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    return {
      list: rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        content: r.content,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
      total,
      page,
      pageSize,
    };
  }

  async getArticle(id: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, title, category, content, created_at, updated_at
       FROM article WHERE id = ? AND status = 1 LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '文章不存在或未发布');
    const r = rows[0];
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      content: r.content,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async createCaptchaChallenge() {
    return this.captchaService.createChallenge();
  }

  async verifyCaptchaChallenge(challengeId: string, answer: string) {
    return this.captchaService.verifyChallenge(challengeId, answer);
  }

  async getPageByPath(path: string) {
    const p = String(path || '').trim();
    if (!p.startsWith('/')) {
      throw new BizError(ErrorCode.VALIDATION, '路径需以 / 开头');
    }
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, title, path, content, updated_at
       FROM cms_page WHERE path = ? AND status = 1 LIMIT 1`,
      [p]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '页面不存在或未发布');
    const r = rows[0];
    return {
      id: r.id,
      title: r.title,
      path: r.path,
      content: r.content,
      updatedAt: r.updated_at,
    };
  }

  /**
   * 官网合作咨询留资：只读线索，不进入签约转化
   */
  async submitCoopLead(input: {
    contactName: string;
    phone: string;
    city: string;
    monthlyVolume: string;
    industryNeed?: string;
    captchaToken: string;
    ip?: string;
  }) {
    await this.captchaService.assertValid(input.captchaToken);

    const contactName = String(input.contactName || '').trim();
    const phone = String(input.phone || '').trim();
    const city = String(input.city || '').trim();
    const monthlyVolume = String(input.monthlyVolume || '').trim();
    const industryNeed = String(input.industryNeed || '').trim() || null;

    if (!contactName) throw new BizError(ErrorCode.VALIDATION, '请填写称呼');
    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '请填写正确的手机号');
    }
    if (!city) throw new BizError(ErrorCode.VALIDATION, '请填写城市');
    if (!monthlyVolume) throw new BizError(ErrorCode.VALIDATION, '请选择月打印量');

    const ip = input.ip || 'unknown';
    const limitKey = `web:coop:ip:${ip}`;
    const count = Number((await this.redisService.get(limitKey)) || '0');
    if (count >= 10) {
      throw new BizError(ErrorCode.RATE_LIMIT, '提交过于频繁，请稍后再试');
    }

    const code = await this.nextLeadCode();
    const id = newId('lead');
    await this.mysqlService.execute(
      `INSERT INTO lead_intent
        (id, code, source, contact_name, phone, city, monthly_volume, industry_need, devices_json,
         follow_status, read_only)
       VALUES (?, ?, 'web_coop', ?, ?, ?, ?, ?, NULL, 'pending', 1)`,
      [id, code, contactName, phone, city, monthlyVolume, industryNeed]
    );

    if (count === 0) {
      await this.redisService.setex(limitKey, 3600, '1');
    } else {
      await this.redisService.incr(limitKey);
    }

    return { id, code };
  }

  private async nextLeadCode() {
    for (let i = 0; i < 5; i++) {
      const code = `LZ${ymd()}${randomDigits(4)}`;
      const rows = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id FROM lead_intent WHERE code = ? LIMIT 1`,
        [code]
      );
      if (!rows.length) return code;
    }
    return `LZ${ymd()}${randomDigits(6)}`;
  }
}
