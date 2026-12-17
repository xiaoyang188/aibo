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
exports.LoginRequiredMiddleware = void 0;
const core_1 = require("@midwayjs/core");
const jwt_service_1 = require("../service/jwt.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
/** 任意有效登录态（mp / admin），用于 /v1/common/* 需登录接口 */
let LoginRequiredMiddleware = class LoginRequiredMiddleware {
    jwtService;
    resolve() {
        return async (ctx, next) => {
            const header = ctx.get('authorization') || '';
            const m = header.match(/^Bearer\s+(.+)$/i);
            if (!m) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
            }
            const payload = this.jwtService.verifyAccess(m[1].trim());
            ctx.user = {
                userId: payload.sub,
                type: payload.type,
                role: payload.role,
            };
            return next();
        };
    }
    static getName() {
        return 'loginRequired';
    }
};
exports.LoginRequiredMiddleware = LoginRequiredMiddleware;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], LoginRequiredMiddleware.prototype, "jwtService", void 0);
exports.LoginRequiredMiddleware = LoginRequiredMiddleware = __decorate([
    (0, core_1.Middleware)()
], LoginRequiredMiddleware);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibG9naW4tcmVxdWlyZWQubWlkZGxld2FyZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9taWRkbGV3YXJlL2xvZ2luLXJlcXVpcmVkLm1pZGRsZXdhcmUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7O0FBQUEseUNBQWlFO0FBRWpFLHdEQUFvRDtBQUNwRCxtREFBK0M7QUFDL0MsdURBQWtEO0FBRWxELGdEQUFnRDtBQUV6QyxJQUFNLHVCQUF1QixHQUE3QixNQUFNLHVCQUF1QjtJQUVsQyxVQUFVLENBQWE7SUFFdkIsT0FBTztRQUNMLE9BQU8sS0FBSyxFQUFFLEdBQVksRUFBRSxJQUFrQixFQUFFLEVBQUU7WUFDaEQsTUFBTSxNQUFNLEdBQUcsR0FBRyxDQUFDLEdBQUcsQ0FBQyxlQUFlLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDOUMsTUFBTSxDQUFDLEdBQUcsTUFBTSxDQUFDLEtBQUssQ0FBQyxrQkFBa0IsQ0FBQyxDQUFDO1lBQzNDLElBQUksQ0FBQyxDQUFDLEVBQUUsQ0FBQztnQkFDUCxNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLFlBQVksQ0FBQyxDQUFDO1lBQzdDLENBQUM7WUFDRCxNQUFNLE9BQU8sR0FBRyxJQUFJLENBQUMsVUFBVSxDQUFDLFlBQVksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQztZQUMxRCxHQUFHLENBQUMsSUFBSSxHQUFHO2dCQUNULE1BQU0sRUFBRSxPQUFPLENBQUMsR0FBRztnQkFDbkIsSUFBSSxFQUFFLE9BQU8sQ0FBQyxJQUFJO2dCQUNsQixJQUFJLEVBQUUsT0FBTyxDQUFDLElBQUk7YUFDbkIsQ0FBQztZQUNGLE9BQU8sSUFBSSxFQUFFLENBQUM7UUFDaEIsQ0FBQyxDQUFDO0lBQ0osQ0FBQztJQUVELE1BQU0sQ0FBQyxPQUFPO1FBQ1osT0FBTyxlQUFlLENBQUM7SUFDekIsQ0FBQztDQUNGLENBQUE7QUF4QlksMERBQXVCO0FBRWxDO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ0csd0JBQVU7MkRBQUM7a0NBRlosdUJBQXVCO0lBRG5DLElBQUEsaUJBQVUsR0FBRTtHQUNBLHVCQUF1QixDQXdCbkMifQ==