import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { LeadService } from './lead.service';
import { OrderService } from './order.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId, isMobilePhone } from '../common/crypto';

interface SalesRow extends RowDataPacket {
  id: string;
  name: string;
  phone: string;
  regions_json: any;
  status: number;
  created_at: Date;
  updated_at: Date;
  lead_count?: number;
  order_count?: number;
}

@Provide()
export class SalesService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  leadService: LeadService;

  @Inject()
  orderService: OrderService;

  async list(query: { status?: number; keyword?: string }) {
    const where: string[] = [];
    const params: any[] = [];
    if (query.status === 0 || query.status === 1) {
      where.push('s.status = ?');
      params.push(query.status);
    }
    if (query.keyword?.trim()) {
      const kw = `%${query.keyword.trim()}%`;
      where.push('(s.name LIKE ? OR s.phone LIKE ?)');
      params.push(kw, kw);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await this.mysqlService.query<SalesRow[]>(
      `SELECT s.*,
        (SELECT COUNT(1) FROM lead_intent l WHERE l.sales_name = s.name) AS lead_count,
        (SELECT COUNT(1) FROM lease_order o WHERE o.sales_name = s.name AND o.status IN ('pending_install','fulfilling')) AS order_count
       FROM sales_person s
       ${whereSql}
       ORDER BY s.updated_at DESC`,
      params
    );
    return rows.map((r) => this.toDto(r));
  }

  async getById(id: string) {
    const rows = await this.mysqlService.query<SalesRow[]>(
      `SELECT * FROM sales_person WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '商务不存在');
    return this.toDto(rows[0]);
  }

  async listRelations(id: string) {
    const sales = await this.getById(id);
    const [leads, orders] = await Promise.all([
      this.leadService.listBySalesName(sales.name),
      this.orderService.listBySalesName(sales.name),
    ]);
    return { sales, leads, orders };
  }

  async create(input: {
    name: string;
    phone: string;
    regions?: string[];
    status?: number;
  }) {
    const name = (input.name || '').trim();
    const phone = (input.phone || '').trim();
    if (!name) throw new BizError(ErrorCode.VALIDATION, '姓名不能为空');
    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '请填写正确手机号');
    }
    const id = newId('sales');
    try {
      await this.mysqlService.execute(
        `INSERT INTO sales_person (id, name, phone, regions_json, status)
         VALUES (?, ?, ?, CAST(? AS JSON), ?)`,
        [
          id,
          name,
          phone,
          JSON.stringify(this.normalizeList(input.regions)),
          input.status === 0 ? 0 : 1,
        ]
      );
    } catch (err: any) {
      if (err?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '手机号已存在');
      }
      throw err;
    }
    return this.getById(id);
  }

  async update(
    id: string,
    input: {
      name?: string;
      phone?: string;
      regions?: string[];
      status?: number;
    }
  ) {
    await this.getById(id);
    const fields: string[] = [];
    const params: any[] = [];
    if (input.name != null) {
      const name = input.name.trim();
      if (!name) throw new BizError(ErrorCode.VALIDATION, '姓名不能为空');
      fields.push('name = ?');
      params.push(name);
    }
    if (input.phone != null) {
      const phone = input.phone.trim();
      if (!isMobilePhone(phone)) {
        throw new BizError(ErrorCode.VALIDATION, '请填写正确手机号');
      }
      fields.push('phone = ?');
      params.push(phone);
    }
    if (input.regions != null) {
      fields.push('regions_json = CAST(? AS JSON)');
      params.push(JSON.stringify(this.normalizeList(input.regions)));
    }
    if (input.status != null) {
      fields.push('status = ?');
      params.push(input.status === 0 ? 0 : 1);
    }
    if (!fields.length) return this.getById(id);
    params.push(id);
    try {
      await this.mysqlService.execute(
        `UPDATE sales_person SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        params
      );
    } catch (err: any) {
      if (err?.code === 'ER_DUP_ENTRY') {
        throw new BizError(ErrorCode.VALIDATION, '手机号已存在');
      }
      throw err;
    }
    return this.getById(id);
  }

  async delete(id: string) {
    const item = await this.getById(id);
    if (Number(item.leadCount || 0) > 0 || Number(item.orderCount || 0) > 0) {
      throw new BizError(ErrorCode.VALIDATION, '该商务仍有关联线索或订单，无法删除');
    }
    await this.mysqlService.execute(`DELETE FROM sales_person WHERE id = ?`, [id]);
  }

  private normalizeList(list?: string[]) {
    return [...new Set((list || []).map((x) => String(x || '').trim()).filter(Boolean))];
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

  private toDto(r: SalesRow) {
    return {
      id: r.id,
      name: r.name,
      phone: r.phone,
      regions: this.parseList(r.regions_json),
      status: r.status,
      leadCount: Number(r.lead_count || 0),
      orderCount: Number(r.order_count || 0),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}
