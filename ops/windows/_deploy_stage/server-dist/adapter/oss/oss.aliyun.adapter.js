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
exports.OssAliyunAdapter = void 0;
const crypto_1 = require("crypto");
const core_1 = require("@midwayjs/core");
const ali_oss_1 = __importDefault(require("ali-oss"));
const biz_error_1 = require("../../common/biz-error");
const error_codes_1 = require("../../common/error-codes");
function requireEnv(keys) {
    const missing = keys.filter((k) => !String(process.env[k] || '').trim());
    if (missing.length) {
        throw new Error(`OSS_MODE=prod 缺少环境变量: ${missing.join(', ')}（见 server/.env.example）`);
    }
}
/** OSS_MODE=prod：阿里云 OSS 私有桶 + 签名 URL */
let OssAliyunAdapter = class OssAliyunAdapter {
    ossConfig;
    client = null;
    async init() {
        if ((process.env.OSS_MODE || 'test') !== 'prod')
            return;
        requireEnv([
            'OSS_REGION',
            'OSS_BUCKET',
            'OSS_ACCESS_KEY_ID',
            'OSS_ACCESS_KEY_SECRET',
        ]);
        const region = process.env.OSS_REGION.trim();
        this.client = new ali_oss_1.default({
            region: region.startsWith('oss-') ? region : `oss-${region}`,
            accessKeyId: process.env.OSS_ACCESS_KEY_ID.trim(),
            accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET.trim(),
            bucket: process.env.OSS_BUCKET.trim(),
            secure: true,
            // 大视频（约 100MB）上传需更长超时
            timeout: 600000,
        });
    }
    buildKey(category, ext) {
        const now = new Date();
        const yyyy = String(now.getFullYear());
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const env = this.ossConfig?.envPrefix || process.env.NODE_ENV || 'prod';
        const safeCat = category.replace(/[^a-zA-Z0-9_-]/g, '') || 'upload';
        const safeExt = ext.replace(/[^a-zA-Z0-9]/g, '') || 'bin';
        return `${env}/${safeCat}/${yyyy}/${mm}/${(0, crypto_1.randomUUID)()}.${safeExt}`;
    }
    assertSafeKey(key) {
        if (!key || key.includes('..') || key.startsWith('/') || key.includes('\\')) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '非法文件路径');
        }
    }
    async upload(data, options) {
        if (!this.client) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.OSS_UNAVAILABLE, '阿里云 OSS 未初始化，请检查 OSS_MODE=prod 与密钥配置');
        }
        const key = this.buildKey(options.category, options.ext);
        try {
            await this.client.put(key, data, {
                headers: options.mime
                    ? { 'Content-Type': options.mime }
                    : undefined,
            });
            const url = await this.getSignedUrl(key, 7 * 24 * 3600);
            return { key, url };
        }
        catch (e) {
            if (e instanceof biz_error_1.BizError)
                throw e;
            console.error(JSON.stringify({
                level: 'error',
                msg: 'aliyun oss upload failed',
                error: e instanceof Error ? e.message : String(e),
            }));
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.OSS_UNAVAILABLE);
        }
    }
    async getSignedUrl(key, expiresSec = 900) {
        this.assertSafeKey(key);
        if (!this.client) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.OSS_UNAVAILABLE, '阿里云 OSS 未初始化');
        }
        try {
            const url = this.client.signatureUrl(key, {
                expires: Math.max(60, Number(expiresSec) || 900),
                method: 'GET',
            });
            return url;
        }
        catch (e) {
            console.error(JSON.stringify({
                level: 'error',
                msg: 'aliyun oss sign failed',
                error: e instanceof Error ? e.message : String(e),
            }));
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.OSS_UNAVAILABLE);
        }
    }
};
exports.OssAliyunAdapter = OssAliyunAdapter;
__decorate([
    (0, core_1.Config)('oss'),
    __metadata("design:type", Object)
], OssAliyunAdapter.prototype, "ossConfig", void 0);
__decorate([
    (0, core_1.Init)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], OssAliyunAdapter.prototype, "init", null);
exports.OssAliyunAdapter = OssAliyunAdapter = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], OssAliyunAdapter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoib3NzLmFsaXl1bi5hZGFwdGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vc3JjL2FkYXB0ZXIvb3NzL29zcy5hbGl5dW4uYWRhcHRlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSxtQ0FBb0M7QUFDcEMseUNBQXlFO0FBQ3pFLHNEQUEwQjtBQUUxQixzREFBa0Q7QUFDbEQsMERBQXFEO0FBRXJELFNBQVMsVUFBVSxDQUFDLElBQWM7SUFDaEMsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxNQUFNLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO0lBQ3pFLElBQUksT0FBTyxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQ25CLE1BQU0sSUFBSSxLQUFLLENBQ2IseUJBQXlCLE9BQU8sQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLHlCQUF5QixDQUNyRSxDQUFDO0lBQ0osQ0FBQztBQUNILENBQUM7QUFFRCx5Q0FBeUM7QUFHbEMsSUFBTSxnQkFBZ0IsR0FBdEIsTUFBTSxnQkFBZ0I7SUFFM0IsU0FBUyxDQUVQO0lBRU0sTUFBTSxHQUFlLElBQUksQ0FBQztJQUc1QixBQUFOLEtBQUssQ0FBQyxJQUFJO1FBQ1IsSUFBSSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsUUFBUSxJQUFJLE1BQU0sQ0FBQyxLQUFLLE1BQU07WUFBRSxPQUFPO1FBQ3hELFVBQVUsQ0FBQztZQUNULFlBQVk7WUFDWixZQUFZO1lBQ1osbUJBQW1CO1lBQ25CLHVCQUF1QjtTQUN4QixDQUFDLENBQUM7UUFDSCxNQUFNLE1BQU0sR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLFVBQVcsQ0FBQyxJQUFJLEVBQUUsQ0FBQztRQUM5QyxJQUFJLENBQUMsTUFBTSxHQUFHLElBQUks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