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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NicknameModerationService = void 0;
const core_1 = require("@midwayjs/core");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const wechat_test_adapter_1 = require("../adapter/wechat/wechat.test.adapter");
const wechat_official_adapter_1 = require("../adapter/wechat/wechat.official.adapter");
const nickname_blocklist_json_1 = __importDefault(require("../data/nickname-blocklist.json"));
/** 昵称合规：本地词库 + 微信内容安全（prod） */
let NicknameModerationService = class NicknameModerationService {
    wechatTestAdapter;
    wechatOfficialAdapter;
    contains = [];
    wechat;
    init() {
        const mode = process.env.WECHAT_MODE || 'test';
        this.wechat = mode === 'prod' ? this.wechatOfficialAdapter : this.wechatTestAdapter;
        const data = nickname_blocklist_json_1.default;
        this.contains = (data.contains || [])
            .map((x) => String(x).trim().toLowerCase())
            .filter(Boolean);
    }
    /** 去掉空格、符号、零宽字符，降低「拆字绕过」概率 */
    normalize(text) {
        return String(text || '')
            .trim()
            .toLowerCase()
            .replace(/[\s\u200b\u00a0._\-·•/\\|@#￥%…&*（）()【】\[\]{}<>~`'"“”‘’+,，。!！?？:：;；]/g, '')
            .replace(/[0-9０-９]/g, '');
    }
    assertLocalSafe(nickname) {
        const raw = String(nickname || '').trim();
        const normalized = this.normalize(raw);
        if (!raw)
            return;
        for (const term of this.contains) {
            if (!term)
                continue;
            if (raw.includes(term) || normalized.includes(term)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '昵称包含不当内容，请修改后重试');
            }
        }
    }
    /** 保存昵称前校验（本地必检，正式环境叠加微信内容安全） */
    async assertNicknameSafe(nickname, openid) {
        const nick = String(nickname || '').trim();
        if (!nick)
            return;
        this.assertLocalSafe(nick);
        const mode = process.env.WECHAT_MODE || 'test';
        if (mode !== 'prod')
            return;
        if (!openid?.trim()) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE, '无法完成昵称安全校验，请稍后重试');
        }
        await this.wechat.checkTextContent(nick, openid.trim());
    }
};
exports.NicknameModerationService = NicknameModerationService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", wechat_test_adapter_1.WechatTestAdapter)
], NicknameModerationService.prototype, "wechatTestAdapter", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", wechat_official_adapter_1.WechatOfficialAdapter)
], NicknameModerationService.prototype, "wechatOfficialAdapter", void 0);
__decorate([
    (0, core_1.Init)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], NicknameModerationService.prototype, "init", null);
exports.NicknameModerationService = NicknameModerationService = __decorate([
    (0, core_1.Provide)()
], NicknameModerationService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibmlja25hbWUtbW9kZXJhdGlvbi5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2Uvbmlja25hbWUtbW9kZXJhdGlvbi5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUF1RDtBQUN2RCxtREFBK0M7QUFDL0MsdURBQWtEO0FBRWxELCtFQUEwRTtBQUMxRSx1RkFBa0Y7QUFDbEYsOEZBQTREO0FBTTVELCtCQUErQjtBQUV4QixJQUFNLHlCQUF5QixHQUEvQixNQUFNLHlCQUF5QjtJQUVwQyxpQkFBaUIsQ0FBb0I7SUFHckMscUJBQXFCLENBQXdCO0lBRXJDLFFBQVEsR0FBYSxFQUFFLENBQUM7SUFDeEIsTUFBTSxDQUFpQjtJQUcvQixJQUFJO1FBQ0YsTUFBTSxJQUFJLEdBQUcsT0FBTyxDQUFDLEdBQUcsQ0FBQyxXQUFXLElBQUksTUFBTSxDQUFDO1FBQy9DLElBQUksQ0FBQyxNQUFNLEdBQUcsSUFBSSxLQUFLLE1BQU0sQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLHFCQUFxQixDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsaUJBQWlCLENBQUM7UUFDcEYsTUFBTSxJQUFJLEdBQUcsaUNBQThCLENBQUM7UUFDNUMsSUFBSSxDQUFDLFFBQVEsR0FBRyxDQUFDLElBQUksQ0FBQyxRQUFRLElBQUksRUFBRSxDQUFDO2FBQ2xDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDLFdBQVcsRUFBRSxDQUFDO2FBQzFDLE1BQU0sQ0FBQyxPQUFPLENBQUMsQ0FBQztJQUNyQixDQUFDO0lBRUQsOEJBQThCO0lBQzlCLFNBQVMsQ0FBQyxJQUFZO1FBQ3BCLE9BQU8sTUFBTSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7YUFDdEIsSUFBSSxFQUFFO2FBQ04sV0FBVyxFQUFFO2FBQ2IsT0FBTyxDQUFDLHNFQUFzRSxFQUFFLEVBQUUsQ0FBQzthQUNuRixPQUFPLENBQUMsV0FBVyxFQUFFLEVBQUUsQ0FBQyxDQUFDO0lBQzlCLENBQUM7SUFFRCxlQUFlLENBQUMsUUFBZ0I7UUFDOUIsTUFBTSxHQUFHLEdBQUcsTUFBTSxDQUFDLFFBQVEsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUMxQyxNQUFNLFVBQVUsR0FBRyxJQUFJLENBQUMsU0FBUyxDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBQ3ZDLElBQUksQ0FBQyxHQUFHO1lBQUUsT0FBTztRQUVqQixLQUFLLE1BQU0sSUFBSSxJQUFJLElBQUksQ0FBQyxRQUFRLEVBQUUsQ0FBQztZQUNqQyxJQUFJLENBQUMsSUFBSTtnQkFBRSxTQUFTO1lBQ3BCLElBQUksR0FBRyxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUM7Z0JBQ3BELE1BQU0sSUFBSSxvQkFBUSxDQUFDLHVCQUFTLENBQUMsVUFBVSxFQUFFLGlCQUFpQixDQUFDLENBQUM7WUFDOUQsQ0FBQztRQUNILENBQUM7SUFDSCxDQUFDO0lBRUQsaUNBQWlDO0lBQ2pDLEtBQUssQ0FBQyxrQkFBa0IsQ0FBQyxRQUFnQixFQUFFLE1BQXNCO1FBQy9ELE1BQU0sSUFBSSxHQUFHLE1BQU0sQ0FBQyxRQUFRLElBQUksRUFBRSxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDM0MsSUFBSSxDQUFDLElBQUk7WUFBRSxPQUFPO1FBRWxCLElBQUksQ0FBQyxlQUFlLENBQUMsSUFBSSxDQUFDLENBQUM7UUFFM0IsTUFBTSxJQUFJLEdBQUcsT0FBTyxDQUFDLEdBQUcsQ0FBQyxXQUFXLElBQUksTUFBTSxDQUFDO1FBQy9DLElBQUksSUFBSSxLQUFLLE1BQU07WUFBRSxPQUFPO1FBRTVCLElBQUksQ0FBQyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUUsQ0FBQztZQUNwQixNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLGNBQWMsRUFBRSxrQkFBa0IsQ0FBQyxDQUFDO1FBQ25FLENBQUM7UUFFRCxNQUFNLElBQUksQ0FBQyxNQUFNLENBQUMsZ0JBQWdCLENBQUMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO0lBQzFELENBQUM7Q0FDRixDQUFBO0FBMURZLDhEQUF5QjtBQUVwQztJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNVLHVDQUFpQjtvRUFBQztBQUdyQztJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNjLCtDQUFxQjt3RUFBQztBQU03QztJQURDLElBQUEsV0FBSSxHQUFFOzs7O3FEQVFOO29DQWxCVSx5QkFBeUI7SUFEckMsSUFBQSxjQUFPLEdBQUU7R0FDRyx5QkFBeUIsQ0EwRHJDIn0=