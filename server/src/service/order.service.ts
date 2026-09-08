import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { UploadService } from './upload.service';
import { MpMessageService } from './mp-message.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId, randomDigits } from '../common/crypto';

export type OrderStatus =
  | 'pending_install'
  | 'fulfilling'
  | 'done'
  | 'cancelled';

interface MpOrderDevice {
  name: string;
  qty: number;
  monthlyRent?: number | null;
  coverUrl?: string | null;
}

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

interface OrderRowWithLead extends OrderRow {
  devices_json?: unknown;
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

  @Inject()
  uploadService: UploadService;

  @Inject()
  mpMessageService: MpMessageService;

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

  async listBySalesName(salesName: string) {
    const name = String(salesName || '').trim();
    if (!name) return [];
    const rows = await this.mysqlService.query<OrderRow[]>(
      `SELECT * FROM lease_order WHERE sales_name = ?
       ORDER BY updated_at DESC
       LIMIT 200`,
      [name],
    );
    return rows.map((r) => this.toDto(r));
  }

  /** 小程序：按登录账号查本人订单（经线索 mp_user_id 关联，与留资手机号无关） */
  async listByMpUser(query: {
    mpUserId: string;
    tab?: string;
    page?: number;
    pageSize?: number;
  }) {
    const mpUserId = String(query.mpUserId || '').trim();
    if (!mpUserId) {
      throw new BizError(ErrorCode.VALIDATION, '用户无效');
    }
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = ['l.mp_user_id = ?'];
    const params: any[] = [mpUserId];

    const tab = query.tab || 'all';
    if (tab === 'pending') {
      where.push(`o.status = 'pending_install'`);
    } else if (tab === 'installed') {
      where.push(`o.status IN ('fulfilling','done')`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const fromSql = `FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id`;
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT o.id) AS total
       ${fromSql}
       ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<OrderRowWithLead[]>(
      `SELECT o.*, l.devices_json
       ${fromSql}
       ${whereSql}
       ORDER BY o.updated_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );

    const list = await this.enrichMpOrderList(rows);

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /** 小程序详情：校验订单归属当前登录账号 */
  async getByIdForMpUser(id: string, mpUserId: string) {
    const userId = String(mpUserId || '').trim();
    if (!userId) {
      throw new BizError(ErrorCode.VALIDATION, '用户无效');
    }
    const key = String(id || '').trim();
    if (!key) {
      throw new BizError(ErrorCode.NOT_FOUND, '订单不存在');
    }
    const rows = await this.mysqlService.query<OrderRowWithLead[]>(
      `SELECT o.*, l.devices_json
       FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id
       WHERE (o.id = ? OR o.code = ?) AND l.mp_user_id = ?
       LIMIT 1`,
      [key, key, userId]
    );
    if (!rows.length) {
      throw new BizError(ErrorCode.NOT_FOUND, '订单不存在');
    }
    const pub = this.toMpPublic(rows[0], true);
    const devices = await this.resolveOrderDevices(
      rows[0].devices_json,
      rows[0].device_summary
    );
    pub.devices = devices;
    pub.deviceCoverUrl = devices[0]?.coverUrl || null;
    pub.contractUrl = await this.uploadService.resolveUrl(
      rows[0].contract_key,
      pub.contractUrl
    );
    pub.installProofUrl = await this.uploadService.resolveUrl(
      rows[0].install_proof_key,
      pub.installProofUrl
    );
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

    await this.mpMessageService.notifyOrderSigned(orderId, orderCode);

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

    dto.contractUrl = await this.uploadService.resolveUrl(
      dto.contractKey,
      dto.contractUrl
    );
    dto.installProofUrl = await this.uploadService.resolveUrl(
      dto.installProofKey,
      dto.installProofUrl
    );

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

    await this.mpMessageService.notifyOrderInstalled(
      id,
      current.code,
      installQty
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

    if (status === 'cancelled' && current.status !== 'cancelled') {
      await this.mpMessageService.notifyOrderCancelled(id, current.code);
    } else if (status === 'done' && current.status !== 'done') {
      await this.mpMessageService.notifyOrderDone(id, current.code);
    }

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
  private parseDevicesFromLeadJson(raw: unknown): MpOrderDevice[] {
    let list: unknown[] = [];
    if (Array.isArray(raw)) list = raw;
    else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        /* ignore */
      }
    }
    return list
      .map((item) => {
        const row = item as Record<string, unknown>;
        const name = String(row.name || '').trim();
        if (!name) return null;
        return {
          name,
          qty: Math.max(1, Number(row.qty) || 1),
          monthlyRent:
            row.monthlyRent == null ? null : Number(row.monthlyRent),
        } as MpOrderDevice;
      })
      .filter(Boolean) as MpOrderDevice[];
  }

  private parseDevicesFromSummary(summary?: string | null): MpOrderDevice[] {
    const raw = String(summary || '').trim();
    if (!raw) return [{ name: '租赁设备', qty: 1 }];
    return raw
      .split(/[、,]/)
      .map((part) => {
        const text = part.trim();
        if (!text) return null;
        const m = text.match(/^(.+?)\s*[×x]\s*(\d+)$/i);
        if (m) {
          return {
            name: m[1].trim(),
            qty: Math.max(1, Number(m[2]) || 1),
          } as MpOrderDevice;
        }
        return { name: text, qty: 1 } as MpOrderDevice;
      })
      .filter(Boolean) as MpOrderDevice[];
  }

  private resolveDeviceItems(
    devicesJson: unknown,
    summary?: string | null
  ): MpOrderDevice[] {
    const fromLead = this.parseDevicesFromLeadJson(devicesJson);
    if (fromLead.length) return fromLead;
    return this.parseDevicesFromSummary(summary);
  }

  private async normalizeDeviceCoverUrl(
    coverKey?: string | null,
    coverUrl?: string | null
  ) {
    const resolved = await this.uploadService.resolveUrl(
      coverKey || null,
      coverUrl || null
    );
    if (resolved) return resolved;
    const raw = String(coverUrl || '').trim();
    if (raw.startsWith('/assets/') || raw.startsWith('assets/')) {
      return raw.startsWith('/') ? raw : `/${raw}`;
    }
    return null;
  }

  /** 按设备型号名批量解析封面 URL */
  private async resolveDeviceCoverMapByNames(names: string[]) {
    const unique = [...new Set(names.map((n) => String(n || '').trim()).filter(Boolean))];
    const map = new Map<string, string>();
    if (!unique.length) return map;

    const placeholders = unique.map(() => '?').join(',');
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT name, cover_key, cover_url FROM device WHERE status = 1 AND name IN (${placeholders})`,
      unique
    );
    for (const r of rows) {
      const url = await this.normalizeDeviceCoverUrl(r.cover_key, r.cover_url);
      if (url) map.set(String(r.name), url);
    }

    const missing = unique.filter((n) => !map.has(n));
    for (const name of missing) {
      const fuzzy = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT name, cover_key, cover_url FROM device
         WHERE status = 1 AND (name LIKE ? OR name LIKE ?)
         ORDER BY CHAR_LENGTH(name) ASC
         LIMIT 1`,
        [`%${name}%`, `${name}%`]
      );
      if (!fuzzy.length) continue;
      const url = await this.normalizeDeviceCoverUrl(
        fuzzy[0].cover_key,
        fuzzy[0].cover_url
      );
      if (url) map.set(name, url);
    }

    return map;
  }

  private async resolveOrderDevices(
    devicesJson: unknown,
    summary?: string | null
  ): Promise<MpOrderDevice[]> {
    const items = this.resolveDeviceItems(devicesJson, summary);
    const coverMap = await this.resolveDeviceCoverMapByNames(
      items.map((d) => d.name)
    );
    return items.map((d) => ({
      ...d,
      coverUrl: coverMap.get(d.name) || null,
    }));
  }

  private async enrichMpOrderList(rows: OrderRowWithLead[]) {
    const allItems = rows.flatMap((r) =>
      this.resolveDeviceItems(r.devices_json, r.device_summary)
    );
    const coverMap = await this.resolveDeviceCoverMapByNames(
      allItems.map((d) => d.name)
    );

    return rows.map((r) => {
      const item = this.toMpPublic(r);
      const devices = this.resolveDeviceItems(
        r.devices_json,
        r.device_summary
      ).map((d) => ({
        ...d,
        coverUrl: coverMap.get(d.name) || null,
      }));
      item.devices = devices;
      item.deviceCoverUrl = devices[0]?.coverUrl || null;
      return item;
    });
  }

  private toMpPublic(r: OrderRow, withDetail = false) {
    const status = r.status as OrderStatus;
    const base: {
      id: string;
      code: string;
      status: OrderStatus;
      statusLabel: string;
      deviceSummary: string;
      devices?: MpOrderDevice[];
      deviceCoverUrl?: string | null;
      monthlyRent: number | null;
      leaseMonths: number | null;
      signedAt: string | Date | null;
      createdAt: Date;
      contractNo?: string | null;
      contractUrl?: string | null;
      contractKey?: string | null;
      installProofUrl?: string | null;
      installProofKey?: string | null;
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
      base.contractKey = r.contract_key ?? null;
      base.installProofUrl = r.install_proof_url ?? null;
      base.installProofKey = r.install_proof_key ?? null;
      base.installQty = r.install_qty ?? null;
      base.installedAt = r.installed_at ?? null;
      base.salesName = r.sales_name ?? null;
    }
    return base;
  }
}
