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
exports.AuthMiddleware = void 0;
const core_1 = require("@midwayjs/core");
const jwt_service_1 = require("../service/jwt.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
let AuthMiddleware = class AuthMiddleware {
    jwtService;
    resolve() {
        return async (ctx, next) => {
            const header = ctx.get('authorization') || '';
            const m = header.match(/^Bearer\s+(.+)$/i);
            if (!m) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
            }
            const payload = this.jwtService.verifyAccess(m[1].trim());
            const path = ctx.path || '';
            if (path.startsWith('/v1/admin') && payload.type !== 'admin') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.FORBIDDEN);
            }
            if (path.startsWith('/v1/mp') && payload.type !== 'mp') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.FORBIDDEN);
            }
            ctx.user = {
                userId: payload.sub,
                type: payload.type,
                role: payload.role,
            };
            return next();
        };
    }
    static getName() {
        return 'auth';
    }
};
exports.AuthMiddleware = AuthMiddleware;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], AuthMiddleware.prototype, "jwtService", void 0);
exports.AuthMiddleware = AuthMiddleware = __decorate([
    (0, core_1.Middleware)()
], AuthMiddleware);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXV0aC5taWRkbGV3YXJlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL21pZGRsZXdhcmUvYXV0aC5taWRkbGV3YXJlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRTtBQUVqRSx3REFBK0Q7QUFDL0QsbURBQStDO0FBQy9DLHVEQUFrRDtBQVMzQyxJQUFNLGNBQWMsR0FBcEIsTUFBTSxjQUFjO0lBRXpCLFVBQVUsQ0FBYTtJQUV2QixPQUFPO1FBQ0wsT0FBTyxLQUFLLEVBQUUsR0FBWSxFQUFFLElBQWtCLEVBQUUsRUFBRTtZQUNoRCxNQUFNLE1BQU0sR0FBRyxHQUFHLENBQUMsR0FBRyxDQUFDLGVBQWUsQ0FBQyxJQUFJLEVBQUUsQ0FBQztZQUM5QyxNQUFNLENBQUMsR0FBRyxNQUFNLENBQUMsS0FBSyxDQUFDLGtCQUFrQixDQUFDLENBQUM7WUFDM0MsSUFBSSxDQUFDLENBQUMsRUFBRSxDQUFDO2dCQUNQLE1BQU0sSUFBSSxvQkFBUSxDQUFDLHVCQUFTLENBQUMsWUFBWSxDQUFDLENBQUM7WUFDN0MsQ0FBQztZQUNELE1BQU0sT0FBTyxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUMsWUFBWSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO1lBQzFELE1BQU0sSUFBSSxHQUFHLEdBQUcsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO1lBRTVCLElBQUksSUFBSSxDQUFDLFVBQVUsQ0FBQyxXQUFXLENBQUMsSUFBSSxPQUFPLENBQUMsSUFBSSxLQUFLLE9BQU8sRUFBRSxDQUFDO2dCQUM3RCxNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLFNBQVMsQ0FBQyxDQUFDO1lBQzFDLENBQUM7WUFDRCxJQUFJLElBQUksQ0FBQyxVQUFVLENBQUMsUUFBUSxDQUFDLElBQUksT0FBTyxDQUFDLElBQUksS0FBSyxJQUFJLEVBQUUsQ0FBQztnQkFDdkQsTUFBTSxJQUFJLG9CQUFRLENBQUMsdUJBQVMsQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUMxQyxDQUFDO1lBRUQsR0FBRyxDQUFDLElBQUksR0FBRztnQkFDVCxNQUFNLEVBQUUsT0FBTyxDQUFDLEdBQUc7Z0JBQ25CLElBQUksRUFBRSxPQUFPLENBQUMsSUFBSTtnQkFDbEIsSUFBSSxFQUFFLE9BQU8sQ0FBQyxJQUFJO2FBQ25CLENBQUM7WUFDRixPQUFPLElBQUksRUFBRSxDQUFDO1FBQ2hCLENBQUMsQ0FBQztJQUNKLENBQUM7SUFFRCxNQUFNLENBQUMsT0FBTztRQUNaLE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUM7Q0FDRixDQUFBO0FBakNZLHdDQUFjO0FBRXpCO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ0csd0JBQVU7a0RBQUM7eUJBRlosY0FBYztJQUQxQixJQUFBLGlCQUFVLEdBQUU7R0FDQSxjQUFjLENBaUMxQiJ9