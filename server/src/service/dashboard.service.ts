import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';

const SOURCE_CHART_LABEL: Record<string, string> = {
  mp_list: '小程序 · 清单',
  mp_device: '小程序 · 单设备',
  mp_rent: '小程序 · 租机',
  web_coop: '官网 · 合作',
  admin: '后台录入',
};

const FUNNEL_COLORS = ['#c45a12', '#8a5a32', '#5c616b', '#3d7a5a'];

const LEAD_STATUS_LABEL: Record<string, string> = {
  pending: '待跟进',
  following: '跟进中',
  contracted: '已签合同',
  invalid: '无效线索',
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending_install: '待装机',
  fulfilling: '已装机',
  done: '已完成',
  cancelled: '已取消',
};

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function ymdLocal(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function weekdayLabel(d: Date) {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
}

/** mysql2 可能返回 Date 对象，避免 String(date).slice(0,10) 变成 "Mon Aug 03" */
function toYmd(v: unknown): string {
  if (!v) return '';
  if (v instanceof Date) return ymdLocal(v);
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return ymdLocal(d);
  return s.slice(0, 10);
}

@Provide()
export class DashboardService {
  @Inject()
  mysqlService: MysqlService;

  async getSummary() {
    const today = ymdLocal(new Date());
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-01`;

    const [
      leadsToday,
      leadsMonth,
      pendingLeads,
      pendingOrders,
      ordersMonth,
      fulfillingOrders,
      ordersTotal,
      funnelLeads,
      funnelFollowing,
      funnelContracted,
      funnelInstalled,
      trendLeads,
      trendOrders,
      sources,
      queueLeads,
      queueOrders,
    ] = await Promise.all([
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE DATE(created_at) = ?`,
        [today]
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE created_at >= ?`,
        [monthStart]
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status IN ('pending','following')`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lease_order WHERE status = 'pending_install'`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lease_order WHERE created_at >= ? AND status <> 'cancelled'`,
        [monthStart]
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lease_order WHERE status = 'fulfilling'`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lease_order WHERE status <> 'cancelled'`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status <> 'invalid'`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status IN ('following','contracted')`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status = 'contracted'`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lease_order WHERE status = 'done'`
      ),
      this.mysqlService.query<RowDataPacket[]>(
        `SELECT DATE(created_at) AS d, COUNT(1) AS total
         FROM lead_intent
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
         GROUP BY DATE(created_at)`
      ),
      this.mysqlService.query<RowDataPacket[]>(
        `SELECT DATE(created_at) AS d, COUNT(1) AS total
         FROM lease_order
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
           AND status <> 'cancelled'
         GROUP BY DATE(created_at)`
      ),
      this.mysqlService.query<RowDataPacket[]>(
        `SELECT source, COUNT(1) AS total FROM lead_intent GROUP BY source`
      ),
      this.mysqlService.query<RowDataPacket[]>(
        `SELECT id, code, contact_name, city, follow_status, created_at
         FROM lead_intent
         WHERE follow_status IN ('pending','following')
         ORDER BY created_at DESC
         LIMIT 8`
      ),
      this.mysqlService.query<RowDataPacket[]>(
        `SELECT id, code, customer_name, device_summary, status, created_at
         FROM lease_order
         WHERE status = 'pending_install'
         ORDER BY created_at DESC
         LIMIT 8`
      ),
    ]);

    const leadMap = new Map(
      trendLeads.map((r) => [toYmd(r.d), Number(r.total || 0)])
    );
    const orderMap = new Map(
      trendOrders.map((r) => [toYmd(r.d), Number(r.total || 0)])
    );

    const categories: string[] = [];
    const leadsSeries: number[] = [];
    const ordersSeries: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = ymdLocal(d);
      categories.push(weekdayLabel(d));
      leadsSeries.push(leadMap.get(key) || 0);
      ordersSeries.push(orderMap.get(key) || 0);
    }

    const funnelValues = [
      funnelLeads,
      funnelFollowing,
      funnelContracted,
      funnelInstalled,
    ];
    const funnelNames = ['留资线索', '商务跟进', '已签合同', '装机完成'];
    const funnel = funnelNames.map((name, i) => {
      const value = funnelValues[i];
      const prev = i === 0 ? null : funnelValues[i - 1];
      const rate =
        prev && prev > 0 ? Math.round((value / prev) * 100) : null;
      return {
        name,
        value,
        color: FUNNEL_COLORS[i],
        rate,
      };
    });

    const leadSources = sources
      .map((r) => ({
        name: SOURCE_CHART_LABEL[String(r.source)] || String(r.source),
        value: Number(r.total || 0),
      }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value);

    return {
      overview: {
        leadsToday,
        leadsMonth,
        pendingOrders,
        ordersMonth,
        fulfillingOrders,
        ordersTotal,
        pendingLeads,
      },
      header: {
        pendingLeads,
        pendingOrders,
        fulfillingOrders,
      },
      trend: {
        categories,
        leads: leadsSeries,
        orders: ordersSeries,
      },
      funnel,
      leadSources,
      queue: {
        leads: queueLeads.map((r) => ({
          id: String(r.id),
          code: String(r.code || ''),
          title: String(r.contact_name || r.code || '线索'),
          extra: String(r.city || ''),
          status: String(r.follow_status || ''),
          statusLabel:
            LEAD_STATUS_LABEL[String(r.follow_status)] ||
            String(r.follow_status || ''),
          createdAt: r.created_at,
        })),
        orders: queueOrders.map((r) => ({
          id: String(r.id),
          code: String(r.code || ''),
          title: String(r.customer_name || r.code || '订单'),
          extra: String(r.device_summary || ''),
          status: String(r.status || ''),
          statusLabel:
            ORDER_STATUS_LABEL[String(r.status)] || String(r.status || ''),
          createdAt: r.created_at,
        })),
      },
    };
  }

  private async count(sql: string, params: any[] = []) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(sql, params);
    return Number(rows[0]?.total || 0);
  }
}
