import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';

export interface DeviceCategoryRow extends RowDataPacket {
  id: string;
  name: string;
  sort: number;
  status: number;
  created_at: Date;
  updated_at: Date;
}

@Provide()
export class DeviceCategoryService {
  @Inject()
  mysqlService: MysqlService;

  async list(query?: {
    includeDisabled?: boolean;
    keyword?: string;
  }) {
    const includeDisabled = query?.includeDisabled !== false;
    const where: string[] = [];
    const params: any[] = [];

    if (!includeDisabled) {
      where.push('c.status = 1');
    }
    if (query?.keyword?.trim()) {
      where.push('c.name LIKE ?');
      params.push(`%${query.keyword.trim()}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const rows = await this.mysqlService.query<
      (DeviceCategoryRow & { device_count: number })[]
    >(
      `SELECT c.id, c.name, c.sort, c.status, c.created_at, c.updated_at,
              COUNT(d.id) AS device_count
       FROM device_category c
       LEFT JOIN device d ON d.category_id = c.id
       ${whereSql}
       GROUP BY c.id, c.name, c.sort, c.status, c.created_at, c.updated_at
       ORDER BY c.sort ASC, c.created_at ASC`,
      params
    );
    return rows.map((r) => ({
      ...this.toDto(r),
      deviceCount: Number(r.device_count || 0),
    }));
  }

  async create(input: { name: string; sort?: number; status?: number }) {
    const name = (input.name || '').trim();
    if (!name) throw new BizError(ErrorCode.VALIDATION, '分类名称不能为空');
    const id = newId('dcat');
    try {
      await this.mysqlService.execute(
        `INSERT INTO device_category (id, name, sort, status) VALUES (?, ?, ?, ?)`,
        [id, name, Number(input.sort ?? 0), input.status === 0 ? 0 : 1]
      );
    } catch (err: any) {
      if (err?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '分类名称已存在');
      }
      throw err;
    }
    return this.getById(id);
  }

  async update(
    id: string,
    input: { name?: string; sort?: number; status?: number }
  ) {
    await this.getById(id);
    const fields: string[] = [];
    const params: any[] = [];
    if (input.name != null) {
      const name = input.name.trim();
      if (!name) throw new BizError(ErrorCode.VALIDATION, '分类名称不能为空');
      fields.push('name = ?');
      params.push(name);
    }
    if (input.sort != null) {
      fields.push('sort = ?');
      params.push(Number(input.sort));
    }
    if (input.status != null) {
      fields.push('status = ?');
      params.push(input.status === 0 ? 0 : 1);
    }
    if (!fields.length) return this.getById(id);
    params.push(id);
    try {
      await this.mysqlService.execute(
        `UPDATE device_category SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        params
      );
    } catch (err: any) {
      if (err?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '分类名称已存在');
      }
      throw err;
    }
    return this.getById(id);
  }

  async getById(id: string) {
    const rows = await this.mysqlService.query<DeviceCategoryRow[]>(
      `SELECT id, name, sort, status, created_at, updated_at
       FROM device_category WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '分类不存在');
    return this.toDto(rows[0]);
  }

  async delete(id: string) {
    await this.getById(id);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS cnt FROM device WHERE category_id = ?`,
      [id]
    );
    if (Number(rows[0]?.cnt || 0) > 0) {
      throw new BizError(ErrorCode.VALIDATION, '该分类下仍有设备，无法删除');
    }
    await this.mysqlService.execute(
      `DELETE FROM device_category WHERE id = ?`,
      [id]
    );
  }

  private toDto(r: DeviceCategoryRow) {
    return {
      id: r.id,
      name: r.name,
      sort: r.sort,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
