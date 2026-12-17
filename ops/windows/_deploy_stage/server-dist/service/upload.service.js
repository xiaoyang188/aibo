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
exports.UploadService = void 0;
const path_1 = require("path");
const promises_1 = require("fs/promises");
const core_1 = require("@midwayjs/core");
const oss_local_adapter_1 = require("../adapter/oss/oss.local.adapter");
const oss_aliyun_adapter_1 = require("../adapter/oss/oss.aliyun.adapter");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const IMAGE_MIME = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
]);
const DOC_MIME = new Set(['application/pdf']);
const VIDEO_MIME = new Set([
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'video/x-m4v',
]);
const VIDEO_EXT = new Set(['mp4', 'webm', 'ogg', 'ogv', 'mov', 'm4v']);
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
function isVideoFile(mime, ext) {
    return VIDEO_MIME.has(mime) || VIDEO_EXT.has(ext);
}
function isAllowedMime(mime, ext) {
    if (IMAGE_MIME.has(mime) || DOC_MIME.has(mime) || VIDEO_MIME.has(mime)) {
        return true;
    }
    // 部分浏览器上传视频时 mime 为空或 octet-stream
    if ((!mime || mime === 'application/octet-stream') &&
        (VIDEO_EXT.has(ext) || IMAGE_EXT.has(ext) || ext === 'pdf')) {
        return true;
    }
    return false;
}
let UploadService = class UploadService {
    ossLocalAdapter;
    ossAliyunAdapter;
    ossConfig;
    adapter;
    async init() {
        const mode = this.ossConfig?.mode || process.env.OSS_MODE || 'test';
        this.adapter = mode === 'prod' ? this.ossAliyunAdapter : this.ossLocalAdapter;
    }
    async uploadFile(input) {
        const mime = (input.mime || 'application/octet-stream').toLowerCase();
        const ext = ((0, path_1.extname)(input.filename || '').replace('.', '') || 'bin').toLowerCase();
        const video = isVideoFile(mime, ext);
        const maxMb = video
            ? Number(process.env.OSS_UPLOAD_VIDEO_MAX_MB || 100)
            : Number(this.ossConfig?.maxMb || process.env.OSS_UPLOAD_MAX_MB || 10);
        const maxBytes = maxMb * 1024 * 1024;
        let size = 0;
        let data;
        if (input.filePath) {
            try {
                size = (await (0, promises_1.stat)(input.filePath)).size;
            }
            catch {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '未选择文件');
            }
            data = input.filePath;
        }
        else if (input.buffer?.length) {
            size = input.buffer.length;
            data = input.buffer;
        }
        else {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '未选择文件');
        }
        if (size > maxBytes) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.FILE_SIZE);
        }
        if (!isAllowedMime(mime, ext)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.FILE_TYPE);
        }
        const category = (input.category || 'upload').replace(/[^a-zA-Z0-9_-]/g, '');
        try {
            return await this.adapter.upload(data, {
                category: category || 'upload',
                mime,
                ext,
            });
        }
        catch (err) {
            if (err instanceof biz_error_1.BizError)
                throw err;
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.OSS_UNAVAILABLE);
        }
    }
    async signUrl(key, expiresSec) {
        return this.adapter.getSignedUrl(key, expiresSec);
    }
    /** 从签名下载 URL 里提取 key（兼容只存了 url、未存 key 的旧数据） */
    extractKeyFromUrl(url) {
        if (!url)
            return null;
        try {
            const u = new URL(url, 'http://127.0.0.1');
            const key = u.searchParams.get('key');
            return key && !key.includes('..') ? key : null;
        }
        catch {
            return null;
        }
    }
    /**
     * 读取展示用 URL：优先用 key 重新签名（避免入库的 15 分钟签名过期）。
     * 默认有效期 7 天。
     */
    async resolveUrl(key, fallbackUrl, expiresSec = 7 * 24 * 3600) {
        const resolvedKey = (key && String(key).trim()) || this.extractKeyFromUrl(fallbackUrl);
        if (resolvedKey) {
            try {
                return await this.signUrl(resolvedKey, expiresSec);
            }
            catch {
                /* keep fallback */
            }
        }
        return fallbackUrl || null;
    }
    async readLocal(key) {
        return this.ossLocalAdapter.readObject(key);
    }
    /** 流式读取本地文件，避免大视频整文件进内存 */
    openLocalStream(key) {
        return this.ossLocalAdapter.openReadStream(key);
    }
    verifyLocalSign(key, exp, sign) {
        this.ossLocalAdapter.verifySign(key, exp, sign);
    }
};
exports.UploadService = UploadService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", oss_local_adapter_1.OssLocalAdapter)
], UploadService.prototype, "ossLocalAdapter", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", oss_aliyun_adapter_1.OssAliyunAdapter)
], UploadService.prototype, "ossAliyunAdapter", void 0);
__decorate([
    (0, core_1.Config)('oss'),
    __metadata("design:type", Object)
], UploadService.prototype, "ossConfig", void 0);
__decorate([
    (0, core_1.Init)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], UploadService.prototype, "init", null);
exports.UploadService = UploadService = __decorate([
    (0, core_1.Provide)()
], UploadService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXBsb2FkLnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS91cGxvYWQuc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSwrQkFBK0I7QUFDL0IsMENBQW1DO0FBQ25DLHlDQUErRDtBQUUvRCx3RUFBbUU7QUFDbkUsMEVBQXFFO0FBQ3JFLG1EQUErQztBQUMvQyx1REFBa0Q7QUFFbEQsTUFBTSxVQUFVLEdBQUcsSUFBSSxHQUFHLENBQUM7SUFDekIsWUFBWTtJQUNaLFdBQVc7SUFDWCxZQUFZO0lBQ1osV0FBVztDQUNaLENBQUMsQ0FBQztBQUVILE1BQU0sUUFBUSxHQUFHLElBQUksR0FBRyxDQUFDLENBQUMsaUJBQWlCLENBQUMsQ0FBQyxDQUFDO0FBRTlDLE1BQU0sVUFBVSxHQUFHLElBQUksR0FBRyxDQUFDO0lBQ3pCLFdBQVc7SUFDWCxZQUFZO0lBQ1osV0FBVztJQUNYLGlCQUFpQjtJQUNqQixhQUFhO0NBQ2QsQ0FBQyxDQUFDO0FBRUgsTUFBTSxTQUFTLEdBQUcsSUFBSSxHQUFHLENBQUMsQ0FBQyxLQUFLLEVBQUUsTUFBTSxFQUFFLEtBQUssRUFBRSxLQUFLLEVBQUUsS0FBSyxFQUFFLEtBQUssQ0FBQyxDQUFDLENBQUM7QUFFdkUsTUFBTSxTQUFTLEdBQUcsSUFBSSxHQUFHLENBQUMsQ0FBQyxLQUFLLEVBQUUsTUFBTSxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsS0FBSyxDQUFDLENBQUMsQ0FBQztBQUVqRSxTQUFTLFdBQVcsQ0FBQyxJQUFZLEVBQUUsR0FBVztJQUM1QyxPQUFPLFVBQVUsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLElBQUksU0FBUyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUNwRCxDQUFDO0FBRUQsU0FBUyxhQUFhLENBQUMsSUFBWSxFQUFFLEdBQVc7SUFDOUMsSUFBSSxVQUFVLENBQUMsR0FBRyxDQUFDLElBQUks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