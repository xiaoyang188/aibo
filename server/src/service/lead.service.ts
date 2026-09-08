import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { AdminNoticeService } from './admin-notice.service';
import { MpMessageService } from './mp-message.service';
import { SettingService } from './setting.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId, randomDigits, maskPhone, isMobilePhone } from '../common/crypto';

export type LeadSource =
  | 'mp_list'
  | 'mp_device'
  | 'mp_rent'
  | 'web_coop'
  | 'admin';
export type LeadFollowStatus =
  | 'pending'
  | 'following'
  | 'contracted'
  | 'invalid';

export interface LeadRow extends RowDataPacket {
  id: string;
  code: string;
  source: LeadSource;
  contact_name: string;
  phone: string;
  city: string | null;
  monthly_volume: string | null;
  industry_need: string | null;
  devices_json: any;
  sales_name: string | null;
  follow_status: LeadFollowStatus;
  follow_note: string | null;
  read_only: number;
  mp_user_id: string | null;
  order_id: string | null;
  contract_no: string | null;
  contract_url: string | null;
  contract_key: string | null;
  monthly_rent: string | number | null;
  lease_months: number | null;
  signed_at: string | Date | null;
  created_at: Date;
  updated_at: Date;
}

const SOURCE_LABEL: Record<LeadSource, string> = {
  mp_list: '小程序 · 清单提交',
  mp_device: '小程序 · 单设备咨询',
  mp_rent: '小程序 · 租机表单',
  web_coop: '官网 · 合作咨询',
  admin: '后台 · 手工录入',
};

const STATUS_LABEL: Record<LeadFollowStatus, string> = {
  pending: '待跟进',
  following: '跟进中',
  contracted: '已签合同',
  invalid: '无效线索',
};

const EXPORT_FIELD_MAP = {
  code: { label: '线索编号' },
  source: { label: '来源' },
  contactName: { label: '称呼' },
  phone: { label: '手机' },
  city: { label: '城市' },
  monthlyVolume: { label: '月打印量' },
  industryNeed: { label: '行业及需求' },
  followStatus: { label: '跟进状态' },
  salesName: { label: '商务' },
  followNote: { label: '跟进备注' },
  contractNo: { label: '合同编号' },
  monthlyRent: { label: '确认月租' },
  leaseMonths: { label: '租期月数' },
  createdAt: { label: '留资时间' },
} as const;

type ExportFieldKey = keyof typeof EXPORT_FIELD_MAP;
const EXPORT_FIELD_KEYS = Object.keys(EXPORT_FIELD_MAP) as ExportFieldKey[];

/** 小程序端对用户展示的状态文案 */
const MP_STATUS_LABEL: Record<LeadFollowStatus, string> = {
  pending: '待跟进',
  following: '待跟进',
  contracted: '已签合同',
  invalid: '已关闭',
};

function ymd(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function formatDateOnly(input?: string | Date | null) {
  if (!input) return new Date().toISOString().slice(0, 10);
  if (typeof input === 'string') return input.slice(0, 10);
  return input.toISOString().slice(0, 10);
}

@Provide()
export class LeadService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  adminNoticeService: AdminNoticeService;

  @Inject()
  mpMessageService: MpMessageService;

  @Inject()
  settingService: SettingService;

  async list(query: {
    source?: string;
    followStatus?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const { whereSql, params } = this.buildListFilter(query);

    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM lead_intent ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<LeadRow[]>(
      `SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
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
    const rows = await this.mysqlService.query<LeadRow[]>(
      `SELECT * FROM lead_intent WHERE sales_name = ?
       ORDER BY created_at DESC
       LIMIT 200`,
      [name],
    );
    return rows.map((r) => this.toDto(r));
  }

  /** 导出当前筛选条件下全部线索（上限 5000） */
  async exportCsv(query: {
    source?: string;
    followStatus?: string;
    keyword?: string;
    fields?: string[];
    mask?: boolean;
  }) {
    const { whereSql, params } = this.buildListFilter(query);
    const rows = await this.mysqlService.query<LeadRow[]>(
      `SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
       LIMIT 5000`,
      params
    );
    const mask = query.mask !== false;
    const selected = this.normalizeExportFields(query.fields);
    const header = selected.map((key) => EXPORT_FIELD_MAP[key].label);
    const lines = [header.map((h) => this.csvCell(h)).join(',')];
    for (const r of rows) {
      const dto = this.toDto(r);
      const phone = String(dto.phone || '');
      const name = String(dto.contactName || '');
      const values: Record<ExportFieldKey, string> = {
        code: dto.code,
        source: dto.sourceLabel,
        contactName: mask ? this.maskName(name) : name,
        phone: mask ? maskPhone(phone) : phone,
        city: dto.city || '',
        monthlyVolume: dto.monthlyVolume || '',
        industryNeed: dto.industryNeed || '',
        followStatus: dto.followStatusLabel,
        salesName: dto.salesName || '',
        followNote: dto.followNote || '',
        contractNo: dto.contractNo || '',
        monthlyRent: dto.monthlyRent == null ? '' : String(dto.monthlyRent),
        leaseMonths: dto.leaseMonths == null ? '' : String(dto.leaseMonths),
        createdAt: dto.createdAt
          ? String(dto.createdAt).replace('T', ' ').slice(0, 19)
          : '',
      };
      lines.push(
        selected.map((key) => this.csvCell(values[key])).join(',')
      );
    }
    return `\uFEFF${lines.join('\r\n')}`;
  }

  private normalizeExportFields(fields?: string[]): ExportFieldKey[] {
    const keys = (fields || [])
      .map((f) => String(f || '').trim())
      .filter((f): f is ExportFieldKey => f in EXPORT_FIELD_MAP);
    return keys.length ? keys : [...EXPORT_FIELD_KEYS];
  }

  private maskName(name: string) {
    const s = String(name || '').trim();
    if (!s) return '';
    if (s.length === 1) return `${s}*`;
    return `${s.slice(0, 1)}${'*'.repeat(Math.min(s.length - 1, 2))}`;
  }

  private buildListFilter(query: {
    source?: string;
    followStatus?: string;
    keyword?: string;
  }) {
    const where: string[] = [];
    const params: any[] = [];

    if (query.source && SOURCE_LABEL[query.source as LeadSource]) {
      where.push('source = ?');
      params.push(query.source);
    }
    if (
      query.followStatus &&
      STATUS_LABEL[query.followStatus as LeadFollowStatus]
    ) {
      where.push('follow_status = ?');
      params.push(query.followStatus);
    }
    if (query.keyword?.trim()) {
      const kw = `%${query.keyword.trim()}%`;
      where.push(
        '(code LIKE ? OR contact_name LIKE ? OR phone LIKE ? OR city LIKE ?)'
      );
      params.push(kw, kw, kw, kw);
    }

    return {
      whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '',
      params,
    };
  }

  private csvCell(value: unknown) {
    const s = String(value ?? '');
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  /** 小程序：按登录账号查本人意向（与留资手机号无关） */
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
    const where: string[] = ['mp_user_id = ?'];
    const params: any[] = [mpUserId];

    const tab = query.tab || 'all';
    if (tab === 'waiting') {
      where.push(`follow_status IN ('pending','following')`);
    } else if (tab === 'signed') {
      where.push(`follow_status = 'contracted'`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM lead_intent ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<LeadRow[]>(
      `SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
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

  /** @deprecated 小程序已改按 mp_user_id 查询，保留仅供兼容 */
  async listByPhone(query: {
    phone: string;
    tab?: string;
    page?: number;
    pageSize?: number;
  }) {
    const phone = String(query.phone || '').trim();
    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '手机号无效');
    }
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = ['phone = ?'];
    const params: any[] = [phone];

    const tab = query.tab || 'all';
    if (tab === 'waiting') {
      where.push(`follow_status IN ('pending','following')`);
    } else if (tab === 'signed') {
      where.push(`follow_status = 'contracted'`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM lead_intent ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<LeadRow[]>(
      `SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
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

  async getById(id: string) {
    const rows = await this.mysqlService.query<LeadRow[]>(
      `SELECT * FROM lead_intent WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '线索不存在');
    const dto = this.toDto(rows[0]);
    if (dto.orderId) {
      const orders = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id, code, status FROM lease_order WHERE id = ? LIMIT 1`,
        [dto.orderId]
      );
      if (orders.length) {
        dto.orderCode = orders[0].code;
        dto.orderStatus = orders[0].status;
        dto.orderStatusLabel =
          {
            pending_install: '待装机',
            fulfilling: '已装机',
            done: '已完成',
            cancelled: '已取消',
          }[orders[0].status as string] || orders[0].status;
      }
    }
    return dto;
  }

  /** 后台手工录入线索（前台留资未接通前的闭环入口） */
  async create(input: {
    source?: LeadSource;
    contactName: string;
    phone: string;
    city?: string | null;
    monthlyVolume?: string | null;
    industryNeed?: string | null;
    devices?: Array<{ name: string; qty?: number; monthlyRent?: number }>;
    salesName?: string | null;
    followNote?: string | null;
    mpUserId?: string | null;
  }) {
    const contactName = String(input.contactName || '').trim();
    const phone = String(input.phone || '').trim();
    if (!contactName) {
      throw new BizError(ErrorCode.VALIDATION, '请填写联系人');
    }
    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '请填写正确手机号');
    }

    const source = (input.source || 'admin') as LeadSource;
    if (!SOURCE_LABEL[source]) {
      throw new BizError(ErrorCode.VALIDATION, '线索来源不合法');
    }

    if (source !== 'admin' && input.monthlyVolume?.trim()) {
      await this.settingService.assertMonthlyVolume(input.monthlyVolume);
    }

    const id = newId('lead');
    const code = await this.nextLeadCode();
    const devices = Array.isArray(input.devices) ? input.devices : [];
    const readOnly = source === 'web_coop' ? 1 : 0;

    await this.mysqlService.execute(
      `INSERT INTO lead_intent
        (id, code, source, contact_name, phone, city, monthly_volume, industry_need,
         devices_json, sales_name, follow_status, follow_note, read_only, mp_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, 'pending', ?, ?, ?)`,
      [
        id,
        code,
        source,
        contactName,
        phone,
        input.city?.trim() || null,
        input.monthlyVolume?.trim() || null,
        input.industryNeed?.trim() || null,
        JSON.stringify(devices),
        input.salesName?.trim() || null,
        input.followNote?.trim() || null,
        readOnly,
        input.mpUserId?.trim() || null,
      ]
    );

    // 前台留资写入后台消息提醒；手工录入不打扰
    if (source !== 'admin') {
      try {
        await this.adminNoticeService.notifyNewLead({
          leadId: id,
          code,
          contactName,
          city: input.city,
          sourceLabel: SOURCE_LABEL[source],
        });
      } catch {
        /* 提醒失败不影响留资主流程 */
      }
    }

    return this.getById(id);
  }

  async follow(
    id: string,
    input: {
      salesName?: string | null;
      followStatus?: LeadFollowStatus;
      followNote?: string | null;
    }
  ) {
    const current = await this.getById(id);
    if (current.readOnly) {
      throw new BizError(ErrorCode.VALIDATION, '该线索仅可查看，不可跟进操作');
    }
    if (current.followStatus === 'contracted') {
      throw new BizError(
        ErrorCode.VALIDATION,
        '线索已签合同，请在订单中继续履约'
      );
    }
    if (input.followStatus === 'contracted') {
      throw new BizError(
        ErrorCode.VALIDATION,
        '请通过「上传合同并转入订单」完成签约转化'
      );
    }

    const fields: string[] = [];
    const params: any[] = [];

    if (input.salesName !== undefined) {
      fields.push('sales_name = ?');
      params.push(input.salesName?.trim() || null);
    }
    if (input.followStatus) {
      if (!STATUS_LABEL[input.followStatus]) {
        throw new BizError(ErrorCode.VALIDATION, '跟进状态不合法');
      }
      fields.push('follow_status = ?');
      params.push(input.followStatus);
    }
    if (input.followNote !== undefined) {
      fields.push('follow_note = ?');
      params.push(input.followNote?.trim() || null);
    }

    if (!fields.length) return current;
    params.push(id);
    await this.mysqlService.execute(
      `UPDATE lead_intent SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
      params
    );
    return this.getById(id);
  }

  /**
   * 上传合同并签约转化：线索 → 已签合同，自动创建客户 + 待装机订单
   */
  async signContract(
    id: string,
    input: {
      salesName?: string;
      contractUrl: string;
      contractKey?: string;
      contractNo?: string;
      signedAt?: string;
      monthlyRent: number;
      leaseMonths: number;
    }
  ) {
    const lead = await this.getById(id);
    if (lead.readOnly) {
      throw new BizError(ErrorCode.VALIDATION, '该线索仅可查看，不可签约转化');
    }
    if (lead.followStatus === 'invalid') {
      throw new BizError(ErrorCode.VALIDATION, '无效线索不可签约');
    }
    if (lead.orderId) {
      return this.getById(id);
    }

    const salesName = (input.salesName || lead.salesName || '').trim();
    if (!salesName) {
      throw new BizError(ErrorCode.VALIDATION, '请先关联商务人员');
    }

    const contractUrl = String(input.contractUrl || '').trim();
    if (!contractUrl) {
      throw new BizError(ErrorCode.VALIDATION, '请上传已签合同文件');
    }

    const monthlyRent = Number(input.monthlyRent);
    if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
      throw new BizError(ErrorCode.VALIDATION, '确认月租不合法');
    }

    const leaseMonths = Number(input.leaseMonths);
    if (![12, 24, 36].includes(leaseMonths) && !(leaseMonths > 0)) {
      throw new BizError(ErrorCode.VALIDATION, '租期不合法');
    }

    const signedAt = formatDateOnly(input.signedAt);
    const contractNo =
      String(input.contractNo || '').trim() || `CT-${ymd()}-${randomDigits(4)}`;
    const orderCode = await this.nextOrderCode();
    const orderId = newId('ord');
    const deviceSummary = this.buildDeviceSummary(lead.devices);
    const customerId = await this.ensureContractCustomer(lead);

    await this.mysqlService.execute(
      `INSERT INTO lease_order
        (id, code, customer_id, customer_name, device_summary, sales_name, signed_at, status, lead_id,
         contract_no, monthly_rent, lease_months, contract_url, contract_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_install', ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderCode,
        customerId,
        lead.contactName || lead.phone,
        deviceSummary,
        salesName,
        signedAt,
        id,
        contractNo,
        monthlyRent,
        leaseMonths,
        contractUrl,
        input.contractKey || null,
      ]
    );

    await this.mysqlService.execute(
      `UPDATE lead_intent SET
         sales_name = ?,
         follow_status = 'contracted',
         order_id = ?,
         contract_no = ?,
         contract_url = ?,
         contract_key = ?,
         monthly_rent = ?,
         lease_months = ?,
         signed_at = ?,
         updated_at = NOW()
       WHERE id = ?`,
      [
        salesName,
        orderId,
        contractNo,
        contractUrl,
        input.contractKey || null,
        monthlyRent,
        leaseMonths,
        signedAt,
        id,
      ]
    );

    await this.mpMessageService.notifyOrderSigned(orderId, orderCode);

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

  private buildDeviceSummary(devices: any[]) {
    if (!devices?.length) return '租赁设备';
    return devices
      .map((d) => {
        const name = d.name || '设备';
        const qty = Number(d.qty) || 1;
        return `${name} ×${qty}`;
      })
      .join('、')
      .slice(0, 240);
  }

  private async ensureContractCustomer(lead: {
    contactName: string;
    phone: string;
    city?: string | null;
  }) {
    const phone = String(lead.phone || '').trim();
    if (phone) {
      const exist = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id FROM customer WHERE phone = ? LIMIT 1`,
        [phone]
      );
      if (exist.length) {
        await this.mysqlService.execute(
          `UPDATE customer SET
             type = 'contract',
             name = ?,
             contact_name = ?,
             phone = ?,
             city = COALESCE(?, city),
             last_active_at = NOW(),
             updated_at = NOW()
           WHERE id = ?`,
          [
            lead.contactName || phone,
            lead.contactName || null,
            phone,
            lead.city || null,
            exist[0].id,
          ]
        );
        return exist[0].id as string;
      }
    }

    const id = newId('cust');
    await this.mysqlService.execute(
      `INSERT INTO customer (id, name, type, contact_name, phone, city, last_active_at)
       VALUES (?, ?, 'contract', ?, ?, ?, NOW())`,
      [
        id,
        lead.contactName || phone || '签约客户',
        lead.contactName || null,
        phone || null,
        lead.city || null,
      ]
    );
    return id;
  }

  private parseDevices(raw: any) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private toDto(r: LeadRow) {
    const source = r.source as LeadSource;
    const followStatus = r.follow_status as LeadFollowStatus;
    return {
      id: r.id,
      code: r.code,
      source,
      sourceLabel: SOURCE_LABEL[source] || r.source,
      contactName: r.contact_name,
      phone: r.phone,
      city: r.city,
      monthlyVolume: r.monthly_volume,
      industryNeed: r.industry_need,
      devices: this.parseDevices(r.devices_json),
      salesName: r.sales_name,
      followStatus,
      followStatusLabel: STATUS_LABEL[followStatus] || r.follow_status,
      followNote: r.follow_note,
      readOnly: r.read_only === 1,
      orderId: r.order_id,
      orderCode: undefined as string | undefined,
      orderStatus: undefined as string | undefined,
      orderStatusLabel: undefined as string | undefined,
      contractNo: r.contract_no,
      contractUrl: r.contract_url,
      contractKey: r.contract_key,
      monthlyRent:
        r.monthly_rent == null ? null : Number(r.monthly_rent),
      leaseMonths: r.lease_months,
      signedAt: r.signed_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  /** 小程序公开字段：不含明文手机号 */
  private toMpPublic(r: LeadRow) {
    const source = r.source as LeadSource;
    const followStatus = r.follow_status as LeadFollowStatus;
    return {
      id: r.id,
      code: r.code,
      source,
      sourceLabel: SOURCE_LABEL[source] || r.source,
      contactName: r.contact_name,
      contactPhone: r.phone ? maskPhone(String(r.phone)) : '',
      city: r.city || '',
      companyName: r.industry_need || '',
      devices: this.parseDevices(r.devices_json),
      followStatus,
      followStatusLabel: MP_STATUS_LABEL[followStatus] || r.follow_status,
      orderId: r.order_id || null,
      createdAt: r.created_at,
    };
  }
}
