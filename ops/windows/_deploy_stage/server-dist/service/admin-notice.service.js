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
exports.AdminNoticeService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const admin_notice_stream_service_1 = require("./admin-notice-stream.service");
function relativeTime(d) {
    const diff = Date.now() - d.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1)
        return '刚刚';
    if (min < 60)
        return `${min}分钟前`;
    const hour = Math.floor(min / 60);
    if (hour < 24)
        return `${hour}小时前`;
    const day = Math.floor(hour / 24);
    if (day === 1)
        return '昨天';
    if (day < 7)
        return `${day}天前`;
    return d.toISOString().slice(0, 10);
}
let AdminNoticeService = class AdminNoticeService {
    mysqlService;
    adminNoticeStreamService;
    toPayload(r) {
        return {
            id: r.id,
            type: r.type,
            title: r.title,
            message: r.message,
            refType: r.ref_type,
            refId: r.ref_id,
            isRead: Number(r.is_read) === 1,
            date: relativeTime(new Date(r.created_at)),
            createdAt: new Date(r.created_at).toISOString(),
        };
    }
    async notifyNewLead(input) {
        const parts = [
            input.code,
            input.contactName,
            input.city?.trim() || '',
            input.sourceLabel || '',
        ].filter(Boolean);
        const id = (0, crypto_1.newId)('notice');
        await this.mysqlService.execute(`INSERT INTO admin_notice (id, type, title, message, ref_type, ref_id, is_read, created_at)
       VALUES (?, 'lead', ?, ?, 'lead', ?, 0, NOW())`, [
            id,
            '新留资线索',
            parts.join(' · '),
            input.leadId,
        ]);
        const item = this.toPayload({
            id,
            type: 'lead',
            title: '新留资线索',
            message: parts.join(' · '),
            ref_type: 'lead',
            ref_id: input.leadId,
            is_read: 0,
            created_at: new Date(),
        });
        this.adminNoticeStreamService.publishNotice(item);
        return id;
    }
    async list(limit = 20) {
        const size = Math.min(50, Math.max(1, Number(limit) || 20));
        const rows = await this.mysqlService.query(`SELECT * FROM admin_notice ORDER BY created_at DESC LIMIT ?`, [size]);
        const unreadRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM admin_notice WHERE is_read = 0`);
        return {
            list: rows.map((r) => this.toPayload(r)),
            unreadCount: Number(unreadRows[0]?.total || 0),
        };
    }
    async markRead(id) {
        const rows = await this.mysqlService.query(`SELECT id FROM admin_notice WHERE id = ? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '消息不存在');
        await this.mysqlService.execute(`UPDATE admin_notice SET is_read = 1 WHERE id = ?`, [id]);
        return { id, isRead: true };
    }
    async markAllRead() {
        await this.mysqlService.execute(`UPDATE admin_notice SET is_read = 1 WHERE is_read = 0`);
        return { ok: true };
    }
    async clearAll() {
        await this.mysqlService.execute(`DELETE FROM admin_notice`);
        return { ok: true };
    }
};
exports.AdminNoticeService = AdminNoticeService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], AdminNoticeService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", admin_notice_stream_service_1.AdminNoticeStreamService)
], AdminNoticeService.prototype, "adminNoticeStreamService", void 0);
exports.AdminNoticeService = AdminNoticeService = __decorate([
    (0, core_1.Provide)()
], AdminNoticeService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYWRtaW4tbm90aWNlLnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS9hZG1pbi1ub3RpY2Uuc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBaUQ7QUFFakQsbURBQStDO0FBQy9DLG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQsNkNBQXlDO0FBQ3pDLCtFQUd1QztBQWF2QyxTQUFTLFlBQVksQ0FBQyxDQUFPO0lBQzNCLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxHQUFHLEVBQUUsR0FBRyxDQUFDLENBQUMsT0FBTyxFQUFFLENBQUM7SUFDdEMsTUFBTSxHQUFHLEdBQUcsSUFBSSxDQUFDLEtBQUssQ0FBQyxJQUFJLEdBQUcsS0FBSyxDQUFDLENBQUM7SUFDckMsSUFBSSxHQUFHLEdBQUcsQ0FBQztRQUFFLE9BQU8sSUFBSSxDQUFDO0lBQ3pCLElBQUksR0FBRyxHQUFHLEVBQUU7UUFBRSxPQUFPLEdBQUcsR0FBRyxLQUFLLENBQUM7SUFDakMsTUFBTSxJQUFJLEdBQUcsSUFBSSxDQUFDLEtBQUssQ0FBQyxHQUFHLEdBQUcsRUFBRSxDQUFDLENBQUM7SUFDbEMsSUFBSSxJQUFJLEdBQUcsRUFBRTtRQUFFLE9BQU8sR0FBRyxJQUFJLEtBQUssQ0FBQztJQUNuQyxNQUFNLEdBQUcsR0FBRyxJQUFJLENBQUMsS0FBSyxDQUFDLElBQUksR0FBRyxFQUFFLENBQUMsQ0FBQztJQUNsQyxJQUFJLEdBQUcsS0FBSyxDQUFDO1FBQUUsT0FBTyxJQUFJLENBQUM7SUFDM0IsSUFBSSxHQUFHLEdBQUcsQ0FBQztRQUFFLE9BQU8sR0FBRyxHQUFHLElBQUksQ0FBQztJQUMvQixPQUFPLENBQUMsQ0FBQyxXQUFXLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO0FBQ3RDLENBQUM7QUFHTSxJQUFNLGtCQUFrQixHQUF4QixNQUFNLGtCQUFrQjtJQUU3QixZQUFZLENBQWU7SUFHM0Isd0JBQXdCLENBQTJCO0lBRTNDLFNBQVMsQ0FDZixDQUdDO1FBRUQsT0FBTztZQUNMLEVBQUUsRUFBRSxDQUFDLENBQUMsRUFBRTtZQUNSLElBQUksRUFBRSxDQUFDLENBQUMsSUFBSTtZQUNaLEtBQUssRUFBRSxDQUFDLENBQUMsS0FBSztZQUNkLE9BQU8sRUFBRSxDQUFDLENBQUMsT0FBTztZQUNsQixPQUFPLEVBQUUsQ0FBQyxDQUFDLFFBQVE7WUFDbkIsS0FBSyxFQUFFLENBQUMsQ0FBQyxNQUFNO1lBQ2YsTUFBTSxFQUFFLE1BQU0sQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLEtBQUssQ0FBQztZQUMvQixJQUFJLEVBQUUsWUFBWSxDQUFDLElBQUksSUFBSSxDQUFDLENBQUMsQ0FBQyxVQUFVLENBQUMsQ0FBQztZQUMxQyxTQUFTLEVBQUUsSUFBSSxJQUFJLENBQUMsQ0FBQyxDQUFDLFVBQVUsQ0FBQyxDQUFDLFdBQVcsRUFBRTtTQUNoRCxDQUFDO0lBQ0osQ0FBQztJQUVELEtBQUssQ0FBQyxhQUFhLENBQUMsS0FNbkI7UUFDQyxNQUFNLEtBQUssR0FBRztZQUNaLEtBQUssQ0FBQyxJQUFJO1lBQ1YsS0FBSyxDQUFDLFdBQVc7WUFDakIsS0FBSyxDQUFDLElBQUksRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFO1lBQ3hCLEtBQUssQ0FBQyxXQUFXLElBQUksRUFBRTtTQUN4QixDQUFDLE1BQU0sQ0FBQyxPQUFPLENBQUMsQ0FBQztRQUNsQixNQUFNLEVBQUUsR0FBRyxJQUFBLGNBQUssRUFBQyxRQUFRLENBQUMsQ0FBQztRQUMzQixNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUM3QjtxREFDK0MsRUFDL0M7WUFDRSxFQUFFO1lBQ0YsT0FBTztZQUNQLEtBQUssQ0FBQyxJQUFJLENBQUMsS0FBSyxDQUFDO1lBQ2pCLEtBQUssQ0FBQyxNQUFNO1NBQ2IsQ0FDRixDQUFDO1FBQ0YsTUFBTSxJQUFJLEdBQUcsSUFBSSxDQUFDLFNBQVMsQ0FBQztZQUMxQixFQUFFO1lBQ0YsSUFBSSxFQUFFLE1BQU07WUFDWixLQUFLLEVBQUUsT0FBTztZQUNkLE9BQU8sRUFBRSxLQUFLLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQztZQUMxQixRQUFRLEVBQUUsTUFBTTtZQUNoQixNQUFNLEVBQUUsS0FBSyxDQUFDLE1BQU07WUFDcEIsT0FBTyxFQUFFLENBQUM7WUFDVixVQUFVLEVBQUUsSUFBSSxJQUFJLEVBQUU7U0FDdkIsQ0FBQyxDQUFDO1FBQ0gsSUFBSSxDQUFDLHdCQUF3QixDQUFDLGFBQWEsQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUNsRCxPQUFPLEVBQUUsQ0FBQztJQUNaLENBQUM7SUFFRCxLQUFLLENBQUMsSUFBSSxDQUFDLEtBQUssR0FBRyxFQUFFO1FBQ25CLE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxFQUFFLE1BQU0sQ0FBQyxLQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQyxDQUFDO1FBQzVELE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQ3hDLDZEQUE2RCxFQUM3RCxDQUFDLElBQUksQ0FBQyxDQUNQLENBQUM7UUFDRixNQUFNLFVBQVUsR0FBRyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUM5Qyw4REFBOEQsQ0FDL0QsQ0FBQztRQUNGLE9BQU87WUFDTCxJQUFJLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUN4QyxXQUFXLEVBQUUsTUFBTSxDQUFDLFVBQVUsQ0FBQyxDQUFDLENBQUMsRUFBRSxLQUFLLElBQUksQ0FBQyxDQUFDO1NBQy9DLENBQUM7SUFDSixDQUFDO0lBRUQsS0FBSyxDQUFDLFFBQVEsQ0FBQyxFQUFVO1FBQ3ZCLE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQ3hDLGtEQUFrRCxFQUNsRCxDQUFDLEVBQUUsQ0FBQyxDQUNMLENBQUM7UUFDRixJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU07WUFBRSxNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUNuRSxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUM3QixrREFBa0QsRUFDbEQsQ0FBQyxFQUFFLENBQUMsQ0FDTCxDQUFDO1FBQ0YsT0FBTyxFQUFFLEVBQUUsRUFBRSxNQUFNLEVBQUUsSUFBSSxFQUFFLENBQUM7SUFDOUIsQ0FBQztJQUVELEtBQUssQ0FBQyxXQUFXO1FBQ2YsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLE9BQU8sQ0FDN0IsdURBQXVELENBQ3hELENBQUM7UUFDRixPQUFPLEVBQUUsRUFBRSxFQUFFLElBQUksRUFBRSxDQUFDO0lBQ3RCLENBQUM7SUFFRCxLQUFLLENBQUMsUUFBUTtRQUNaLE1BQU0sSUFBSSxDQUFDLFlBQVksQ0FBQyxPQUFPLENBQUMsMEJBQTBCLENBQUMsQ0FBQztRQUM1RCxPQUFPLEVBQUUsRUFBRSxFQUFFLElBQUksRUFBRSxDQUFDO0lBQ3RCLENBQUM7Q0FDRixDQUFBO0FBdkdZLGdEQUFrQjtBQUU3QjtJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNLLDRCQUFZO3dEQUFDO0FBRzNCO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ2lCLHNEQUF3QjtvRUFBQzs2QkFMeEMsa0JBQWtCO0lBRDlCLElBQUEsY0FBTyxHQUFFO0dBQ0csa0JBQWtCLENBdUc5QiJ9