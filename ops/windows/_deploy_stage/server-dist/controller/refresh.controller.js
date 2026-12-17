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
exports.RefreshController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const jwt_service_1 = require("../service/jwt.service");
class RefreshDTO {
    refreshToken;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], RefreshDTO.prototype, "refreshToken", void 0);
let RefreshController = class RefreshController {
    ctx;
    jwtService;
    async refresh(body) {
        const tokens = await this.jwtService.refresh(body.refreshToken);
        return (0, api_response_1.ok)(tokens, this.ctx.requestId);
    }
};
exports.RefreshController = RefreshController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], RefreshController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], RefreshController.prototype, "jwtService", void 0);
__decorate([
    (0, core_1.Post)('/refresh'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [RefreshDTO]),
    __metadata("design:returntype", Promise)
], RefreshController.prototype, "refresh", null);
exports.RefreshController = RefreshController = __decorate([
    (0, core_1.Controller)('/v1/common/auth')
], RefreshController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicmVmcmVzaC5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvcmVmcmVzaC5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFnRTtBQUVoRSxpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLHdEQUFvRDtBQUVwRCxNQUFNLFVBQVU7SUFFZCxZQUFZLENBQVM7Q0FDdEI7QUFEQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUM7O2dEQUNkO0FBSWhCLElBQU0saUJBQWlCLEdBQXZCLE1BQU0saUJBQWlCO0lBRTVCLEdBQUcsQ0FBVTtJQUdiLFVBQVUsQ0FBYTtJQUdqQixBQUFOLEtBQUssQ0FBQyxPQUFPLENBQVMsSUFBZ0I7UUFDcEMsTUFBTSxNQUFNLEdBQUcsTUFBTSxJQUFJLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUM7UUFDaEUsT0FBTyxJQUFBLGlCQUFFLEVBQUMsTUFBTSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDeEMsQ0FBQztDQUNGLENBQUE7QUFaWSw4Q0FBaUI7QUFFNUI7SUFEQyxJQUFBLGFBQU0sR0FBRTs7OENBQ0k7QUFHYjtJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNHLHdCQUFVO3FEQUFDO0FBR2pCO0lBREwsSUFBQSxXQUFJLEVBQUMsVUFBVSxDQUFDO0lBQ0YsV0FBQSxJQUFBLFdBQUksR0FBRSxDQUFBOztxQ0FBTyxVQUFVOztnREFHckM7NEJBWFUsaUJBQWlCO0lBRDdCLElBQUEsaUJBQVUsRUFBQyxpQkFBaUIsQ0FBQztHQUNqQixpQkFBaUIsQ0FZN0IifQ==