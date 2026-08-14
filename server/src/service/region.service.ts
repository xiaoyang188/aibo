import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';

interface RegionRow extends RowDataPacket {
  id: string;
  name: string;
  cities_json: any;
  status: number;
  created_at: Date;
  updated_at: Date;
}

@Provide()
export class RegionService {
  @Inject()
  mysqlService: MysqlService;

  /** 小程序城市切换：启用区域下的城市去重列表 */
  async listPublicCities() {
    const rows = await this.list({ status: 1 });
    const regions = rows.map((r) => ({
      id: r.id,
      name: r.name,
      cities: r.cities || [],
    }));
    const citySet = new Set<string>();
    for (const r of regions) {
      for (const c of r.cities) {
        const name = String(c || '').trim();
        if (name) citySet.add(name);
      }
    }
    const cities = [...citySet].sort((a, b) => a.localeCompare(b, 'zh-CN'));
    return { cities, regions };
  }

  /** 覆盖某城市的已启用区域名称（用于设备按城市筛选） */
  async findRegionNamesCoveringCity(city: string) {
    const name = String(city || '').trim();
    if (!name) return [];
    const rows = await this.list({ status: 1 });
    return rows
      .filter((r) => (r.cities || []).some((c) => String(c).trim() === name))
      .map((r) => r.name);
  }

  async list(query: { status?: number; keyword?: string }) {
    const where: string[] = [];
    const params: any[] = [];
    if (query.status === 0 || query.status === 1) {
      where.push('status = ?');
      params.push(query.status);
    }
    if (query.keyword?.trim()) {
      where.push('name LIKE ?');
      params.push(`%${query.keyword.trim()}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await this.mysqlService.query<RegionRow[]>(
      `SELECT * FROM service_region ${whereSql} ORDER BY updated_at DESC`,
      params
    );
    const sales = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT regions_json FROM sales_person WHERE status = 1`
    );
    return rows.map((r) => {
      const cities = this.parseList(r.cities_json);
      const salesCount = sales.filter((s) => {
        const regions = this.parseList(s.regions_json);
        return regions.some((city) => cities.includes(city));
      }).length;
      return { ...this.toDto(r), salesCount };
    });
  }

  async getById(id: string) {
    const rows = await this.mysqlService.query<RegionRow[]>(
      `SELECT * FROM service_region WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '区域不存在');
    return this.toDto(rows[0]);
  }

  async create(input: { name: string; cities?: string[]; status?: number }) {
    const name = (input.name || '').trim();
    if (!name) throw new BizError(ErrorCode.VALIDATION, '区域名称不能为空');
    const id = newId('region');
    try {
      await this.mysqlService.execute(
        `INSERT INTO service_region (id, name, cities_json, status)
         VALUES (?, ?, CAST(? AS JSON), ?)`,
        [
          id,
          name,
          JSON.stringify(this.normalizeList(input.cities)),
          input.status === 0 ? 0 : 1,
        ]
      );
    } catch (err: any) {
      if (err?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '区域名称已存在');
      }
      throw err;
    }
    return this.getById(id);
  }

  async update(
    id: string,
    input: { name?: string; cities?: string[]; status?: number }
  ) {
    await this.getById(id);
    const fields: string[] = [];
    const params: any[] = [];
    if (input.name != null) {
      const name = input.name.trim();
      if (!name) throw new BizError(ErrorCode.VALIDATION, '区域名称不能为空');
      fields.push('name = ?');
      params.push(name);
    }
    if (input.cities != null) {
      fields.push('cities_json = CAST(? AS JSON)');
      params.push(JSON.stringify(this.normalizeList(input.cities)));
    }
    if (input.status != null) {
      fields.push('status = ?');
      params.push(input.status === 0 ? 0 : 1);
    }
    if (!fields.length) return this.getById(id);
    params.push(id);
    try {
      await this.mysqlService.execute(
        `UPDATE service_region SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        params
      );
    } catch (err: any) {
      if (err?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '区域名称已存在');
      }
      throw err;
    }
    return this.getById(id);
  }

  async delete(id: string) {
    await this.getById(id);
    await this.mysqlService.execute(
      `DELETE FROM service_region WHERE id = ?`,
      [id]
    );
  }

  private normalizeList(list?: string[]) {
    return [
      ...new Set(
        (list || []).map((x) => String(x || '').trim()).filter(Boolean)
      ),
    ];
  }

  private parseList(raw: any): string[] {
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

  private toDto(r: RegionRow) {
    return {
      id: r.id,
      name: r.name,
      cities: this.parseList(r.cities_json),
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
