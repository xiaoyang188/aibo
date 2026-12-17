import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { DeviceCategoryService } from './device-category.service';
import { RegionService } from './region.service';
import { UploadService } from './upload.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';

export interface DeviceRow extends RowDataPacket {
  id: string;
  name: string;
  category_id: string;
  monthly_rent: string | number;
  status: number;
  regions_json: any;
  cover_key: string | null;
  cover_url: string | null;
  gallery_json: any;
  detail_html: string | null;
  specs_json: any;
  created_at: Date;
  updated_at: Date;
  category_name?: string;
}

export interface DeviceGalleryItem {
  type: 'image' | 'video';
  key?: string | null;
  url: string;
  posterKey?: string | null;
  posterUrl?: string | null;
}

export interface DeviceVideo {
  key?: string | null;
  url: string;
  posterKey?: string | null;
  posterUrl?: string | null;
}

@Provide()
export class DeviceService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  deviceCategoryService: DeviceCategoryService;

  @Inject()
  regionService: RegionService;

  @Inject()
  uploadService: UploadService;

  async list(query: {
    categoryId?: string;
    status?: number;
    keyword?: string;
    city?: string;
    ids?: string[] | string;
    page?: number;
    pageSize?: number;
    sort?: string;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = [];
    const params: any[] = [];

    const ids = (Array.isArray(query.ids) ? query.ids : String(query.ids || '').split(','))
      .map((id) => String(id || '').trim())
      .filter((id) => /^[a-zA-Z0-9_-]{1,64}$/.test(id))
      .slice(0, 20);
    if (ids.length) {
      where.push(`d.id IN (${ids.map(() => '?').join(',')})`);
      params.push(...ids);
    }

    if (query.categoryId) {
      where.push('d.category_id = ?');
      params.push(query.categoryId);
    }
    if (query.status === 0 || query.status === 1) {
      where.push('d.status = ?');
      params.push(query.status);
    }
    if (query.keyword?.trim()) {
      where.push('d.name LIKE ?');
      params.push(`%${query.keyword.trim()}%`);
    }
    const city = (query.city || '').trim();
    if (city) {
      const regionNames =
        await this.regionService.findRegionNamesCoveringCity(city);
      const matchParts = ['JSON_CONTAINS(d.regions_json, CAST(? AS JSON), "$")'];
      const matchParams: string[] = [JSON.stringify(city)];
      for (const regionName of regionNames) {
        matchParts.push('JSON_CONTAINS(d.regions_json, CAST(? AS JSON), "$")');
        matchParams.push(JSON.stringify(regionName));
      }
      where.push(`(${matchParts.join(' OR ')})`);
      params.push(...matchParams);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orderBy =
      query.sort === 'rent_asc'
        ? 'd.monthly_rent ASC, d.updated_at DESC'
        : query.sort === 'rent_desc'
          ? 'd.monthly_rent DESC, d.updated_at DESC'
          : 'd.updated_at DESC';

    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM device d ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const listParams = [...params, pageSize, (page - 1) * pageSize];
    const rows = await this.mysqlService.query<DeviceRow[]>(
      `SELECT d.*, c.name AS category_name
       FROM device d
       LEFT JOIN device_category c ON c.id = d.category_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      listParams
    );

    return {
      list: await Promise.all(rows.map((r) => this.toDto(r))),
      total,
      page,
      pageSize,
    };
  }

  async getById(id: string) {
    const rows = await this.mysqlService.query<DeviceRow[]>(
      `SELECT d.*, c.name AS category_name
       FROM device d
       LEFT JOIN device_category c ON c.id = d.category_id
       WHERE d.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '设备不存在');
    return this.toDto(rows[0]);
  }

  async create(input: {
    name: string;
    categoryId: string;
    monthlyRent: number;
    status?: number;
    regions?: string[];
    coverKey?: string | null;
    coverUrl?: string | null;
    gallery?: DeviceGalleryItem[];
    video?: DeviceVideo | null;
    detailHtml?: string;
    specs?: { label: string; value: string }[];
  }) {
    const name = (input.name || '').trim();
    if (!name) throw new BizError(ErrorCode.VALIDATION, '型号名称不能为空');
    if (!input.categoryId) {
      throw new BizError(ErrorCode.VALIDATION, '请选择设备分类');
    }
    await this.deviceCategoryService.getById(input.categoryId);

    const monthlyRent = Number(input.monthlyRent);
    if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
      throw new BizError(ErrorCode.VALIDATION, '月租金额不合法');
    }

    const coverUrl = String(input.coverUrl || '').trim();
    if (!coverUrl) {
      throw new BizError(ErrorCode.VALIDATION, '请上传设备主图');
    }

    const regions = this.normalizeRegions(input.regions);
    const specs = this.normalizeSpecs(input.specs);
    const images = this.normalizeImages(input.gallery);
    if (!images.length) {
      throw new BizError(ErrorCode.VALIDATION, '请至少上传一张设备图册');
    }
    const video = this.normalizeVideo(input.video);
    const gallery = this.mergeGalleryStorage(video, images);
    const id = newId('dev');
    const coverKey = input.coverKey || this.uploadService.extractKeyFromUrl(coverUrl);
    try {
      await this.mysqlService.execute(
        `INSERT INTO device
          (id, name, category_id, monthly_rent, status, regions_json, cover_key, cover_url, gallery_json, detail_html, specs_json)
         VALUES (?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, CAST(? AS JSON), ?, CAST(? AS JSON))`,
        [
          id,
          name,
          input.categoryId,
          monthlyRent,
          input.status === 0 ? 0 : 1,
          JSON.stringify(regions),
          coverKey,
          this.persistCoverUrl(coverKey, coverUrl),
          JSON.stringify(this.compactGallery(gallery)),
          input.detailHtml || null,
          JSON.stringify(specs),
        ]
      );
    } catch (err: any) {
      this.rethrowDeviceDbError(err);
    }
    return this.getById(id);
  }

  async update(
    id: string,
    input: {
      name?: string;
      categoryId?: string;
      monthlyRent?: number;
      status?: number;
      regions?: string[];
      coverKey?: string | null;
      coverUrl?: string | null;
      gallery?: DeviceGalleryItem[] | null;
      video?: DeviceVideo | null;
      detailHtml?: string | null;
      specs?: { label: string; value: string }[] | null;
    }
  ) {
    const current = await this.getById(id);
    const fields: string[] = [];
    const params: any[] = [];

    if (input.name != null) {
      const name = input.name.trim();
      if (!name) throw new BizError(ErrorCode.VALIDATION, '型号名称不能为空');
      fields.push('name = ?');
      params.push(name);
    }
    if (input.categoryId != null) {
      await this.deviceCategoryService.getById(input.categoryId);
      fields.push('category_id = ?');
      params.push(input.categoryId);
    }
    if (input.monthlyRent != null) {
      const monthlyRent = Number(input.monthlyRent);
      if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
        throw new BizError(ErrorCode.VALIDATION, '月租金额不合法');
      }
      fields.push('monthly_rent = ?');
      params.push(monthlyRent);
    }
    if (input.status != null) {
      fields.push('status = ?');
      params.push(input.status === 0 ? 0 : 1);
    }
    if (input.regions != null) {
      fields.push('regions_json = CAST(? AS JSON)');
      params.push(JSON.stringify(this.normalizeRegions(input.regions)));
    }
    if (input.coverKey !== undefined) {
      fields.push('cover_key = ?');
      params.push(input.coverKey);
    }
    if (input.coverUrl !== undefined) {
      const coverUrl = String(input.coverUrl || '').trim();
      if (!coverUrl) {
        throw new BizError(ErrorCode.VALIDATION, '请上传设备主图');
      }
      const coverKey =
        input.coverKey !== undefined && input.coverKey
          ? input.coverKey
          : current.coverKey || this.uploadService.extractKeyFromUrl(coverUrl);
      fields.push('cover_url = ?');
      params.push(this.persistCoverUrl(coverKey, coverUrl));
    }
    if (input.gallery !== undefined || input.video !== undefined) {
      const images =
        input.gallery !== undefined
          ? this.normalizeImages(input.gallery)
          : (current.gallery || []).filter((item) => item.type === 'image');
      if (!images.length) {
        throw new BizError(ErrorCode.VALIDATION, '请至少上传一张设备图册');
      }
      const video =
        input.video !== undefined
          ? this.normalizeVideo(input.video)
          : current.video || null;
      const gallery = this.mergeGalleryStorage(video, images);
      fields.push('gallery_json = CAST(? AS JSON)');
      params.push(JSON.stringify(this.compactGallery(gallery)));
    }
    if (input.detailHtml !== undefined) {
      fields.push('detail_html = ?');
      params.push(input.detailHtml);
    }
    if (input.specs !== undefined) {
      fields.push('specs_json = CAST(? AS JSON)');
      params.push(JSON.stringify(this.normalizeSpecs(input.specs || [])));
    }

    if (!fields.length) return current;
    params.push(id);
    try {
      await this.mysqlService.execute(
        `UPDATE device SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        params
      );
    } catch (err: any) {
      this.rethrowDeviceDbError(err);
    }
    return this.getById(id);
  }

  async setStatus(id: string, status: number) {
    return this.update(id, { status: status === 0 ? 0 : 1 });
  }

  async delete(id: string) {
    await this.getById(id);
    await this.mysqlService.execute(
      `DELETE FROM mp_cart_item WHERE device_id = ?`,
      [id]
    );
    await this.mysqlService.execute(`DELETE FROM device WHERE id = ?`, [id]);
  }

  private normalizeImages(items?: DeviceGalleryItem[] | null): DeviceGalleryItem[] {
    if (!Array.isArray(items)) return [];
    const list: DeviceGalleryItem[] = [];
    for (const item of items) {
      if (item?.type === 'video') continue;
      const url = String(item?.url || '').trim();
      if (!url) continue;
      list.push({
        type: 'image',
        key: item?.key ? String(item.key) : null,
        url,
        posterKey: null,
        posterUrl: null,
      });
      if (list.length >= 9) break;
    }
    return list;
  }

  private normalizeVideo(item?: DeviceVideo | null): DeviceVideo | null {
    if (!item) return null;
    const url = String(item.url || '').trim();
    if (!url) return null;
    return {
      key: item.key ? String(item.key) : null,
      url,
      posterKey: item.posterKey ? String(item.posterKey) : null,
      posterUrl: item.posterUrl ? String(item.posterUrl) : null,
    };
  }

  private compactFileUrl(key?: string | null, url?: string | null) {
    const u = String(url || '').trim();
    if (u.length <= 500) return u;
    return String(key || '').trim() || u.slice(0, 500);
  }

  private persistCoverUrl(key?: string | null, url?: string | null) {
    return this.compactFileUrl(key, url);
  }

  private compactGallery(items: DeviceGalleryItem[]): DeviceGalleryItem[] {
    return items.map((item) => ({
      ...item,
      url: this.compactFileUrl(item.key, item.url),
      posterUrl: item.posterUrl
        ? this.compactFileUrl(item.posterKey, item.posterUrl)
        : null,
    }));
  }

  private rethrowDeviceDbError(err: any): never {
    const code = err?.code;
    const msg = String(err?.message || '');
    if (code === 'ER_BAD_FIELD_ERROR' || /Unknown column/i.test(msg)) {
      if (/specs_json/i.test(msg)) {
        throw new BizError(
          ErrorCode.VALIDATION,
          '设备参数字段未就绪，请先执行数据库脚本 025_device_specs.sql'
        );
      }
      if (/gallery_json/i.test(msg)) {
        throw new BizError(
          ErrorCode.VALIDATION,
          '设备图册字段未就绪，请先执行数据库脚本 032_device_gallery.sql'
        );
      }
      throw new BizError(ErrorCode.VALIDATION, `数据库字段缺失：${msg}`);
    }
    if (code === 'ER_DATA_TOO_LONG' || /Data too long/i.test(msg)) {
      throw new BizError(ErrorCode.VALIDATION, '图片或视频地址过长，请重新上传');
    }
    throw err;
  }

  private mergeGalleryStorage(
    video: DeviceVideo | null,
    images: DeviceGalleryItem[]
  ): DeviceGalleryItem[] {
    const list: DeviceGalleryItem[] = [];
    if (video?.url) {
      list.push({
        type: 'video',
        key: video.key || null,
        url: video.url,
        posterKey: video.posterKey || null,
        posterUrl: video.posterUrl || null,
      });
    }
    for (const image of images) {
      list.push(image);
    }
    return list;
  }

  private splitGalleryStored(items: DeviceGalleryItem[]) {
    const video = items.find((item) => item.type === 'video') || null;
    const images = items.filter((item) => item.type === 'image');
    return { video, images };
  }

  private normalizeGallery(items?: DeviceGalleryItem[] | null): DeviceGalleryItem[] {
    if (!Array.isArray(items)) return [];
    const list: DeviceGalleryItem[] = [];
    for (const item of items) {
      const url = String(item?.url || '').trim();
      if (!url) continue;
      const type = item?.type === 'video' ? 'video' : 'image';
      list.push({
        type,
        key: item?.key ? String(item.key) : null,
        url,
        posterKey: item?.posterKey ? String(item.posterKey) : null,
        posterUrl: item?.posterUrl ? String(item.posterUrl) : null,
      });
      if (type === 'image' && list.filter((g) => g.type === 'image').length >= 9) {
        break;
      }
      if (list.length >= 10) break;
    }
    return list;
  }

  private parseGallery(raw: any): DeviceGalleryItem[] {
    let list: any[] = [];
    if (Array.isArray(raw)) list = raw;
    else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        return [];
      }
    }
    return this.normalizeGallery(
      list.map((item) => ({
        type: item?.type,
        key: item?.key ?? null,
        url: item?.url ?? '',
        posterKey: item?.posterKey ?? null,
        posterUrl: item?.posterUrl ?? null,
      }))
    );
  }

  private async resolveGallery(items: DeviceGalleryItem[]) {
    const resolved: DeviceGalleryItem[] = [];
    for (const item of items) {
      resolved.push({
        ...item,
        url: (await this.uploadService.resolveUrl(item.key, item.url)) || item.url,
        posterUrl:
          item.posterKey || item.posterUrl
            ? await this.uploadService.resolveUrl(item.posterKey, item.posterUrl)
            : null,
      });
    }
    return resolved;
  }

  private normalizeRegions(regions?: string[]) {
    const list = (regions || [])
      .map((r) => String(r || '').trim())
      .filter(Boolean);
    return [...new Set(list)];
  }

  private normalizeSpecs(specs?: { label: string; value: string }[] | null) {
    if (!Array.isArray(specs)) return [];
    return specs
      .map((s) => ({
        label: String(s?.label || '').trim(),
        value: String(s?.value || '').trim(),
      }))
      .filter((s) => s.label && s.value)
      .slice(0, 40);
  }

  private parseRegions(raw: any): string[] {
    if (Array.isArray(raw)) return raw.map(String);
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private parseSpecs(raw: any): { label: string; value: string }[] {
    let list: any[] = [];
    if (Array.isArray(raw)) list = raw;
    else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        return [];
      }
    }
    return this.normalizeSpecs(
      list.map((s) => ({
        label: s?.label ?? s?.name ?? '',
        value: s?.value ?? '',
      }))
    );
  }

  private async toDto(r: DeviceRow) {
    const gallery = this.parseGallery(r.gallery_json);
    const resolvedGallery = await this.resolveGallery(gallery);
    const { video, images } = this.splitGalleryStored(resolvedGallery);
    const resolvedVideo = video
      ? {
          key: video.key || null,
          url: video.url,
          posterKey: video.posterKey || null,
          posterUrl: video.posterUrl || null,
        }
      : null;
    return {
      id: r.id,
      name: r.name,
      categoryId: r.category_id,
      categoryName: r.category_name || '',
      monthlyRent: Number(r.monthly_rent),
      status: r.status,
      regions: this.parseRegions(r.regions_json),
      coverKey: r.cover_key,
      coverUrl: await this.uploadService.resolveUrl(r.cover_key, r.cover_url),
      gallery: images,
      video: resolvedVideo,
      detailHtml: await this.uploadService.resolveHtmlMediaUrls(r.detail_html),
      specs: this.parseSpecs(r.specs_json),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
