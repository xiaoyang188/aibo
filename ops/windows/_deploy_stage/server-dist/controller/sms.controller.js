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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmsController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const sms_service_1 = require("../service/sms.service");
class SmsSendDTO {
    phone;
    captchaToken;
    scene;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], SmsSendDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], SmsSendDTO.prototype, "captchaToken", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().valid('admin_login', 'admin_reset_password').required()),
    __metadata("design:type", String)
], SmsSendDTO.prototype, "scene", void 0);
let SmsController = class SmsController {
    ctx;
    smsService;
    async send(body) {
        const data = await this.smsService.sendAdminLoginCode({
            phone: body.phone,
            captchaToken: body.captchaToken,
            ip: this.ctx.ip,
            scene: body.scene,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
};
exports.SmsController = SmsController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], SmsController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", sms_service_1.SmsService)
], SmsController.prototype, "smsService", void 0);
__decorate([
    (0, core_1.Post)('/sms/send'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SmsSendDTO]),
    __metadata("design:returntype", Promise)
], SmsController.prototype, "send", null);
exports.SmsController = SmsController = __decorate([
    (0, core_1.Controller)('/v1/common')
], SmsController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic21zLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9zbXMuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBZ0U7QUFFaEUsaURBQW9EO0FBQ3BELHlEQUE0QztBQUM1Qyx3REFBb0Q7QUFFcEQsTUFBTSxVQUFVO0lBRWQsS0FBSyxDQUFTO0lBR2QsWUFBWSxDQUFTO0lBR3JCLEtBQUssQ0FBUztDQUNmO0FBUEM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQyxPQUFPLENBQUMsZUFBZSxDQUFDLENBQUM7O3lDQUN0RDtBQUdkO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7Z0RBQ2Q7QUFHckI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLEtBQUssQ0FBQyxhQUFhLEVBQUUsc0JBQXNCLENBQUMsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7eUNBQ2xFO0FBSVQsSUFBTSxhQUFhLEdBQW5CLE1BQU0sYUFBYTtJQUV4QixHQUFHLENBQVU7SUFHYixVQUFVLENBQWE7SUFHakIsQUFBTixLQUFLLENBQUMsSUFBSSxDQUFTLElBQWdCO1FBQ2pDLE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFVBQVUsQ0FBQyxrQkFBa0IsQ0FBQztZQUNwRCxLQUFLLEVBQUUsSUFBSSxDQUFDLEtBQUs7WUFDakIsWUFBWSxFQUFFLElBQUksQ0FBQyxZQUFZO1lBQy9CLEVBQUUsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLEVBQUU7WUFDZixLQUFLLEVBQUUsSUFBSSxDQUFDLEtBQUs7U0FDbEIsQ0FBQyxDQUFDO1FBQ0gsT0FBTyxJQUFBLGlCQUFFLEVBQUMsSUFBSSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDdEMsQ0FBQztDQUNGLENBQUE7QUFqQlksc0NBQWE7QUFFeEI7SUFEQyxJQUFBLGFBQU0sR0FBRTs7MENBQ0k7QUFHYjtJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNHLHdCQUFVO2lEQUFDO0FBR2pCO0lBREwsSUFBQSxXQUFJLEVBQUMsV0FBVyxDQUFDO0lBQ04sV0FBQSxJQUFBLFdBQUksR0FBRSxDQUFBOztxQ0FBTyxVQUFVOzt5Q0FRbEM7d0JBaEJVLGFBQWE7SUFEekIsSUFBQSxpQkFBVSxFQUFDLFlBQVksQ0FBQztHQUNaLGFBQWEsQ0FpQnpCIn0=