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

const FUNNEL_COLORS = ['#5ab1ef', '#b6a2de', '#67e0e3', '#2ec7c9'];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function ymdLocal(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function weekdayLabel(d: Date) {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
}

function wan(amount: number) {
  return Math.round((amount / 10000) * 10) / 10;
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
    const yearStart = `${now.getFullYear()}-01-01`;

    const [
      leadsToday,
      leadsMonth,
      pendingLeads,
      pendingOrders,
      ordersMonth,
      fulfillingOrders,
      ordersTotal,
      monthDeal,
      yearDeal,
      funnelLeads,
      funnelFollowing,
      funnelContracted,
      funnelInstalled,
      trendLeads,
      trendOrders,
      sources,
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
      this.sumDeal(monthStart),
      this.sumDeal(yearStart),
      this.count(`SELECT COUNT(1) AS total FROM lead_intent`),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status IN ('following','contracted')`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status = 'contracted'`
      ),
      this.count(
        `SELECT COUNT(1) AS total FROM lease_order WHERE status IN ('fulfilling','done')`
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

    const funnel = [
      { name: '留资线索', value: funnelLeads, color: FUNNEL_COLORS[0] },
      { name: '商务跟进', value: funnelFollowing, color: FUNNEL_COLORS[1] },
      { name: '已签合同', value: funnelContracted, color: FUNNEL_COLORS[2] },
      { name: '装机完成', value: funnelInstalled, color: FUNNEL_COLORS[3] },
    ];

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
        monthDealWan: wan(monthDeal),
        yearDealWan: wan(yearDeal),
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
    };
  }

  private async count(sql: string, params: any[] = []) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(sql, params);
    return Number(rows[0]?.total || 0);
  }

  private async sumDeal(fromDate: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(COALESCE(monthly_rent, 0) * COALESCE(lease_months, 0)), 0) AS total
       FROM lease_order
       WHERE status <> 'cancelled'
         AND created_at >= ?`,
      [fromDate]
    );
    return Number(rows[0]?.total || 0);
  }
}
