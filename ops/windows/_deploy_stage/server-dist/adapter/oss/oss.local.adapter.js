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
exports.OssLocalAdapter = void 0;
const crypto_1 = require("crypto");
const promises_1 = require("fs/promises");
const fs_1 = require("fs");
const path_1 = require("path");
const core_1 = require("@midwayjs/core");
const biz_error_1 = require("../../common/biz-error");
const error_codes_1 = require("../../common/error-codes");
function signSecret() {
    return process.env.JWT_SECRET || process.env.APP_KEYS || 'aibo-local-oss';
}
function publicBase() {
    const port = process.env.MIDWAY_SERVER_PORT || '7001';
    return process.env.PUBLIC_API_BASE || `http://127.0.0.1:${port}`;
}
let OssLocalAdapter = class OssLocalAdapter {
    ossConfig;
    rootDir() {
        return (0, path_1.resolve)(process.cwd(), this.ossConfig?.localRoot || '.data/oss');
    }
    buildKey(category, ext) {
        const now = new Date();
        const yyyy = String(now.getFullYear());
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const env = this.ossConfig?.envPrefix || process.env.NODE_ENV || 'local';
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
        const key = this.buildKey(options.category, options.ext);
        const full = (0, path_1.join)(this.rootDir(), key);
        await (0, promises_1.mkdir)((0, path_1.dirname)(full), { recursive: true });
        if (typeof data === 'string') {
            await (0, promises_1.copyFile)(data, full);
        }
        else {
            await (0, promises_1.writeFile)(full, data);
        }
        const url = await this.getSignedUrl(key, 7 * 24 * 3600);
        return { key, url };
    }
    async getSignedUrl(key, expiresSec = 900) {
        this.assertSafeKey(key);
        const exp = Math.floor(Date.now() / 1000) + expiresSec;
        const sign = (0, crypto_1.createHmac)('sha256', signSecret())
            .update(`${key}:${exp}`)
            .digest('hex');
        const q = new URLSearchParams({
            key,
            exp: String(exp),
            sign,
        });
        return `${publicBase()}/v1/common/files/download?${q.toString()}`;
    }
    async readObject(key) {
        this.assertSafeKey(key);
        const full = (0, path_1.join)(this.rootDir(), key);
        try {
            await (0, promises_1.access)(full, fs_1.constants.R_OK);
        }
        catch {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '文件不存在');
        }
        return (0, promises_1.readFile)(full);
    }
    async openReadStream(key) {
        this.assertSafeKey(key);
        const full = (0, path_1.join)(this.rootDir(), key);
        try {
            await (0, promises_1.access)(full, fs_1.constants.R_OK);
        }
        catch {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '文件不存在');
        }
        const info = await (0, promises_1.stat)(full);
        return {
            stream: (0, fs_1.createReadStream)(full),
            size: info.size,
        };
    }
    verifySign(key, exp, sign) {
        this.assertSafeKey(key);
        const expNum = Number(exp);
        if (!expNum || expNum * 1000 < Date.now()) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED, '签名已过期');
        }
        const expect = (0, crypto_1.createHmac)('sha256', signSecret())
            .update(`${key}:${expNum}`)
            .digest('hex');
        if (expect !== sign) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.FORBIDDEN, '签名无效');
        }
    }
};
exports.OssLocalAdapter = OssLocalAdapter;
__decorate([
    (0, core_1.Config)('oss'),
    __metadata("design:type", Object)
], OssLocalAdapter.prototype, "ossConfig", void 0);
exports.OssLocalAdapter = OssLocalAdapter = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], OssLocalAdapter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoib3NzLmxvY2FsLmFkYXB0ZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvYWRhcHRlci9vc3Mvb3NzLmxvY2FsLmFkYXB0ZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7O0FBQUEsbUNBQWdEO0FBQ2hELDBDQUFpRjtBQUNqRiwyQkFBZ0U7QUFDaEUsK0JBQThDO0FBQzlDLHlDQUFtRTtBQUVuRSxzREFBa0Q7QUFDbEQsMERBQXFEO0FBRXJELFNBQVMsVUFBVTtJQUNqQixPQUFPLE9BQU8sQ0FBQyxHQUFHLENBQUMsVUFBVSxJQUFJLE9BQU8sQ0FBQyxHQUFHLENBQUMsUUFBUSxJQUFJLGdCQUFnQixDQUFDO0FBQzVFLENBQUM7QUFFRCxTQUFTLFVBQVU7SUFDakIsTUFBTSxJQUFJLEdBQUcsT0FBTyxDQUFDLEdBQUcsQ0FBQyxrQkFBa0IsSUFBSSxNQUFNLENBQUM7SUFDdEQsT0FBTyxPQUFPLENBQUMsR0FBRyxDQUFDLGVBQWUsSUFBSSxvQkFBb0IsSUFBSSxFQUFFLENBQUM7QUFDbkUsQ0FBQztBQUlNLElBQU0sZUFBZSxHQUFyQixNQUFNLGVBQWU7SUFFMUIsU0FBUyxDQUdQO0lBRU0sT0FBTztRQUNiLE9BQU8sSUFBQSxjQUFPLEVBQUMsT0FBTyxDQUFDLEdBQUcsRUFBRSxFQUFFLElBQUksQ0FBQyxTQUFTLEVBQUUsU0FBUyxJQUFJLFdBQVcsQ0FBQyxDQUFDO0lBQzFFLENBQUM7SUFFTyxRQUFRLENBQUMsUUFBZ0IsRUFBRSxHQUFXO1FBQzVDLE1BQU0sR0FBRyxHQUFHLElBQUksSUFBSSxFQUFFLENBQUM7UUFDdkIsTUFBTSxJQUFJLEdBQUcsTUFBTSxDQUFDLEdBQUcsQ0FBQyxXQUFXLEVBQUUsQ0FBQyxDQUFDO1FBQ3ZDLE1BQU0sRUFBRSxHQUFHLE1BQU0sQ0FBQyxHQUFHLENBQUMsUUFBUSxFQUFFLEdBQUcsQ0FBQyxDQUFDLENBQUMsUUFBUSxDQUFDLENBQUMsRUFBRSxHQUFHLENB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