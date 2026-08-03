import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId, randomDigits } from '../common/crypto';

export type OrderStatus =
  | 'pending_install'
  | 'fulfilling'
  | 'done'
  | 'cancelled';

interface OrderRow extends RowDataPacket {
  id: string;
  code: string;
  customer_id: string | null;
  customer_name: string;
  device_summary: string;
  sales_name: string | null;
  signed_at: string | Date | null;
  status: OrderStatus;
  lead_id: string | null;
  contract_no: string | null;
  monthly_rent: string | number | null;
  lease_months: number | null;
  contract_url: string | null;
  contract_key: string | null;
  install_proof_url: string | null;
  install_proof_key: string | null;
  install_qty: number | null;
  installed_at: string | Date | null;
  created_at: Date;
  updated_at: Date;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_install: '待装机',
  fulfilling: '已装机',
  done: '已完成',
  cancelled: '已取消',
};

function formatDateOnly(input?: string | Date | null) {
  if (!input) return new Date().toISOString().slice(0, 10);
  if (typeof input === 'string') return input.slice(0, 10);
  return input.toISOString().slice(0, 10);
}

function ymd(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

@Provide()
export class OrderService {
  @Inject()
  mysqlService: MysqlService;

  async list(query: {
    status?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = [];
    const params: any[] = [];
    if (query.status && STATUS_LABEL[query.status as OrderStatus]) {
      where.push('status = ?');
      params.push(query.status);
    }
    if (query.keyword?.trim()) {
      const kw = `%${query.keyword.trim()}%`;
      where.push(
        '(code LIKE ? OR customer_name LIKE ? OR device_summary LIKE ? OR sales_name LIKE ?)'
      );
      params.push(kw, kw, kw, kw);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM lease_order ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<OrderRow[]>(
      `SELECT * FROM lease_order ${whereSql}
       ORDER BY updated_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    return {
      list: rows.map((r) => this.toDto(r)),
      total,
      page,
      pageSize,
    };
  }

  /** 小程序：按客户手机号查本人订单（JOIN customer） */
  async listByCustomerPhone(query: {
    phone: string;
    tab?: string;
    page?: number;
    pageSize?: number;
  }) {
    const phone = String(query.phone || '').trim();
    if (!/^1\d{10}$/.test(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '手机号无效');
    }
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = ['c.phone = ?'];
    const params: any[] = [phone];

    const tab = query.tab || 'all';
    if (tab === 'pending') {
      where.push(`o.status = 'pending_install'`);
    } else if (tab === 'installed') {
      where.push(`o.status IN ('fulfilling','done')`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total
       FROM lease_order o
       INNER JOIN customer c ON c.id = o.customer_id
       ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<OrderRow[]>(
      `SELECT o.*
       FROM lease_order o
       INNER JOIN customer c ON c.id = o.customer_id
       ${whereSql}
       ORDER BY o.updated_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );

    return {
      list: rows.map((r) => this.toMpPublic(r)),
      total,
      page,
      pageSize,
    };
  }

  /** 小程序详情：校验订单归属当前手机号 */
  async getByIdForPhone(id: string, phone: string) {
    const phoneNorm = String(phone || '').trim();
    if (!/^1\d{10}$/.test(phoneNorm)) {
      throw new BizError(ErrorCode.VALIDATION, '手机号无效');
    }
    const rows = await this.mysqlService.query<OrderRow[]>(
      `SELECT o.*
       FROM lease_order o
       INNER JOIN customer c ON c.id = o.customer_id
       WHERE o.id = ? AND c.phone = ?
       LIMIT 1`,
      [id, phoneNorm]
    );
    if (!rows.length) {
      throw new BizError(ErrorCode.NOT_FOUND, '订单不存在');
    }
    const pub = this.toMpPublic(rows[0], true);
    if (pub.salesName) {
      const sales = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT phone FROM sales_person WHERE name = ? LIMIT 1`,
        [pub.salesName]
      );
      if (sales.length && sales[0].phone) {
        pub.salesPhone = String(sales[0].phone);
      }
    }
    return pub;
  }

  async create(input: {
    customerId?: string | null;
    customerName: string;
    contactName?: string | null;
    phone?: string | null;
    city?: string | null;
    deviceSummary: string;
    salesName: string;
    signedAt?: string;
    monthlyRent?: number | null;
    leaseMonths?: number | null;
    contractNo?: string | null;
    contractUrl?: string | null;
    contractKey?: string | null;
    leadId?: string | null;
  }) {
    const customerName = String(input.customerName || '').trim();
    if (!customerName) {
      throw new BizError(ErrorCode.VALIDATION, '请填写客户名称');
    }
    const deviceSummary = String(input.deviceSummary || '').trim();
    if (!deviceSummary) {
      throw new BizError(ErrorCode.VALIDATION, '请填写设备摘要');
    }
    const salesName = String(input.salesName || '').trim();
    if (!salesName) {
      throw new BizError(ErrorCode.VALIDATION, '请选择商务人员');
    }

    const sales = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, name, status FROM sales_person WHERE name = ? LIMIT 1`,
      [salesName]
    );
    if (!sales.length) {
      throw new BizError(ErrorCode.VALIDATION, '商务人员不存在，请先在商务列表录入');
    }
    if (Number(sales[0].status) !== 1) {
      throw new BizError(ErrorCode.VALIDATION, '该商务人员已停用');
    }

    let monthlyRent: number | null = null;
    if (input.monthlyRent != null && input.monthlyRent !== ('' as any)) {
      monthlyRent = Number(input.monthlyRent);
      if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
        throw new BizError(ErrorCode.VALIDATION, '确认月租不合法');
      }
    }

    let leaseMonths: number | null = null;
    if (input.leaseMonths != null && input.leaseMonths !== ('' as any)) {
      leaseMonths = Number(input.leaseMonths);
      if (!Number.isFinite(leaseMonths) || leaseMonths < 1) {
        throw new BizError(ErrorCode.VALIDATION, '租期不合法');
      }
    }

    const signedAt = formatDateOnly(input.signedAt);
    const contractNo =
      String(input.contractNo || '').trim() ||
      `CT-${ymd()}-${randomDigits(4)}`;
    const orderCode = await this.nextOrderCode();
    const orderId = newId('ord');

    const customerId = await this.ensureCustomer({
      customerId: input.customerId,
      customerName,
      contactName: input.contactName,
      phone: input.phone,
      city: input.city,
    });

    await this.mysqlService.execute(
      `INSERT INTO lease_order
        (id, code, customer_id, customer_name, device_summary, sales_name, signed_at, status, lead_id,
         contract_no, monthly_rent, lease_months, contract_url, contract_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_install', ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderCode,
        customerId,
        customerName,
        deviceSummary.slice(0, 240),
        salesName,
        signedAt,
        input.leadId || null,
        contractNo,
        monthlyRent,
        leaseMonths,
        input.contractUrl || null,
        input.contractKey || null,
      ]
    );

    return this.getById(orderId);
  }

  async getById(id: string) {
    const rows = await this.mysqlService.query<OrderRow[]>(
      `SELECT * FROM lease_order WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '订单不存在');
    const dto = this.toDto(rows[0]);

    if (dto.customerId) {
      const customers = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT contact_name, phone, city FROM customer WHERE id = ? LIMIT 1`,
        [dto.customerId]
      );
      if (customers.length) {
        dto.customerContactName = customers[0].contact_name || null;
        dto.customerPhone = customers[0].phone || null;
        dto.customerCity = customers[0].city || null;
      }
    }

    if (dto.leadId) {
      const leads = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT code FROM lead_intent WHERE id = ? LIMIT 1`,
        [dto.leadId]
      );
      if (leads.length) {
        dto.leadCode = leads[0].code;
        dto.createSource = 'contract';
        dto.createSourceLabel = '合同签约转化';
      }
    } else {
      dto.createSource = 'manual';
      dto.createSourceLabel = '手工录入';
    }

    return dto;
  }

  async bindSales(id: string, salesName: string) {
    const name = String(salesName || '').trim();
    if (!name) {
      throw new BizError(ErrorCode.VALIDATION, '请选择商务人员');
    }
    const sales = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, name, status FROM sales_person WHERE name = ? LIMIT 1`,
      [name]
    );
    if (!sales.length) {
      throw new BizError(ErrorCode.VALIDATION, '商务人员不存在，请先在商务列表录入');
    }
    if (Number(sales[0].status) !== 1) {
      throw new BizError(ErrorCode.VALIDATION, '该商务人员已停用');
    }

    const current = await this.getById(id);
    if (current.status === 'cancelled') {
      throw new BizError(ErrorCode.VALIDATION, '已取消订单不可关联商务');
    }

    await this.mysqlService.execute(
      `UPDATE lease_order SET sales_name = ?, updated_at = NOW() WHERE id = ?`,
      [name, id]
    );
    return this.getById(id);
  }

  async submitProof(
    id: string,
    input: {
      proofUrl: string;
      proofKey?: string;
      installQty: number;
      installedAt?: string;
    }
  ) {
    const current = await this.getById(id);

    if (current.status === 'cancelled') {
      throw new BizError(ErrorCode.VALIDATION, '已取消订单不可上传装机凭证');
    }
    if (current.status === 'fulfilling' || current.status === 'done') {
      // 幂等：已装机直接返回
      return current;
    }
    if (current.status !== 'pending_install') {
      throw new BizError(ErrorCode.VALIDATION, '当前状态不可上传装机凭证');
    }

    const proofUrl = String(input.proofUrl || '').trim();
    if (!proofUrl) {
      throw new BizError(ErrorCode.VALIDATION, '请上传装机凭证文件');
    }

    const installQty = Number(input.installQty);
    if (!Number.isFinite(installQty) || installQty < 1) {
      throw new BizError(ErrorCode.VALIDATION, '装机数量不合法');
    }

    const installedAt = formatDateOnly(input.installedAt);

    await this.mysqlService.execute(
      `UPDATE lease_order SET
         install_proof_url = ?,
         install_proof_key = ?,
         install_qty = ?,
         installed_at = ?,
         status = 'fulfilling',
         updated_at = NOW()
       WHERE id = ?`,
      [
        proofUrl,
        input.proofKey || null,
        installQty,
        installedAt,
        id,
      ]
    );

    return this.getById(id);
  }

  async setStatus(id: string, status: OrderStatus) {
    if (status !== 'cancelled' && status !== 'done') {
      throw new BizError(
        ErrorCode.VALIDATION,
        '请通过「上传装机凭证」推进装机状态；此处仅支持取消或完成'
      );
    }
    if (!STATUS_LABEL[status]) {
      throw new BizError(ErrorCode.VALIDATION, '订单状态不合法');
    }
    const current = await this.getById(id);
    if (current.status === 'cancelled' && status !== 'cancelled') {
      throw new BizError(ErrorCode.VALIDATION, '已取消订单不可变更状态');
    }
    await this.mysqlService.execute(
      `UPDATE lease_order SET status = ?, updated_at = NOW() WHERE id = ?`,
      [status, id]
    );
    return this.getById(id);
  }

  private async nextOrderCode() {
    for (let i = 0; i < 5; i++) {
      const code = `AO-${ymd()}-${randomDigits(4)}`;
      const rows = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id FROM lease_order WHERE code = ? LIMIT 1`,
        [code]
      );
      if (!rows.length) return code;
    }
    return `AO-${ymd()}-${randomDigits(6)}`;
  }

  private async ensureCustomer(input: {
    customerId?: string | null;
    customerName: string;
    contactName?: string | null;
    phone?: string | null;
    city?: string | null;
  }) {
    if (input.customerId) {
      const exist = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id FROM customer WHERE id = ? LIMIT 1`,
        [input.customerId]
      );
      if (!exist.length) {
        throw new BizError(ErrorCode.VALIDATION, '关联客户不存在');
      }
      await this.mysqlService.execute(
        `UPDATE customer SET
           name = COALESCE(?, name),
           contact_name = COALESCE(?, contact_name),
           phone = COALESCE(?, phone),
           city = COALESCE(?, city),
           type = 'contract',
           last_active_at = NOW(),
           updated_at = NOW()
         WHERE id = ?`,
        [
          input.customerName || null,
          input.contactName || null,
          input.phone || null,
          input.city || null,
          input.customerId,
        ]
      );
      return input.customerId;
    }

    const phone = String(input.phone || '').trim();
    if (phone) {
      const byPhone = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id FROM customer WHERE phone = ? LIMIT 1`,
        [phone]
      );
      if (byPhone.length) {
        await this.mysqlService.execute(
          `UPDATE customer SET
             type = 'contract',
             name = ?,
             contact_name = COALESCE(?, contact_name),
             city = COALESCE(?, city),
             last_active_at = NOW(),
             updated_at = NOW()
           WHERE id = ?`,
          [
            input.customerName,
            input.contactName || null,
            input.city || null,
            byPhone[0].id,
          ]
        );
        return byPhone[0].id as string;
      }
    }

    const id = newId('cust');
    await this.mysqlService.execute(
      `INSERT INTO customer (id, name, type, contact_name, phone, city, last_active_at)
       VALUES (?, ?, 'contract', ?, ?, ?, NOW())`,
      [
        id,
        input.customerName,
        input.contactName || null,
        phone || null,
        input.city || null,
      ]
    );
    return id;
  }

  private toDto(r: OrderRow) {
    const status = r.status as OrderStatus;
    return {
      id: r.id,
      code: r.code,
      customerId: r.customer_id,
      customerName: r.customer_name,
      customerContactName: undefined as string | null | undefined,
      customerPhone: undefined as string | null | undefined,
      customerCity: undefined as string | null | undefined,
      deviceSummary: r.device_summary,
      salesName: r.sales_name,
      signedAt: r.signed_at,
      status,
      statusLabel: STATUS_LABEL[status] || r.status,
      leadId: r.lead_id,
      leadCode: undefined as string | undefined,
      createSource: undefined as 'contract' | 'manual' | undefined,
      createSourceLabel: undefined as string | undefined,
      contractNo: r.contract_no ?? null,
      monthlyRent:
        r.monthly_rent == null ? null : Number(r.monthly_rent),
      leaseMonths: r.lease_months ?? null,
      contractUrl: r.contract_url ?? null,
      contractKey: r.contract_key ?? null,
      installProofUrl: r.install_proof_url ?? null,
      installProofKey: r.install_proof_key ?? null,
      installQty: r.install_qty ?? null,
      installedAt: r.installed_at ?? null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  /** 小程序公开字段：不含客户明文手机号 */
  private toMpPublic(r: OrderRow, withDetail = false) {
    const status = r.status as OrderStatus;
    const base: {
      id: string;
      code: string;
      status: OrderStatus;
      statusLabel: string;
      deviceSummary: string;
      monthlyRent: number | null;
      leaseMonths: number | null;
      signedAt: string | Date | null;
      createdAt: Date;
      contractNo?: string | null;
      contractUrl?: string | null;
      installProofUrl?: string | null;
      installQty?: number | null;
      installedAt?: string | Date | null;
      salesName?: string | null;
      salesPhone?: string;
    } = {
      id: r.id,
      code: r.code,
      status,
      statusLabel: STATUS_LABEL[status] || r.status,
      deviceSummary: r.device_summary || '',
      monthlyRent: r.monthly_rent == null ? null : Number(r.monthly_rent),
      leaseMonths: r.lease_months ?? null,
      signedAt: r.signed_at,
      createdAt: r.created_at,
    };
    if (withDetail) {
      base.contractNo = r.contract_no ?? null;
      base.contractUrl = r.contract_url ?? null;
      base.installProofUrl = r.install_proof_url ?? null;
      base.installQty = r.install_qty ?? null;
      base.installedAt = r.installed_at ?? null;
      base.salesName = r.sales_name ?? null;
    }
    return base;
  }
}
