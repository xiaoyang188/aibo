"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const SOURCE_CHART_LABEL = {
    mp_list: '小程序 · 清单',
    mp_device: '小程序 · 单设备',
    mp_rent: '小程序 · 租机',
    web_coop: '官网 · 合作',
    admin: '后台录入',
};
const FUNNEL_COLORS = ['#c45a12', '#8a5a32', '#5c616b', '#3d7a5a'];
const LEAD_STATUS_LABEL = {
    pending: '待跟进',
    following: '跟进中',
    contracted: '已签合同',
    invalid: '无效线索',
};
const ORDER_STATUS_LABEL = {
    pending_install: '待装机',
    fulfilling: '已装机',
    done: '已完成',
    cancelled: '已取消',
};
function pad2(n) {
    return String(n).padStart(2, '0');
}
function ymdLocal(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function weekdayLabel(d) {
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
}
/** mysql2 可能返回 Date 对象，避免 String(date).slice(0,10) 变成 "Mon Aug 03" */
function toYmd(v) {
    if (!v)
        return '';
    if (v instanceof Date)
        return ymdLocal(v);
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}/.test(s))
        return s.slice(0, 10);
    const d = new Date(s);
    if (!Number.isNaN(d.getTime()))
        return ymdLocal(d);
    return s.slice(0, 10);
}
let DashboardService = class DashboardService {
    mysqlService;
    async getSummary() {
        const today = ymdLocal(new Date());
        const now = new Date();
        const monthStart = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-01`;
        const [leadsToday, leadsMonth, pendingLeads, pendingOrders, ordersMonth, fulfillingOrders, ordersTotal, funnelLeads, funnelFollowing, funnelContracted, funnelInstalled, trendLeads, trendOrders, sources, queueLeads, queueOrders,] = await Promise.all([
            this.count(`SELECT COUNT(1) AS total FROM lead_intent WHERE DATE(created_at) = ?`, [today]),
            this.count(`SELECT COUNT(1) AS total FROM lead_intent WHERE created_at >= ?`, [monthStart]),
            this.count(`SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status IN ('pending','following')`),
            this.count(`SELECT COUNT(1) AS total FROM lease_order WHERE status = 'pending_install'`),
            this.count(`SELECT COUNT(1) AS total FROM lease_order WHERE created_at >= ? AND status <> 'cancelled'`, [monthStart]),
            this.count(`SELECT COUNT(1) AS total FROM lease_order WHERE status = 'fulfilling'`),
            this.count(`SELECT COUNT(1) AS total FROM lease_order WHERE status <> 'cancelled'`),
            this.count(`SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status <> 'invalid'`),
            this.count(`SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status IN ('following','contracted')`),
            this.count(`SELECT COUNT(1) AS total FROM lead_intent WHERE follow_status = 'contracted'`),
            this.count(`SELECT COUNT(1) AS total FROM lease_order WHERE status = 'done'`),
            this.mysqlService.query(`SELECT DATE(created_at) AS d, COUNT(1) AS total
         FROM lead_intent
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
         GROUP BY DATE(created_at)`),
            this.mysqlService.query(`SELECT DATE(created_at) AS d, COUNT(1) AS total
         FROM lease_order
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
           AND status <> 'cancelled'
         GROUP BY DATE(created_at)`),
            this.mysqlService.query(`SELECT source, COUNT(1) AS total FROM lead_intent GROUP BY source`),
            this.mysqlService.query(`SELECT id, code, contact_name, city, follow_status, created_at
         FROM lead_intent
         WHERE follow_status IN ('pending','following')
         ORDER BY created_at DESC
         LIMIT 8`),
            this.mysqlService.query(`SELECT id, code, customer_name, device_summary, status, created_at
         FROM lease_order
         WHERE status = 'pending_install'
         ORDER BY created_at DESC
         LIMIT 8`),
        ]);
        const leadMap = new Map(trendLeads.map((r) => [toYmd(r.d), Number(r.total || 0)]));
        const orderMap = new Map(trendOrders.map((r) => [toYmd(r.d), Number(r.total || 0)]));
        const categories = [];
        const leadsSeries = [];
        const ordersSeries = [];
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
            const rate = prev && prev > 0 ? Math.round((value / prev) * 100) : null;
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
                    statusLabel: LEAD_STATUS_LABEL[String(r.follow_status)] ||
                        String(r.follow_status || ''),
                    createdAt: r.created_at,
                })),
                orders: queueOrders.map((r) => ({
                    id: String(r.id),
                    code: String(r.code || ''),
                    title: String(r.customer_name || r.code || '订单'),
                    extra: String(r.device_summary || ''),
                    status: String(r.status || ''),
                    statusLabel: ORDER_STATUS_LABEL[String(r.status)] || String(r.status || ''),
                    createdAt: r.created_at,
                })),
            },
        };
    }
    async count(sql, params = []) {
        const rows = await this.mysqlService.query(sql, params);
        return Number(rows[0]?.total || 0);
    }
};
exports.DashboardService = DashboardService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], DashboardService.prototype, "mysqlService", void 0);
exports.DashboardService = DashboardService = __decorate([
    (0, core_1.Provide)()
], DashboardService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGFzaGJvYXJkLnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS9kYXNoYm9hcmQuc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBaUQ7QUFFakQsbURBQStDO0FBRS9DLE1BQU0sa0JBQWtCLEdBQTJCO0lBQ2pELE9BQU8sRUFBRSxVQUFVO0lBQ25CLFNBQVMsRUFBRSxXQUFXO0lBQ3RCLE9BQU8sRUFBRSxVQUFVO0lBQ25CLFFBQVEsRUFBRSxTQUFTO0lBQ25CLEtBQUssRUFBRSxNQUFNO0NBQ2QsQ0FBQztBQUVGLE1BQU0sYUFBYSxHQUFHLENBQUMsU0FBUyxFQUFFLFNBQVMsRUFBRSxTQUFTLEVBQUUsU0FBUyxDQUFDLENBQUM7QUFFbkUsTUFBTSxpQkFBaUIsR0FBMkI7SUFDaEQsT0FBTyxFQUFFLEtBQUs7SUFDZCxTQUFTLEVBQUUsS0FBSztJQUNoQixVQUFVLEVBQUUsTUFBTTtJQUNsQixPQUFPLEVBQUUsTUFBTTtDQUNoQixDQUFDO0FBRUYsTUFBTSxrQkFBa0IsR0FBMkI7SUFDakQsZUFBZSxFQUFFLEtBQUs7SUFDdEIsVUFBVSxFQUFFLEtBQUs7SUFDakIsSUFBSSxFQUFFLEtBQUs7SUFDWCxTQUFTLEVBQUUsS0FBSztDQUNqQixDQUFDO0FBRUYsU0FBUyxJQUFJLENBQUMsQ0FBUztJQUNyQixPQUFPLE1BQU0sQ0FBQyxDQUFDLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLEdBQUcsQ0FBQyxDQUFDO0FBQ3BDLENBQUM7QUFFRCxTQUFTLFFBQVEsQ0FBQyxDQUFPO0lBQ3ZCLE9BQU8sR0FBRyxDQUFDLENBQUMsV0FBVyxFQUFFLElBQUksSUFBSSxDQUFDLENBQUMsQ0FBQyxRQUFRLEVBQUUsR0FBRyxDQUFDLENBQUMsSUFBSSxJQUFJLENBQUMsQ0FBQyxDQUFDLE9BQU8sRUFBRSxDQUFDLEVBQUUsQ0FBQztBQUM3RSxDQUFDO0FBRUQsU0FBUyxZQUFZLENBQUMsQ0FBTztJQUMzQixPQUFPLENBQUMsSUFBSSxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUM7QUFDaEUsQ0FBQztBQUVELHNFQUFzRTtBQUN0RSxTQUFTLEtBQUssQ0FBQyxDQUFVO0lBQ3ZCLElBQUksQ0FBQyxDQUFDO1FBQUUsT0FBTyxFQUFFLENBQUM7SUFDbEIsSUFBSSxDQUFDLFlBQVksSUFBSTtRQUFFLE9BQU8sUUFBUSxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQzFDLE1BQU0sQ0FBQyxHQUFHLE1BQU0sQ0FBQyxDQUFDLENBQUMsQ0FBQztJQUNwQixJQUFJLG9CQUFvQixDQUFDLElBQUksQ0FBQyxDQUFDLENBQUM7UUFBRSxPQUFPLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO0lBQ3hELE1BQU0sQ0FBQyxHQUFHLElBQUksSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQ3RCLElBQUksQ0FBQyxNQUFNLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxPQUFPLEVBQUUsQ0FBQztRQUFFLE9BQU8sUUFBUSxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQ25ELE9BQU8sQ0FBQyxDQUFDLEtBQUssQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7QUFDeEIsQ0FBQztBQUdNLElBQU0sZ0JBQWdCLEdBQXRCLE1BQU0sZ0JBQWdCO0lBRTNCLFlBQVksQ0FBZTtJQUUzQixLQUFLLENBQUMsVUFBVTtRQUNkLE1BQU0sS0FBSyxHQUFHLFFBQVEsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDLENBQUM7UUFDbkMsTUFBTSxHQUFHLEdBQUcsSUFBSSxJQUFJLEVBQUUsQ0FBQztRQUN2QixNQUFNLFVBQVUsR0FBRyxHQUFHLEdBQUcsQ0FBQyxXQUFXLEVBQUUsSUFBSSxJQUFJLENBQUMsR0FBRyxDQUFDLFFBQVEsRUFBRSxHQUFHLENBQUMsQ0FBQyxLQUFLLENBQUM7UUFFekUsTUFBTSxDQUNKLFVBQVUsRUFDVixVQUFVLEVBQ1YsWUFBWSxFQUNaLGFBQWEsRUFDYixXQUFXLEVBQ1gsZ0JBQWdCLEVBQ2hCLFdBQVcsRUFDWCxXQUFXLEVBQ1gsZUFBZSxFQUNmLGdCQUFnQixFQUNoQixlQUFlLEVBQ2YsVUFBVSxFQUNWLFdBQVcsRUFDWCxPQUFPLEVBQ1AsVUFBVSxFQUNWLFdBQVcsRUFDWixHQUFHLE1BQU0sT0FBTyxDQUFDLEdBQUcsQ0FBQztZQUNwQixJQUFJLENBQUMsS0FBSyxDQUNSLHNFQUFzRSxFQUN0RSxDQUFDLEtBQUssQ0FBQyxDQUNSO1lBQ0QsSUFBSSxDQUFDLEtBQUssQ0FDUixpRUFBaUUsRUFDakUsQ0FBQyxVQUFVLENBQUMsQ0FDYjtZQUNELElBQUksQ0FBQyxLQUFLLENBQ1IsMEZBQTBGLENBQzNGO1lBQ0QsSUFBSSxDQUFDLEtBQUssQ0FDUiw0RUFBNEUsQ0FDN0U7WUFDRCxJQUFJLENBQUMsS0FBSyxDQUNSLDJGQUEyRixFQUMzRixDQUFDLFVBQVUsQ0FBQyxDQUNiO1lBQ0QsSUFBSSxDQUFDLEtBQUssQ0FDUix1RUFBdUUsQ0FDeEU7WUFDRCxJQUFJLENBQUMsS0FBSyxDQUNSLHVFQUF1RSxDQUN4RTtZQUNELElBQUksQ0FBQyxLQUFLLENBQ1IsNEVBQTRFLENBQzdFO1lBQ0QsSUFBSSxDQUFDLEtBQUssQ0FDUiw2RkFBNkYsQ0FDOUY7WUFDRCxJQUFJLENBQUMsS0FBSyxDQUNSLDhFQUE4RSxDQUMvRTtZQUNELElBQUksQ0FBQyxLQUFLLENBQ1IsaUVBQWlFLENBQ2xFO1lBQ0QsSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQ3JCOzs7bUNBRzJCLENBQzVCO1lBQ0QsSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQ3JCOzs7O21DQUkyQixDQUM1QjtZQUNELElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUNyQixtRUFBbUUsQ0FDcEU7WUFDRCxJQUFJLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FDckI7Ozs7aUJBSVMsQ0FDVjtZQUNELElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUNyQjs7OztpQkFJUyxDQUNWO1NBQ0YsQ0FBQyxDQUFDO1FBRUgsTUFBTSxPQUFPLEdBQUcsSUFBSSxHQUFHLENBQ3JCLFVBQVUsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLEtBQUssSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQzFELENBQUM7UUFDRixNQUFNLFFBQVEsR0FBRyxJQUFJLEdBQUcsQ0FDdEIsV0FBVyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUMsS0FBSyxJQUFJLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FDM0QsQ0FBQztRQUVGLE1BQU0sVUFBVSxHQUFhLEVBQUUsQ0FBQztRQUNoQyxNQUFNLFdBQVcsR0FBYSxFQUFFLENBQUM7UUFDakMsTUFBTSxZQUFZLEdBQWEsRUFBRSxDQUFDO1FBQ2xDLEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLEVBQUUsQ0FBQyxFQUFFLEVBQUUsQ0FBQztZQUM1QixNQUFNLENBQUMsR0FBRyxJQUFJLElBQUksRUFBRSxDQUFDO1lBQ3JCLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLENBQUMsRUFBRSxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUM7WUFDdkIsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsT0FBTyxFQUFFLEdBQUcsQ0FBQyxDQUFDLENBQUM7WUFDM0IsTUFBTSxHQUFHLEdBQUcsUUFBUSxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQ3hCLFVBQVUsQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDakMsV0FBVyxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDO1lBQ3hDLFlBQVksQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQztRQUM1QyxDQUFDO1FBRUQsTUFBTSxZQUFZLEdBQUc7WUFDbkIsV0FBVztZQUNYLGVBQWU7WUFDZixnQkFBZ0I7WUFDaEIsZUFBZTtTQUNoQixDQUFDO1FBQ0YsTUFBTSxXQUFXLEdBQUcsQ0FBQyxNQUFNLEVBQUUsTUFBTSxFQUFFLE1BQU0sRUFBRSxNQUFNLENBQUMsQ0FBQztRQUNyRCxNQUFNLE1BQU0sR0FBRyxXQUFXLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUMsRUFBRSxFQUFFO1lBQ3pDLE1BQU0sS0FBSyxHQUFHLFlBQVksQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUM5QixNQUFNLElBQUksR0FBRyxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLFlBQVksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUM7WUFDbEQsTUFBTSxJQUFJLEdBQ1IsSUFBSSxJQUFJLElBQUksR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDLEdBQUcsR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQztZQUM3RCxPQUFPO2dCQUNMLElBQUk7Z0JBQ0osS0FBSztnQkFDTCxLQUFLLEVBQUUsYUFBYSxDQUFDLENBQUMsQ0FBQztnQkFDdkIsSUFBSTthQUNMLENBQUM7UUFDSixDQUFDLENBQUMsQ0FBQztRQUVILE1BQU0sV0FBVyxHQUFHLE9BQU87YUFDeEIsR0FBRyxDQUFDLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO1lBQ1gsSUFBSSxFQUFFLGtCQUFrQixDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLENBQUMsSUFBSSxNQUFNLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQztZQUM5RCxLQUFLLEVBQUUsTUFBTSxDQUFDLENBQUMsQ0FBQyxLQUFLLElBQUksQ0FBQyxDQUFDO1NBQzVCLENBQUMsQ0FBQzthQUNGLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxDQUFDLEtBQUssR0FBRyxDQUFDLENBQUM7YUFDMUIsSUFBSSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxDQUFDLEtBQUssR0FBRyxDQUFDLENBQUMsS0FBSyxDQUFDLENBQUM7UUFFckMsT0FBTztZQUNMLFFBQVEsRUFBRTtnQkFDUixVQUFVO2dCQUNWLFVBQVU7Z0JBQ1YsYUFBYTtnQkFDYixXQUFXO2dCQUNYLGdCQUFnQjtnQkFDaEIsV0FBVztnQkFDWCxZQUFZO2FBQ2I7WUFDRCxNQUFNLEVBQUU7Z0JBQ04sWUFBWTtnQkFDWixhQUFhO2dCQUNiLGdCQUFnQjthQUNqQjtZQUNELEtBQUssRUFBRTtnQkFDTCxVQUFVO2dCQUNWLEtBQUssRUFBRSxXQUFXO2dCQUNsQixNQUFNLEVBQUUsWUFBWTthQUNyQjtZQUNELE1BQU07WUFDTixXQUFXO1lBQ1gsS0FBSyxFQUFFO2dCQUNMLEtBQUssRUFBRSxVQUFVLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO29CQUM1QixFQUFFLEVBQUUsTUFBTSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUM7b0JBQ2hCLElBQUksRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7b0JBQzFCLEtBQUssRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLFlBQVksSUFBSSxDQUFDLENBQUMsSUFBSSxJQUFJLElBQUksQ0FBQztvQkFDL0MsS0FBSyxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztvQkFDM0IsTUFBTSxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUMsYUFBYSxJQUFJLEVBQUUsQ0FBQztvQkFDckMsV0FBVyxFQUNULGlCQUFpQixDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsYUFBYSxDQUFDLENBQUM7d0JBQzFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsYUFBYSxJQUFJLEVBQUUsQ0FBQztvQkFDL0IsU0FBUyxFQUFFLENBQUMsQ0FBQyxVQUFVO2lCQUN4QixDQUFDLENBQUM7Z0JBQ0gsTUFBTSxFQUFFLFdBQVcsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7b0JBQzlCLEVBQUUsRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztvQkFDaEIsSUFBSSxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztvQkFDMUIsS0FBSyxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUMsYUFBYSxJQUFJLENBQUMsQ0FBQyxJQUFJLElBQUksSUFBSSxDQUFDO29CQUNoRCxLQUFLLEVBQUUsTUFBTSxDQUFDLENBQUMsQ0FBQyxjQUFjLElBQUksRUFBRSxDQUFDO29CQUNyQyxNQUFNLEVBQUUsTUFBTSxDQUFDLENBQUMsQ0FBQyxNQUFNLElBQUksRUFBRSxDQUFDO29CQUM5QixXQUFXLEVBQ1Qsa0JBQWtCLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxJQUFJLE1BQU0sQ0FBQyxDQUFDLENBQUMsTUFBTSxJQUFJLEVBQUUsQ0FBQztvQkFDaEUsU0FBUyxFQUFFLENBQUMsQ0FBQyxVQUFVO2lCQUN4QixDQUFDLENBQUM7YUFDSjtTQUNGLENBQUM7SUFDSixDQUFDO0lBRU8sS0FBSyxDQUFDLEtBQUssQ0FBQyxHQUFXLEVBQUUsU0FBZ0IsRUFBRTtRQUNqRCxNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUFrQixHQUFHLEVBQUUsTUFBTSxDQUFDLENBQUM7UUFDekUsT0FBTyxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxFQUFFLEtBQUssSUFBSSxDQUFDLENBQUMsQ0FBQztJQUNyQyxDQUFDO0NBQ0YsQ0FBQTtBQW5NWSw0Q0FBZ0I7QUFFM0I7SUFEQyxJQUFBLGFBQU0sR0FBRTs4QkFDSyw0QkFBWTtzREFBQzsyQkFGaEIsZ0JBQWdCO0lBRDVCLElBQUEsY0FBTyxHQUFFO0dBQ0csZ0JBQWdCLENBbU01QiJ9