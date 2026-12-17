"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WechatTestAdapter = void 0;
const crypto_1 = require("crypto");
const core_1 = require("@midwayjs/core");
const crypto_2 = require("../../common/crypto");
const biz_error_1 = require("../../common/biz-error");
const error_codes_1 = require("../../common/error-codes");
/**
 * WECHAT_MODE=test：
 * - code 任意非空 → 稳定 openid
 * - decryptPhone 可用 plain:13800138000 形式，或直接传测试手机号到 bind 接口
 * - getPhoneNumberByCode：phoneCode = plain:手机号
 */
let WechatTestAdapter = class WechatTestAdapter {
    async code2Session(code) {
        if (!code?.trim()) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED);
        }
        const openid = `otest_${(0, crypto_1.createHash)('sha1').update(code.trim()).digest('hex').slice(0, 16)}`;
        const sessionKey = (0, crypto_1.createHash)('sha256').update(`sk:${code}`).digest('base64').slice(0, 24);
        return { openid, sessionKey };
    }
    async decryptPhone(_sessionKey, encryptedData, _iv) {
        if (encryptedData?.startsWith('plain:')) {
            const phone = encryptedData.slice('plain:'.length);
            if (!(0, crypto_2.isMobilePhone)(phone)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '手机号格式错误');
            }
            return { phone };
        }
        throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, 'test 模式请使用 encryptedData=plain:手机号');
    }
    async getPhoneNumberByCode(phoneCode) {
        if (phoneCode?.startsWith('plain:')) {
            const phone = phoneCode.slice('plain:'.length);
            if (!(0, crypto_2.isMobilePhone)(phone)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '手机号格式错误');
            }
            return { phone };
        }
        throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, 'test 模式请使用 phoneCode=plain:手机号，或直接传 phone');
    }
    async checkTextContent(_content, _openid) {
        /* test 模式仅依赖本地词库 */
    }
};
exports.WechatTestAdapter = WechatTestAdapter;
exports.WechatTestAdapter = WechatTestAdapter = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], WechatTestAdapter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2VjaGF0LnRlc3QuYWRhcHRlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NyYy9hZGFwdGVyL3dlY2hhdC93ZWNoYXQudGVzdC5hZGFwdGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7OztBQUFBLG1DQUFvQztBQUNwQyx5Q0FBMkQ7QUFFM0QsZ0RBQW9EO0FBQ3BELHNEQUFrRDtBQUNsRCwwREFBcUQ7QUFFckQ7Ozs7O0dBS0c7QUFHSSxJQUFNLGlCQUFpQixHQUF2QixNQUFNLGlCQUFpQjtJQUM1QixLQUFLLENBQUMsWUFBWSxDQUFDLElBQVk7UUFDN0IsSUFBSSxDQUFDLElBQUksRUFBRSxJQUFJLEVBQUUsRUFBRSxDQUFDO1lBQ2xCLE1BQU0sSUFBSSxvQkFBUSxDQUFDLHVCQUFTLENBQUMsZUFBZSxDQUFDLENBQUM7UUFDaEQsQ0FBQztRQUNELE1BQU0sTUFBTSxHQUFHLFNBQVMsSUFBQSxtQkFBVSxFQUFDLE1BQU0sQ0FBQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQyxNQUFNLENBQUMsS0FBSyxDQUFDLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsRUFBRSxDQUFDO1FBQzVGLE1BQU0sVUFBVSxHQUFHLElBQUEsbUJBQVUsRUFBQyxRQUFRLENBQUMsQ0FBQyxNQUFNLENBQUMsTUFBTSxJQUFJLEVBQUUsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO1FBQzNGLE9BQU8sRUFBRSxNQUFNLEVBQUUsVUFBVSxFQUFFLENBQUM7SUFDaEMsQ0FBQztJQUVELEtBQUssQ0FBQyxZQUFZLENBQ2hCLFdBQW1CLEVBQ25CLGFBQXFCLEVBQ3JCLEdBQVc7UUFFWCxJQUFJLGFBQWEsRUFBRSxVQUFVLENBQUMsUUFBUSxDQUFDLEVBQUUsQ0FBQztZQUN4QyxNQUFNLEtBQUssR0FBRyxhQUFhLENBQUMsS0FBSyxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQztZQUNuRCxJQUFJLENBQUMsSUFBQSxzQkFBYSxFQUFDLEtBQUssQ0FBQyxFQUFFLENBQUM7Z0JBQzFCLE1BQU0sSUFBSSxvQkFBUSxDQUFDLHVCQUFTLENBQUMsVUFBVSxFQUFFLFNBQVMsQ0FBQyxDQUFDO1lBQ3RELENBQUM7WUFDRCxPQUFPLEVBQUUsS0FBSyxFQUFFLENBQUM7UUFDbkIsQ0FBQztRQUNELE1BQU0sSUFBSSxvQkFBUSxDQUNoQix1QkFBUyxDQUFDLFVBQVUsRUFDcEIsb0NBQW9DLENBQ3JDLENBQUM7SUFDSixDQUFDO0lBRUQsS0FBSyxDQUFDLG9CQUFvQixDQUFDLFNBQWlCO1FBQzFDLElBQUksU0FBUyxFQUFFLFVBQVUsQ0FBQyxRQUFRLENBQUMsRUFBRSxDQUFDO1lBQ3BDLE1BQU0sS0FBSyxHQUFHLFNBQVMsQ0FBQyxLQUFLLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1lBQy9DLElBQUksQ0FBQyxJQUFBLHNCQUFhLEVBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQztnQkFDMUIsTUFBTSxJQUFJLG9CQUFRLENBQUMsdUJBQVMsQ0FBQyxVQUFVLEVBQUUsU0FBUyxDQUFDLENBQUM7WUFDdEQsQ0FBQztZQUNELE9BQU8sRUFBRSxLQUFLLEVBQUUsQ0FBQztRQUNuQixDQUFDO1FBQ0QsTUFBTSxJQUFJLG9CQUFRLENBQ2hCLHVCQUFTLENBQUMsVUFBVSxFQUNwQiwyQ0FBMkMsQ0FDNUMsQ0FBQztJQUNKLENBQUM7SUFFRCxLQUFLLENBQUMsZ0JBQWdCLENBQUMsUUFBZ0IsRUFBRSxPQUFlO1FBQ3RELG9CQUFvQjtJQUN0QixDQUFDO0NBQ0YsQ0FBQTtBQTdDWSw4Q0FBaUI7NEJBQWpCLGlCQUFpQjtJQUY3QixJQUFBLGNBQU8sR0FBRTtJQUNULElBQUEsWUFBSyxFQUFDLGdCQUFTLENBQUMsU0FBUyxDQUFDO0dBQ2QsaUJBQWlCLENBNkM3QiJ9