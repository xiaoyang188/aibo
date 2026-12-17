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
exports.HealthController = void 0;
const core_1 = require("@midwayjs/core");
const api_response_1 = require("../common/api-response");
const health_service_1 = require("../service/health.service");
let HealthController = class HealthController {
    ctx;
    healthService;
    async health() {
        const [mysql, redis] = await Promise.all([
            this.healthService.checkMysql(),
            this.healthService.checkRedis(),
        ]);
        const healthy = mysql.status === 'ok' && redis.status === 'ok';
        const data = {
            status: healthy ? 'ok' : 'degraded',
            uptime: Math.floor(process.uptime()),
            version: '0.1.0-foundation',
            checks: { mysql, redis },
        };
        if (!healthy) {
            // 见 05-ops-observability：依赖失败 HTTP 503，data 仍返回 checks
            this.ctx.status = 503;
            return {
                code: 50300,
                msg: 'service unavailable',
                data,
                requestId: this.ctx.requestId,
            };
        }
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
};
exports.HealthController = HealthController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], HealthController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", health_service_1.HealthService)
], HealthController.prototype, "healthService", void 0);
__decorate([
    (0, core_1.Get)('/health'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "health", null);
exports.HealthController = HealthController = __decorate([
    (0, core_1.Controller)('/v1/common')
], HealthController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaGVhbHRoLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9oZWFsdGguY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBeUQ7QUFFekQseURBQTRDO0FBQzVDLDhEQUEwRDtBQUduRCxJQUFNLGdCQUFnQixHQUF0QixNQUFNLGdCQUFnQjtJQUUzQixHQUFHLENBQVU7SUFHYixhQUFhLENBQWdCO0lBR3ZCLEFBQU4sS0FBSyxDQUFDLE1BQU07UUFDVixNQUFNLENBQUMsS0FBSyxFQUFFLEtBQUssQ0FBQyxHQUFHLE1BQU0sT0FBTyxDQUFDLEdBQUcsQ0FBQztZQUN2QyxJQUFJLENBQUMsYUFBYSxDQUFDLFVBQVUsRUFBRTtZQUMvQixJQUFJLENBQUMsYUFBYSxDQUFDLFVBQVUsRUFBRTtTQUNoQyxDQUFDLENBQUM7UUFFSCxNQUFNLE9BQU8sR0FBRyxLQUFLLENBQUMsTUFBTSxLQUFLLElBQUksSUFBSSxLQUFLLENBQUMsTUFBTSxLQUFLLElBQUksQ0FBQztRQUMvRCxNQUFNLElBQUksR0FBRztZQUNYLE1BQU0sRUFBRSxPQUFPLENBQUMsQ0FBQyxDQUFFLElBQWMsQ0FBQyxDQUFDLENBQUUsVUFBb0I7WUFDekQsTUFBTSxFQUFFLElBQUksQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDLE1BQU0sRUFBRSxDQUFDO1lBQ3BDLE9BQU8sRUFBRSxrQkFBa0I7WUFDM0IsTUFBTSxFQUFFLEVBQUUsS0FBSyxFQUFFLEtBQUssRUFBRTtTQUN6QixDQUFDO1FBRUYsSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDO1lBQ2IsdURBQXVEO1lBQ3ZELElBQUksQ0FBQyxHQUFHLENBQUMsTUFBTSxHQUFHLEdBQUcsQ0FBQztZQUN0QixPQUFPO2dCQUNMLElBQUksRUFBRSxLQUFLO2dCQUNYLEdBQUcsRUFBRSxxQkFBcUI7Z0JBQzFCLElBQUk7Z0JBQ0osU0FBUyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUzthQUM5QixDQUFDO1FBQ0osQ0FBQztRQUVELE9BQU8sSUFBQSxpQkFBRSxFQUFDLElBQUksRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQ3RDLENBQUM7Q0FDRixDQUFBO0FBbkNZLDRDQUFnQjtBQUUzQjtJQURDLElBQUEsYUFBTSxHQUFFOzs2Q0FDSTtBQUdiO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ00sOEJBQWE7dURBQUM7QUFHdkI7SUFETCxJQUFBLFVBQUcsRUFBQyxTQUFTLENBQUM7Ozs7OENBMkJkOzJCQWxDVSxnQkFBZ0I7SUFENUIsSUFBQSxpQkFBVSxFQUFDLFlBQVksQ0FBQztHQUNaLGdCQUFnQixDQW1DNUIifQ==