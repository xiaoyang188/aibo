import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { DeviceCategoryService } from './device-category.service';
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
  detail_html: string | null;
  specs_json: any;
  created_at: Date;
  updated_at: Date;
  category_name?: string;
}

@Provide()
export class DeviceService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  deviceCategoryService: DeviceCategoryService;

  @Inject()
  uploadService: UploadService;

  async list(query: {
    categoryId?: string;
    status?: number;
    keyword?: string;
    city?: string;
    page?: number;
    pageSize?: number;
    sort?: string;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = [];
    const params: any[] = [];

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
      // regions_json 为城市字符串数组，如 ["深圳","广州"]
      where.push('JSON_CONTAINS(d.regions_json, CAST(? AS JSON), "$")');
      params.push(JSON.stringify(city));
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
    coverKey?: string;
    coverUrl?: string;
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

    const regions = this.normalizeRegions(input.regions);
    const specs = this.normalizeSpecs(input.specs);
    const id = newId('dev');
    await this.mysqlService.execute(
      `INSERT INTO device
        (id, name, category_id, monthly_rent, status, regions_json, cover_key, cover_url, detail_html, specs_json)
       VALUES (?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, CAST(? AS JSON))`,
      [
        id,
        name,
        input.categoryId,
        monthlyRent,
        input.status === 0 ? 0 : 1,
        JSON.stringify(regions),
        input.coverKey || null,
        input.coverUrl || null,
        input.detailHtml || null,
        JSON.stringify(specs),
      ]
    );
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
      detailHtml?: string | null;
      specs?: { label: string; value: string }[] | null;
    }
  ) {
    await this.getById(id);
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
      fields.push('cover_url = ?');
      params.push(input.coverUrl);
    }
    if (input.detailHtml !== undefined) {
      fields.push('detail_html = ?');
      params.push(input.detailHtml);
    }
    if (input.specs !== undefined) {
      fields.push('specs_json = CAST(? AS JSON)');
      params.push(JSON.stringify(this.normalizeSpecs(input.specs || [])));
    }

    if (!fields.length) return this.getById(id);
    params.push(id);
    await this.mysqlService.execute(
      `UPDATE device SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
      params
    );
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
      detailHtml: r.detail_html,
      specs: this.parseSpecs(r.specs_json),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
