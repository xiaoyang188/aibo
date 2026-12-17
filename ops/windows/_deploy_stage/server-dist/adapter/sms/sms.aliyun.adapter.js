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
exports.SmsAliyunAdapter = void 0;
const core_1 = require("@midwayjs/core");
const biz_error_1 = require("../../common/biz-error");
const error_codes_1 = require("../../common/error-codes");
// CommonJS 默认导出
// eslint-disable-next-line @typescript-eslint/no-require-imports
const RPCClient = require('@alicloud/pop-core');
function requireEnv(keys) {
    const missing = keys.filter((k) => !String(process.env[k] || '').trim());
    if (missing.length) {
        throw new Error(`SMS_MODE=prod 缺少环境变量: ${missing.join(', ')}（见 server/.env.example）`);
    }
}
/** SMS_MODE=prod：阿里云 Dysmsapi SendSms */
let SmsAliyunAdapter = class SmsAliyunAdapter {
    client = null;
    signName = '';
    templateCode = '';
    async init() {
        if ((process.env.SMS_MODE || 'test') !== 'prod')
            return;
        requireEnv([
            'ALIYUN_ACCESS_KEY_ID',
            'ALIYUN_ACCESS_KEY_SECRET',
            'SMS_SIGN_NAME',
            'SMS_TEMPLATE_CODE',
        ]);
        this.signName = process.env.SMS_SIGN_NAME.trim();
        this.templateCode = process.env.SMS_TEMPLATE_CODE.trim();
        this.client = new RPCClient({
            accessKeyId: process.env.ALIYUN_ACCESS_KEY_ID.trim(),
            accessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET.trim(),
            endpoint: 'https://dysmsapi.aliyuncs.com',
            apiVersion: '2017-05-25',
        });
    }
    async sendVerificationCode(phone, code, _scene) {
        if (!this.client) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.SMS_UNAVAILABLE, '阿里云短信未初始化，请检查 SMS_MODE=prod 与密钥配置');
        }
        try {
            const res = await this.client.request('SendSms', {
                PhoneNumbers: phone,
                SignName: this.signName,
                TemplateCode: this.templateCode,
                TemplateParam: JSON.stringify({ code }),
            }, { method: 'POST' });
            if (res?.Code && String(res.Code) !== 'OK') {
                console.error(JSON.stringify({
                    level: 'error',
                    msg: 'aliyun sms failed',
                    code: res.Code,
                    message: res.Message,
                }));
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.SMS_UNAVAILABLE);
            }
        }
        catch (e) {
            if (e instanceof biz_error_1.BizError)
                throw e;
            console.error(JSON.stringify({
                level: 'error',
                msg: 'aliyun sms exception',
                error: e instanceof Error ? e.message : String(e),
            }));
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.SMS_UNAVAILABLE);
        }
    }
};
exports.SmsAliyunAdapter = SmsAliyunAdapter;
__decorate([
    (0, core_1.Init)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SmsAliyunAdapter.prototype, "init", null);
exports.SmsAliyunAdapter = SmsAliyunAdapter = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], SmsAliyunAdapter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic21zLmFsaXl1bi5hZGFwdGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vc3JjL2FkYXB0ZXIvc21zL3Ntcy5hbGl5dW4uYWRhcHRlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBaUU7QUFFakUsc0RBQWtEO0FBQ2xELDBEQUFxRDtBQUVyRCxnQkFBZ0I7QUFDaEIsaUVBQWlFO0FBQ2pFLE1BQU0sU0FBUyxHQUFHLE9BQU8sQ0FBQyxvQkFBb0IsQ0FBQyxDQUFDO0FBRWhELFNBQVMsVUFBVSxDQUFDLElBQWM7SUFDaEMsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxNQUFNLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO0lBQ3pFLElBQUksT0FBTyxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQ25CLE1BQU0sSUFBSSxLQUFLLENBQ2IseUJBQXlCLE9BQU8sQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLHlCQUF5QixDQUNyRSxDQUFDO0lBQ0osQ0FBQztBQUNILENBQUM7QUFFRCx5Q0FBeUM7QUFHbEMsSUFBTSxnQkFBZ0IsR0FBdEIsTUFBTSxnQkFBZ0I7SUFDbkIsTUFBTSxHQUFRLElBQUksQ0FBQztJQUNuQixRQUFRLEdBQUcsRUFBRSxDQUFDO0lBQ2QsWUFBWSxHQUFHLEVBQUUsQ0FBQztJQUdwQixBQUFOLEtBQUssQ0FBQyxJQUFJO1FBQ1IsSUFBSSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsUUFBUSxJQUFJLE1BQU0sQ0FBQyxLQUFLLE1BQU07WUFBRSxPQUFPO1FBQ3hELFVBQVUsQ0FBQztZQUNULHNCQUFzQjtZQUN0QiwwQkFBMEI7WUFDMUIsZUFBZTtZQUNmLG1CQUFtQjtTQUNwQixDQUFDLENBQUM7UUFDSCxJQUFJLENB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