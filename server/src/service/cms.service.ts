import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { SettingService } from './setting.service';
import { UploadService } from './upload.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';
import { FieldLimit } from '../common/field-limits';

type Dict = Record<string, any>;

function assertLen(value: string | null | undefined, max: number, label: string) {
  if (value != null && String(value).length > max) {
    throw new BizError(ErrorCode.VALIDATION, `${label}不能超过 ${max} 字`);
  }
}

@Provide()
export class CmsService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  settingService: SettingService;

  @Inject()
  uploadService: UploadService;

  // —— 行业分类 ——
  async listSolutionCategories() {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT c.*,
        (SELECT COUNT(1) FROM solution s WHERE s.category_id = c.id) AS solution_count
       FROM solution_category c ORDER BY c.sort ASC, c.created_at ASC`
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      sort: r.sort,
      status: r.status,
      solutionCount: Number(r.solution_count || 0),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  async getSolutionCategory(id: string) {
    return this.getOne('solution_category', id, (r) => this.mapCategory(r));
  }

  async saveSolutionCategory(id: string | null, input: Dict) {
    const name = String(input.name || '').trim();
    if (!name) throw new BizError(ErrorCode.VALIDATION, '分类名称不能为空');
    assertLen(name, FieldLimit.name, '分类名称');
    const sort = Number(input.sort ?? 0);
    const status = input.status === 0 ? 0 : 1;
    if (id) {
      await this.mysqlService.execute(
        `UPDATE solution_category SET name=?, sort=?, status=?, updated_at=NOW() WHERE id=?`,
        [name, sort, status, id]
      );
      return this.getSolutionCategory(id);
    }
    const newIdVal = newId('scat');
    try {
      await this.mysqlService.execute(
        `INSERT INTO solution_category (id,name,sort,status) VALUES (?,?,?,?)`,
        [newIdVal, name, sort, status]
      );
    } catch (e: any) {
      if (e?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '分类名称已存在');
      }
      throw e;
    }
    return this.getSolutionCategory(newIdVal);
  }

  async setSolutionCategoryStatus(id: string, status: number) {
    await this.getSolutionCategory(id);
    const next = status === 0 ? 0 : 1;
    await this.mysqlService.execute(
      `UPDATE solution_category SET status=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getSolutionCategory(id);
  }

  async setSolutionCategorySort(id: string, sort: number) {
    await this.getSolutionCategory(id);
    const next = Number.isFinite(Number(sort)) ? Math.trunc(Number(sort)) : 0;
    await this.mysqlService.execute(
      `UPDATE solution_category SET sort=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getSolutionCategory(id);
  }

  async deleteSolutionCategory(id: string) {
    await this.getSolutionCategory(id);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS cnt FROM solution WHERE category_id = ?`,
      [id]
    );
    if (Number(rows[0]?.cnt || 0) > 0) {
      throw new BizError(ErrorCode.VALIDATION, '该分类下仍有方案，无法删除');
    }
    await this.mysqlService.execute(
      `DELETE FROM solution_category WHERE id = ?`,
      [id]
    );
  }

  // —— 方案 ——
  async listSolutions(query: Dict) {
    return this.paged(
      'solution',
      query,
      ['title', 'summary'],
      (r) => this.mapSolution(r),
      query.categoryId
        ? { sql: 'category_id = ?', params: [query.categoryId] }
        : undefined
    );
  }

  async saveSolution(id: string | null, input: Dict) {
    const title = String(input.title || '').trim();
    const categoryId = String(input.categoryId || '').trim();
    if (!title) throw new BizError(ErrorCode.VALIDATION, '方案标题不能为空');
    if (!categoryId) throw new BizError(ErrorCode.VALIDATION, '请选择行业分类');
    assertLen(title, FieldLimit.title, '方案标题');
    assertLen(input.summary, FieldLimit.summary, '摘要');
    assertLen(input.content, FieldLimit.richText, '正文');
    assertLen(input.coverUrl, FieldLimit.url, '封面地址');
    const summary = input.summary ?? null;
    const content = input.content ?? null;
    const coverUrl = input.coverUrl || null;
    const coverKey = input.coverKey || null;
    const status = input.status === 0 ? 0 : 1;
    if (id) {
      await this.mysqlService.execute(
        `UPDATE solution SET title=?, category_id=?, summary=?, content=?, cover_url=?, cover_key=?, status=?, updated_at=NOW() WHERE id=?`,
        [title, categoryId, summary, content, coverUrl, coverKey, status, id]
      );
      return this.getSolution(id);
    }
    const newIdVal = newId('sol');
    await this.mysqlService.execute(
      `INSERT INTO solution (id,title,category_id,summary,content,cover_url,cover_key,status) VALUES (?,?,?,?,?,?,?,?)`,
      [newIdVal, title, categoryId, summary, content, coverUrl, coverKey, status]
    );
    return this.getSolution(newIdVal);
  }

  async getSolution(id: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT s.*, c.name AS category_name
       FROM solution s LEFT JOIN solution_category c ON c.id = s.category_id
       WHERE s.id=? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '方案不存在');
    return this.mapSolution(rows[0]);
  }

  async setSolutionStatus(id: string, status: number) {
    await this.getSolution(id);
    const next = status === 0 ? 0 : 1;
    await this.mysqlService.execute(
      `UPDATE solution SET status=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getSolution(id);
  }

  async deleteSolution(id: string) {
    await this.getSolution(id);
    await this.mysqlService.execute(`DELETE FROM solution WHERE id = ?`, [id]);
  }

  // —— 广告 ——
  async listAds(query: Dict) {
    const slotLabels = await this.settingService.getAdSlotLabelMap();
    let extra: { sql: string; params: any[] } | undefined;
    if (query.slot) {
      extra = { sql: 'slot = ?', params: [query.slot] };
    } else if (query.channel === 'web' || query.channel === 'mp') {
      const { slots } = await this.settingService.getAdSlots();
      const values = slots
        .filter((s) => s.channel === query.channel)
        .map((s) => s.value);
      if (!values.length) {
        return { list: [], total: 0, page: 1, pageSize: 20 };
      }
      extra = {
        sql: `slot IN (${values.map(() => '?').join(',')})`,
        params: values,
      };
    }
    return this.paged(
      'ad_item',
      query,
      ['title'],
      (r) => this.mapAd(r, slotLabels),
      extra
    );
  }

  async saveAd(id: string | null, input: Dict) {
    const title = String(input.title || '').trim();
    const slot = String(input.slot || '').trim();
    if (!title) throw new BizError(ErrorCode.VALIDATION, '广告标题不能为空');
    if (!slot) throw new BizError(ErrorCode.VALIDATION, '请选择广告位');
    assertLen(title, FieldLimit.title, '广告标题');
    assertLen(input.imageUrl, FieldLimit.url, '图片地址');
    assertLen(input.linkUrl, FieldLimit.url, '链接');
    assertLen(input.videoKey, 255, '视频文件');
    const imageUrlRaw = String(input.imageUrl || '').trim();
    const imageUrl =
      imageUrlRaw && imageUrlRaw.length <= FieldLimit.url ? imageUrlRaw : null;
    const videoUrlRaw = String(input.videoUrl || '').trim();
    const videoUrl =
      videoUrlRaw && videoUrlRaw.length <= 1024 ? videoUrlRaw : null;
    const vals = [
      title,
      slot,
      imageUrl,
      input.imageKey || null,
      input.linkUrl || null,
      videoUrl,
      input.videoKey || null,
      input.startAt || null,
      input.endAt || null,
      input.status === 0 ? 0 : 1,
      Number(input.sort ?? 0),
    ];
    if (id) {
      await this.mysqlService.execute(
        `UPDATE ad_item SET title=?, slot=?, image_url=?, image_key=?, link_url=?, video_url=?, video_key=?, start_at=?, end_at=?, status=?, sort=?, updated_at=NOW() WHERE id=?`,
        [...vals, id]
      );
      return this.getAd(id);
    }
    const newIdVal = newId('ad');
    await this.mysqlService.execute(
      `INSERT INTO ad_item (id,title,slot,image_url,image_key,link_url,video_url,video_key,start_at,end_at,status,sort)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [newIdVal, ...vals]
    );
    return this.getAd(newIdVal);
  }

  async getAd(id: string) {
    const slotLabels = await this.settingService.getAdSlotLabelMap();
    return this.getOne('ad_item', id, (r) => this.mapAd(r, slotLabels));
  }

  async setAdStatus(id: string, status: number) {
    await this.getAd(id);
    const next = status === 0 ? 0 : 1;
    await this.mysqlService.execute(
      `UPDATE ad_item SET status=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getAd(id);
  }

  async setAdSort(id: string, sort: number) {
    await this.getAd(id);
    const next = Number.isFinite(Number(sort)) ? Math.trunc(Number(sort)) : 0;
    await this.mysqlService.execute(
      `UPDATE ad_item SET sort=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getAd(id);
  }

  async deleteAd(id: string) {
    await this.getAd(id);
    await this.mysqlService.execute(`DELETE FROM ad_item WHERE id = ?`, [id]);
  }

  // —— 文章 ——
  async listArticles(query: Dict) {
    const catLabels = await this.settingService.getArticleCategoryLabelMap();
    return this.paged(
      'article',
      query,
      ['title'],
      (r) => this.mapArticle(r, catLabels),
      query.category ? { sql: 'category = ?', params: [query.category] } : undefined
    );
  }

  async saveArticle(id: string | null, input: Dict) {
    const title = String(input.title || '').trim();
    if (!title) throw new BizError(ErrorCode.VALIDATION, '文章标题不能为空');
    assertLen(title, FieldLimit.title, '文章标题');
    assertLen(input.content, FieldLimit.richText, '正文');
    const category = String(input.category || 'help');
    const content = input.content ?? null;
    const status = input.status === 0 ? 0 : 1;
    if (id) {
      await this.mysqlService.execute(
        `UPDATE article SET title=?, category=?, content=?, status=?, updated_at=NOW() WHERE id=?`,
        [title, category, content, status, id]
      );
      return this.getArticle(id);
    }
    const newIdVal = newId('art');
    await this.mysqlService.execute(
      `INSERT INTO article (id,title,category,content,status) VALUES (?,?,?,?,?)`,
      [newIdVal, title, category, content, status]
    );
    return this.getArticle(newIdVal);
  }

  async getArticle(id: string) {
    const catLabels = await this.settingService.getArticleCategoryLabelMap();
    return this.getOne('article', id, (r) => this.mapArticle(r, catLabels));
  }

  async setArticleStatus(id: string, status: number) {
    await this.getArticle(id);
    const next = status === 0 ? 0 : 1;
    await this.mysqlService.execute(
      `UPDATE article SET status=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getArticle(id);
  }

  async deleteArticle(id: string) {
    await this.getArticle(id);
    await this.mysqlService.execute(`DELETE FROM article WHERE id = ?`, [id]);
  }

  // —— 单页 ——
  async listPages(query: Dict) {
    return this.paged('cms_page', query, ['title', 'path'], (r) =>
      this.mapPage(r)
    );
  }

  async savePage(id: string | null, input: Dict) {
    const title = String(input.title || '').trim();
    const path = String(input.path || '').trim();
    if (!title) throw new BizError(ErrorCode.VALIDATION, '页面标题不能为空');
    if (!path.startsWith('/')) {
      throw new BizError(ErrorCode.VALIDATION, '路径需以 / 开头');
    }
    assertLen(title, FieldLimit.title, '页面标题');
    assertLen(path, FieldLimit.path, '路径');
    assertLen(input.content, FieldLimit.richText, '正文');
    const content = input.content ?? null;
    const status = input.status === 0 ? 0 : 1;
    if (id) {
      try {
        await this.mysqlService.execute(
          `UPDATE cms_page SET title=?, path=?, content=?, status=?, updated_at=NOW() WHERE id=?`,
          [title, path, content, status, id]
        );
      } catch (e: any) {
        if (e?.code === 'ER_DUP_ENTRY') {
          throw new BizError(ErrorCode.VALIDATION, '路径已存在');
        }
        throw e;
      }
      return this.getPage(id);
    }
    const newIdVal = newId('page');
    try {
      await this.mysqlService.execute(
        `INSERT INTO cms_page (id,title,path,content,status) VALUES (?,?,?,?,?)`,
        [newIdVal, title, path, content, status]
      );
    } catch (e: any) {
      if (e?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '路径已存在');
      }
      throw e;
    }
    return this.getPage(newIdVal);
  }

  async getPage(id: string) {
    return this.getOne('cms_page', id, (r) => this.mapPage(r));
  }

  async setPageStatus(id: string, status: number) {
    await this.getPage(id);
    const next = status === 0 ? 0 : 1;
    await this.mysqlService.execute(
      `UPDATE cms_page SET status=?, updated_at=NOW() WHERE id=?`,
      [next, id]
    );
    return this.getPage(id);
  }

  async deletePage(id: string) {
    await this.getPage(id);
    await this.mysqlService.execute(`DELETE FROM cms_page WHERE id = ?`, [id]);
  }

  // —— 站内信 ——
  async listMessages(query: Dict) {
    const extraParts: string[] = [`category <> 'order'`];
    const extraParams: any[] = [];
    if (query.status) {
      extraParts.push('status = ?');
      extraParams.push(query.status);
    }
    return this.paged(
      'inbox_message',
      query,
      ['title'],
      (r) => this.mapMessage(r),
      { sql: extraParts.join(' AND '), params: extraParams }
    );
  }

  async getMessage(id: string) {
    return this.getOne('inbox_message', id, (r) => this.mapMessage(r));
  }

  async saveMessage(id: string | null, input: Dict) {
    const title = String(input.title || '').trim();
    if (!title) throw new BizError(ErrorCode.VALIDATION, '标题不能为空');
    assertLen(title, FieldLimit.title, '标题');
    assertLen(input.content, FieldLimit.richText, '内容');
    const audience = 'all';
    let category = String(input.category || 'platform');
    if (!['platform', 'system'].includes(category)) {
      throw new BizError(ErrorCode.VALIDATION, '类型仅支持平台公告或系统通知');
    }
    const content = input.content ?? null;
    let status = String(input.status || 'draft');
    if (!['draft', 'sent'].includes(status)) status = 'draft';
    const sentAt = status === 'sent' ? new Date() : null;
    if (id) {
      const current = await this.getMessage(id);
      if (current.status === 'sent') {
        throw new BizError(
          ErrorCode.VALIDATION,
          '已发送的站内信不可再编辑，请新建'
        );
      }
      await this.mysqlService.execute(
        `UPDATE inbox_message SET title=?, audience=?, category=?, content=?, status=?, sent_at=IFNULL(?, sent_at), updated_at=NOW() WHERE id=?`,
        [title, audience, category, content, status, sentAt, id]
      );
      return this.getMessage(id);
    }
    const newIdVal = newId('msg');
    await this.mysqlService.execute(
      `INSERT INTO inbox_message (id,title,audience,category,content,status,sent_at) VALUES (?,?,?,?,?,?,?)`,
      [newIdVal, title, audience, category, content, status, sentAt]
    );
    return this.getMessage(newIdVal);
  }

  /** 草稿 → 已发送（写 sent_at）；已发送幂等返回 */
  async sendMessage(id: string) {
    const current = await this.getMessage(id);
    if (current.status === 'sent') return current;
    await this.mysqlService.execute(
      `UPDATE inbox_message SET status='sent', sent_at=NOW(), updated_at=NOW() WHERE id=?`,
      [id]
    );
    return this.getMessage(id);
  }

  async deleteMessage(id: string) {
    const current = await this.getMessage(id);
    if (current.status === 'sent') {
      throw new BizError(ErrorCode.VALIDATION, '已发送的站内信不可删除');
    }
    await this.mysqlService.execute(
      `DELETE FROM inbox_message WHERE id = ?`,
      [id]
    );
  }

  // —— 反馈 ——
  async listFeedback(query: Dict) {
    return this.paged(
      'user_feedback',
      query,
      ['content', 'contact'],
      (r) => this.mapFeedback(r),
      query.status ? { sql: 'status = ?', params: [query.status] } : undefined
    );
  }

  async handleFeedback(id: string, input: Dict) {
    const status = String(input.status || 'done');
    if (!['pending', 'done'].includes(status)) {
      throw new BizError(ErrorCode.VALIDATION, '状态不合法');
    }
    assertLen(input.replyNote, FieldLimit.note, '处理说明');
    await this.getOne('user_feedback', id, (r) => r);
    await this.mysqlService.execute(
      `UPDATE user_feedback SET status=?, reply_note=?, updated_at=NOW() WHERE id=?`,
      [status, input.replyNote ?? null, id]
    );
    return this.getOne('user_feedback', id, (r) => this.mapFeedback(r));
  }

  // —— helpers ——
  private async paged(
    table: string,
    query: Dict,
    keywordFields: string[],
    mapper: (r: RowDataPacket) => any,
    extra?: { sql: string; params: any[] }
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = [];
    const params: any[] = [];
    if (extra) {
      where.push(extra.sql);
      params.push(...extra.params);
    }
    if (query.status === 0 || query.status === 1) {
      where.push('status = ?');
      params.push(query.status);
    }
    if (query.keyword?.trim() && keywordFields.length) {
      where.push(
        `(${keywordFields.map((f) => `${f} LIKE ?`).join(' OR ')})`
      );
      const kw = `%${query.keyword.trim()}%`;
      keywordFields.forEach(() => params.push(kw));
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM ${table} ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT * FROM ${table} ${whereSql} ORDER BY ${
        table === 'ad_item' ? 'sort ASC, updated_at DESC' : 'updated_at DESC'
      } LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    // enrich solutions with category name
    if (table === 'solution' && rows.length) {
      const cats = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id, name FROM solution_category`
      );
      const map = Object.fromEntries(cats.map((c) => [c.id, c.name]));
      rows.forEach((r) => {
        r.category_name = map[r.category_id] || '';
      });
    }
    return {
      list: await Promise.all(rows.map((r) => Promise.resolve(mapper(r)))),
      total,
      page,
      pageSize,
    };
  }

  private async getOne(
    table: string,
    id: string,
    mapper: (r: RowDataPacket) => any
  ) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT * FROM ${table} WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '记录不存在');
    return Promise.resolve(mapper(rows[0]));
  }

  private mapCategory(r: RowDataPacket) {
    return {
      id: r.id,
      name: r.name,
      sort: r.sort,
      status: r.status,
      solutionCount:
        r.solution_count == null ? undefined : Number(r.solution_count),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private async mapSolution(r: RowDataPacket) {
    return {
      id: r.id,
      title: r.title,
      categoryId: r.category_id,
      categoryName: r.category_name || '',
      summary: r.summary,
      content: await this.uploadService.resolveHtmlMediaUrls(r.content),
      coverUrl: await this.uploadService.resolveUrl(r.cover_key, r.cover_url),
      coverKey: r.cover_key || null,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private async mapAd(r: RowDataPacket, slotLabels: Record<string, string> = {}) {
    return {
      id: r.id,
      title: r.title,
      slot: r.slot,
      slotLabel: slotLabels[r.slot] || r.slot,
      imageUrl: await this.uploadService.resolveUrl(r.image_key, r.image_url),
      imageKey: r.image_key,
      linkUrl: r.link_url,
      videoUrl: await this.uploadService.resolveUrl(r.video_key, r.video_url),
      videoKey: r.video_key || null,
      startAt: r.start_at,
      endAt: r.end_at,
      status: r.status,
      sort: r.sort,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private async mapArticle(
    r: RowDataPacket,
    catLabels: Record<string, string> = {}
  ) {
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      categoryLabel: catLabels[r.category] || r.category,
      content: await this.uploadService.resolveHtmlMediaUrls(r.content),
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private async mapPage(r: RowDataPacket) {
    return {
      id: r.id,
      title: r.title,
      path: r.path,
      content: await this.uploadService.resolveHtmlMediaUrls(r.content),
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private async mapMessage(r: RowDataPacket) {
    const audienceLabel: Record<string, string> = {
      all: '全部受众',
      order_users: '订单用户',
    };
    const statusLabel: Record<string, string> = {
      draft: '草稿',
      sent: '已发送',
    };
    const categoryLabel: Record<string, string> = {
      platform: '平台公告',
      system: '系统通知',
      order: '订单消息',
    };
    const category = r.category || 'platform';
    return {
      id: r.id,
      title: r.title,
      audience: r.audience,
      audienceLabel: audienceLabel[r.audience] || r.audience,
      category,
      categoryLabel: categoryLabel[category] || category,
      content: await this.uploadService.resolveHtmlMediaUrls(r.content),
      status: r.status,
      statusLabel: statusLabel[r.status] || r.status,
      sentAt: r.sent_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapFeedback(r: RowDataPacket) {
    const sourceLabel: Record<string, string> = { mp: '小程序', web: '官网' };
    const statusLabel: Record<string, string> = {
      pending: '待处理',
      done: '已处理',
    };
    return {
      id: r.id,
      source: r.source,
      sourceLabel: sourceLabel[r.source] || r.source,
      content: r.content,
      contact: r.contact,
      status: r.status,
      statusLabel: statusLabel[r.status] || r.status,
      replyNote: r.reply_note,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
