"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MpAuthService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const jwt_service_1 = require("./jwt.service");
const redis_service_1 = require("./redis.service");
const wechat_test_adapter_1 = require("../adapter/wechat/wechat.test.adapter");
const wechat_official_adapter_1 = require("../adapter/wechat/wechat.official.adapter");
const redis_keys_1 = require("../common/redis-keys");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const upload_service_1 = require("./upload.service");
const nickname_moderation_service_1 = require("./nickname-moderation.service");
const crypto_2 = require("crypto");
const GENDER_LABEL = {
    0: '保密',
    1: '男',
    2: '女',
};
function defaultMpNickname(phone) {
    const digits = phone.replace(/\D/g, '');
    const suffix = (digits.slice(-4) || '0000').padStart(4, '0');
    return `矮萝卜${suffix}`;
}
function needsDefaultNickname(nickname) {
    const nick = (nickname || '').trim();
    return !nick || nick === '微信用户';
}
let MpAuthService = class MpAuthService {
    mysqlService;
    jwtService;
    redisService;
    wechatTestAdapter;
    wechatOfficialAdapter;
    uploadService;
    nicknameModerationService;
    wechat;
    async init() {
        const mode = process.env.WECHAT_MODE || 'test';
        this.wechat = mode === 'prod' ? this.wechatOfficialAdapter : this.wechatTestAdapter;
    }
    /** step1：code → 若已绑手机直接发 token；否则返回 needPhone + wxSessionId */
    async wxLogin(code) {
        let openid;
        let sessionKey;
        try {
            const session = await this.wechat.code2Session(code);
            openid = session.openid;
            sessionKey = session.sessionKey;
        }
        catch (err) {
            if (err instanceof biz_error_1.BizError)
                throw err;
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE);
        }
        const rows = await this.mysqlService.query(`SELECT id, openid, phone_cipher, nickname, avatar_url, gender, birthday, status
       FROM mp_user WHERE openid = ? LIMIT 1`, [openid]);
        if (rows.length && rows[0].phone_cipher && rows[0].status === 1) {
            const tokens = await this.jwtService.issueTokenPair({
                userId: rows[0].id,
                type: 'mp',
                role: 'user',
            });
            let phoneMask = '***';
            let phone = '';
            try {
                const { decryptPhone } = await Promise.resolve().then(() => __importStar(require('../common/crypto')));
                phone = decryptPhone(rows[0].phone_cipher);
                phoneMask = (0, crypto_1.maskPhone)(phone);
            }
            catch {
                /* ignore */
            }
            const profile = await this.buildProfile(rows[0], phoneMask, phone);
            return {
                needPhone: false,
                tokens,
                user: profile,
            };
        }
        const wxSessionId = (0, crypto_2.randomBytes)(16).toString('hex');
        await this.redisService.setex(redis_keys_1.RedisKey.wxSession(wxSessionId), 600, JSON.stringify({ openid, sessionKey, userId: rows[0]?.id || null }));
        return { needPhone: true, wxSessionId };
    }
    /** step2：绑定手机号后签发完整 token */
    async bindPhone(input) {
        const raw = await this.redisService.get(redis_keys_1.RedisKey.wxSession(input.wxSessionId));
        if (!raw) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED, '微信会话已过期，请重新登录');
        }
        const session = JSON.parse(raw);
        const isProd = (process.env.WECHAT_MODE || 'test') === 'prod';
        let phone = '';
        if (input.phoneCode?.trim()) {
            const decrypted = await this.wechat.getPhoneNumberByCode(input.phoneCode.trim());
            phone = decrypted.phone;
        }
        else if (input.encryptedData && input.iv) {
            const decrypted = await this.wechat.decryptPhone(session.sessionKey, input.encryptedData, input.iv);
            phone = decrypted.phone;
        }
        else if (input.phone?.trim()) {
            if (isProd) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请使用微信授权获取手机号');
            }
            phone = input.phone.trim();
        }
        else {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '缺少手机号授权信息');
        }
        if (!(0, crypto_1.isMobilePhone)(phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '手机号格式错误');
        }
        const phoneHash = (0, crypto_1.hashPhone)(phone);
        const phoneCipher = (0, crypto_1.encryptPhone)(phone);
        const defaultNick = defaultMpNickname(phone);
        let userId = session.userId;
        if (userId) {
            await this.mysqlService.execute(`UPDATE mp_user SET phone_cipher = ?, phone_hash = ?,
         nickname = CASE
           WHEN nickname IS NULL OR nickname = '' OR nickname = '微信用户' THEN ?
           ELSE nickname
         END,
         updated_at = NOW()
         WHERE id = ?`, [phoneCipher, phoneHash, defaultNick, userId]);
        }
        else {
            const exist = await this.mysqlService.query('SELECT id, nickname FROM mp_user WHERE openid = ? LIMIT 1', [session.openid]);
            if (exist.length) {
                userId = exist[0].id;
                const nick = needsDefaultNickname(exist[0].nickname) ? defaultNick : exist[0].nickname;
                await this.mysqlService.execute(`UPDATE mp_user SET phone_cipher = ?, phone_hash = ?, nickname = ?, updated_at = NOW()
           WHERE id = ?`, [phoneCipher, phoneHash, nick, userId]);
            }
            else {
                userId = (0, crypto_1.newId)('mp');
                await this.mysqlService.execute(`INSERT INTO mp_user (id, openid, phone_cipher, phone_hash, nickname, status)
           VALUES (?, ?, ?, ?, ?, 1)`, [userId, session.openid, phoneCipher, phoneHash, defaultNick]);
            }
        }
        await this.redisService.del(redis_keys_1.RedisKey.wxSession(input.wxSessionId));
        const tokens = await this.jwtService.issueTokenPair({
            userId: userId,
            type: 'mp',
            role: 'user',
        });
        const profileRows = await this.mysqlService.query(`SELECT id, phone_cipher, nickname, avatar_url, gender, birthday, status
       FROM mp_user WHERE id = ? LIMIT 1`, [userId]);
        return {
            tokens,
            user: await this.buildProfile(profileRows[0], (0, crypto_1.maskPhone)(phone)),
        };
    }
    async buildProfile(row, phoneMask, phone) {
        const avatarUrl = row.avatar_url
            ? await this.uploadService.resolveUrl(row.avatar_url, row.avatar_url)
            : null;
        const birthday = row.birthday ? String(row.birthday).slice(0, 10) : '';
        let nickname = (row.nickname || '').trim();
        if (!nickname || nickname === '微信用户') {
            nickname = phone ? defaultMpNickname(phone) : '矮萝卜用户';
        }
        return {
            userId: row.id,
            nickname,
            avatarUrl,
            avatarKey: row.avatar_url || '',
            gender: row.gender ?? 0,
            genderLabel: GENDER_LABEL[row.gender ?? 0] || GENDER_LABEL[0],
            birthday,
            phoneMask,
        };
    }
    async profile(userId) {
        const rows = await this.mysqlService.query(`SELECT id, phone_cipher, nickname, avatar_url, gender, birthday, status
       FROM mp_user WHERE id = ? LIMIT 1`, [userId]);
        if (!rows.length || rows[0].status !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        }
        if (!rows[0].phone_cipher) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.FORBIDDEN, '请先绑定手机号');
        }
        let phoneMask = '***';
        let phone = '';
        try {
            const { decryptPhone } = await Promise.resolve().then(() => __importStar(require('../common/crypto')));
            phone = decryptPhone(rows[0].phone_cipher);
            phoneMask = (0, crypto_1.maskPhone)(phone);
        }
        catch {
            /* ignore */
        }
        return this.buildProfile(rows[0], phoneMask, phone);
    }
    async updateProfile(userId, input) {
        const rows = await this.mysqlService.query('SELECT id, openid, status FROM mp_user WHERE id = ? LIMIT 1', [userId]);
        if (!rows.length || rows[0].status !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        }
        const fields = [];
        const params = [];
        if (input.nickname !== undefined) {
            const nick = String(input.nickname || '').trim();
            if (!nick) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '昵称不能为空');
            }
            if (nick.length > 32) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '昵称最多 32 个字符');
            }
            await this.nicknameModerationService.assertNicknameSafe(nick, rows[0].openid);
            fields.push('nickname = ?');
            params.push(nick);
        }
        if (input.avatarKey !== undefined) {
            const key = String(input.avatarKey || '').trim();
            if (key) {
                if (key.includes('..') || key.length > 512) {
                    throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '头像地址无效');
                }
                fields.push('avatar_url = ?');
                params.push(key);
            }
            else {
                fields.push('avatar_url = NULL');
            }
        }
        if (input.gender !== undefined) {
            const gender = Number(input.gender);
            if (![0, 1, 2].includes(gender)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '性别选项无效');
            }
            fields.push('gender = ?');
            params.push(gender);
        }
        if (input.birthday !== undefined) {
            const raw = input.birthday ? String(input.birthday).trim() : '';
            if (!raw) {
                fields.push('birthday = NULL');
            }
            else if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '生日格式应为 YYYY-MM-DD');
            }
            else {
                const date = new Date(`${raw}T00:00:00`);
                if (Number.isNaN(date.getTime()) || date > new Date()) {
                    throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '生日日期无效');
                }
                fields.push('birthday = ?');
                params.push(raw);
            }
        }
        if (!fields.length) {
            return this.profile(userId);
        }
        fields.push('updated_at = NOW()');
        params.push(userId);
        await this.mysqlService.execute(`UPDATE mp_user SET ${fields.join(', ')} WHERE id = ?`, params);
        return this.profile(userId);
    }
    /** 解密绑定手机号（供本人资源查询） */
    async getBoundPhone(userId) {
        const rows = await this.mysqlService.query('SELECT phone_cipher, status FROM mp_user WHERE id = ? LIMIT 1', [userId]);
        if (!rows.length || rows[0].status !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        }
        if (!rows[0].phone_cipher) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请先绑定手机号');
        }
        const { decryptPhone } = await Promise.resolve().then(() => __importStar(require('../common/crypto')));
        try {
            const phone = decryptPhone(rows[0].phone_cipher);
            if (!(0, crypto_1.isMobilePhone)(phone)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请先绑定手机号');
            }
            return phone;
        }
        catch (e) {
            if (e instanceof biz_error_1.BizError)
                throw e;
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请先绑定手机号');
        }
    }
};
exports.MpAuthService = MpAuthService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], MpAuthService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], MpAuthService.prototype, "jwtService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], MpAuthService.prototype, "redisService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", wechat_test_adapter_1.WechatTestAdapter)
], MpAuthService.prototype, "wechatTestAdapter", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", wechat_official_adapter_1.WechatOfficialAdapter)
], MpAuthService.prototype, "wechatOfficialAdapter", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", upload_service_1.UploadService)
], MpAuthService.prototype, "uploadService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", nickname_moderation_service_1.NicknameModerationService)
], MpAuthService.prototype, "nicknameModerationService", void 0);
__decorate([
    (0, core_1.Init)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MpAuthService.prototype, "init", null);
exports.MpAuthService = MpAuthService = __decorate([
    (0, core_1.Provide)()
], MpAuthService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtYXV0aC5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2UvbXAtYXV0aC5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUF1RDtBQUV2RCxtREFBK0M7QUFDL0MsK0NBQXNEO0FBQ3RELG1EQUErQztBQUUvQywrRUFBMEU7QUFDMUUsdUZBQWtGO0FBQ2xGLHFEQUFnRDtBQUNoRCxtREFBK0M7QUFDL0MsdURBQWtEO0FBQ2xELDZDQU0wQjtBQUMxQixxREFBaUQ7QUFDakQsK0VBQTBFO0FBQzFFLG1DQUFxQztBQWFyQyxNQUFNLFlBQVksR0FBMkI7SUFDM0MsQ0FBQyxFQUFFLElBQUk7SUFDUCxDQUFDLEVBQUUsR0FBRztJQUNOLENBQUMsRUFBRSxHQUFHO0NBQ1AsQ0FBQztBQUVGLFNBQVMsaUJBQWlCLENBQUMsS0FBYTtJQUN0QyxNQUFNLE1BQU0sR0FBRyxLQUFLLENBQUMsT0FBTyxDQUFDLEtBQUssRUFBRSxFQUFFLENBQUMsQ0FBQztJQUN4QyxNQUFNLE1BQU0sR0FBRyxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsSUFBSSxNQUFNLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLEdBQUcsQ0FBQyxDQUFDO0lBQzdELE9BQU8sTUFBTSxNQUFNLEVBQUUsQ0FBQztBQUN4QixDQUFDO0FBRUQsU0FBUyxvQkFBb0IsQ0FBQyxRQUFtQztJQUMvRCxNQUFNLElBQUksR0FBRyxDQUFDLFFBQVEsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJLEVBQUUsQ0FBQztJQUNyQyxPQUFPLENBQUMsSUFBSSxJQUFJLElBQUksS0FBSyxNQUFNLENBQUM7QUFDbEMsQ0FBQztBQUdNLElBQU0sYUFBYSxHQUFuQixNQUFNLGFBQWE7SUFFeEIsWUFBWSxDQUFlO0lBRzNCLFVBQVUsQ0FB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