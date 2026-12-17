"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmsTestAdapter = void 0;
const core_1 = require("@midwayjs/core");
/** SMS_MODE=test：不调阿里云，仅打脱敏日志 */
let SmsTestAdapter = class SmsTestAdapter {
    async sendVerificationCode(phone, code, scene) {
        const masked = `${phone.slice(0, 3)}****${phone.slice(-4)}`;
        // 禁止打完整手机号；test 允许在日志看验证码便于联调
        console.info(JSON.stringify({
            level: 'info',
            msg: 'sms test mode (not sent to aliyun)',
            phone: masked,
            scene,
            code,
        }));
    }
};
exports.SmsTestAdapter = SmsTestAdapter;
exports.SmsTestAdapter = SmsTestAdapter = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], SmsTestAdapter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic21zLnRlc3QuYWRhcHRlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9hZGFwdGVyL3Ntcy9zbXMudGVzdC5hZGFwdGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7OztBQUFBLHlDQUEyRDtBQUczRCxpQ0FBaUM7QUFHMUIsSUFBTSxjQUFjLEdBQXBCLE1BQU0sY0FBYztJQUN6QixLQUFLLENBQUMsb0JBQW9CLENBQUMsS0FBYSxFQUFFLElBQVksRUFBRSxLQUFhO1FBQ25FLE1BQU0sTUFBTSxHQUFHLEdBQUcsS0FBSyxDQUFDLEtBQUssQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLE9BQU8sS0FBSyxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUM7UUFDNUQsOEJBQThCO1FBQzlCLE9BQU8sQ0FBQyxJQUFJLENBQ1YsSUFBSSxDQUFDLFNBQVMsQ0FBQztZQUNiLEtBQUssRUFBRSxNQUFNO1lBQ2IsR0FBRyxFQUFFLG9DQUFvQztZQUN6QyxLQUFLLEVBQUUsTUFBTTtZQUNiLEtBQUs7WUFDTCxJQUFJO1NBQ0wsQ0FBQyxDQUNILENBQUM7SUFDSixDQUFDO0NBQ0YsQ0FBQTtBQWRZLHdDQUFjO3lCQUFkLGNBQWM7SUFGMUIsSUFBQSxjQUFPLEdBQUU7SUFDVCxJQUFBLFlBQUssRUFBQyxnQkFBUyxDQUFDLFNBQVMsQ0FBQztHQUNkLGNBQWMsQ0FjMUIifQ==