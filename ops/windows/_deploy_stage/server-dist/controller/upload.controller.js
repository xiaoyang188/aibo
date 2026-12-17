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
exports.UploadController = void 0;
const core_1 = require("@midwayjs/core");
const api_response_1 = require("../common/api-response");
const upload_service_1 = require("../service/upload.service");
const login_required_middleware_1 = require("../middleware/login-required.middleware");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
class SignDTO {
    key;
}
let UploadController = class UploadController {
    ctx;
    uploadService;
    /** UploadMiddleware 由 @midwayjs/upload 全局注册，勿再挂路由以免重复读流 */
    async upload(files, fields) {
        const file = files?.[0];
        if (!file) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '未选择文件');
        }
        // mode=file 时 file.data 为临时路径，直接落盘/上传，避免 85MB+ 视频再读进内存
        const result = await this.uploadService.uploadFile({
            filePath: typeof file.data === 'string' ? file.data : undefined,
            buffer: Buffer.isBuffer(file.data) ? file.data : undefined,
            filename: file.filename,
            mime: file.mimeType,
            category: fields?.category,
        });
        return (0, api_response_1.ok)(result, this.ctx.requestId);
    }
    /** 本地签名下载（OSS_MODE=test）；prod 应走 OSS 直链，勿经此接口拉大视频 */
    async download(key, exp, sign) {
        if (!key || !exp || !sign) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '缺少签名参数');
        }
        this.uploadService.verifyLocalSign(key, exp, sign);
        const { stream, size } = await this.uploadService.openLocalStream(key);
        const name = key.split('/').pop() || 'file';
        const ext = (name.split('.').pop() || '').toLowerCase();
        const mimeMap = {
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            png: 'image/png',
            webp: 'image/webp',
            gif: 'image/gif',
            pdf: 'application/pdf',
            mp4: 'video/mp4',
            webm: 'video/webm',
            ogg: 'video/ogg',
            ogv: 'video/ogg',
            mov: 'video/quicktime',
            m4v: 'video/x-m4v',
        };
        const mime = mimeMap[ext] || 'application/octet-stream';
        const inline = mime.startsWith('image/') ||
            mime.startsWith('video/') ||
            mime === 'application/pdf';
        this.ctx.set('Content-Type', mime);
        this.ctx.set('Content-Length', String(size));
        this.ctx.set('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(name)}"`);
        this.ctx.set('Cache-Control', 'private, max-age=3600');
        this.ctx.body = stream;
    }
    async resign(body) {
        if (!body?.key) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '缺少 key');
        }
        const url = await this.uploadService.signUrl(body.key, 15 * 60);
        return (0, api_response_1.ok)({ key: body.key, url }, this.ctx.requestId);
    }
};
exports.UploadController = UploadController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], UploadController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", upload_service_1.UploadService)
], UploadController.prototype, "uploadService", void 0);
__decorate([
    (0, core_1.Post)('/upload', {
        middleware: [login_required_middleware_1.LoginRequiredMiddleware],
    }),
    __param(0, (0, core_1.Files)()),
    __param(1, (0, core_1.Fields)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array, Object]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "upload", null);
__decorate([
    (0, core_1.Get)('/files/download'),
    __param(0, (0, core_1.Query)('key')),
    __param(1, (0, core_1.Query)('exp')),
    __param(2, (0, core_1.Query)('sign')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "download", null);
__decorate([
    (0, core_1.Post)('/files/sign', { middleware: [login_required_middleware_1.LoginRequiredMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SignDTO]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "resign", null);
exports.UploadController = UploadController = __decorate([
    (0, core_1.Controller)('/v1/common')
], UploadController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXBsb2FkLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci91cGxvYWQuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBMkY7QUFHM0YseURBQTRDO0FBQzVDLDhEQUEwRDtBQUMxRCx1RkFBa0Y7QUFDbEYsbURBQStDO0FBQy9DLHVEQUFrRDtBQUVsRCxNQUFNLE9BQU87SUFDWCxHQUFHLENBQVM7Q0FDYjtBQUdNLElBQU0sZ0JBQWdCLEdBQXRCLE1BQU0sZ0JBQWdCO0lBRTNCLEdBQUcsQ0FBVTtJQUdiLGFBQWEsQ0FBZ0I7SUFFN0IsMkRBQTJEO0lBSXJELEFBQU4sS0FBSyxDQUFDLE1BQU0sQ0FDRCxLQUFvQyxFQUNuQyxNQUE2QjtRQUV2QyxNQUFNLElBQUksR0FBRyxLQUFLLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQztRQUN4QixJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDVixNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLFVBQVUsRUFBRSxPQUFPLENBQUMsQ0FBQztRQUNwRCxDQUFDO1FBQ0QsdURBQXVEO1FBQ3ZELE1BQU0sTUFBTSxHQUFHLE1BQU0sSUFBSSxDQUFDLGFBQWEsQ0FBQyxVQUFVLENBQUM7WUFDakQsUUFBUSxFQUFFLE9BQU8sSUFBSSxDQUFDLElBQUksS0FBSyxRQUFRLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLFNBQVM7WUFDL0QsTUFBTSxFQUFFLE1BQU0sQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxTQUFTO1lBQzFELFFBQVEsRUFBRSxJQUFJLENBQUMsUUFBUTtZQUN2QixJQUFJLEVBQUUsSUFBSSxDQUFDLFFBQVE7WUFDbkIsUUFBUSxFQUFFLE1BQU0sRUFBRSxRQUFRO1NBQzNCLENBQUMsQ0FBQztRQUNILE9BQU8sSUFBQSxpQkFBRSxFQUFDLE1BQU0sRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQ3hDLENBQUM7SUFFRCxxREFBcUQ7SUFFL0MsQUFBTixLQUFLLENBQUMsUUFBUSxDQUNFLEdBQVcsRUFDWCxHQUFXLEVBQ1YsSUFBWTtRQUUzQixJQUFJLENBQUMsR0FBRyxJQUFJLENBQUMsR0FBRyxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDMUIsTUFBTSxJQUFJLG9CQUFRLENBQUMsdUJBQVMsQ0FBQyxVQUFVLEVBQUUsUUFBUSxDQUFDLENBQUM7UUFDckQsQ0FBQztRQUNELElBQUksQ0FBQyxhQUFhLENBQUMsZUFBZSxDQUFDLEdBQUcsRUFBRSxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDbkQsTUFBTSxFQUFFLE1BQU0sRUFBRSxJQUFJLEVBQUUsR0FBRyxNQUFNLElBQUksQ0FBQyxhQUFhLENBQUMsZUFBZSxDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBQ3ZFLE1BQU0sSUFBSSxHQUFHLEdBQUcsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUMsR0FBRyxFQUFFLElBQUksTUFBTSxDQUFDO1FBQzVDLE1BQU0sR0FBRyxHQUFHLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLEVBQUUsSUFBSSxFQUFFLENBQUMsQ0FBQyxXQUFXLEVBQUUsQ0FBQztRQUN4RCxNQUFNLE9BQU8sR0FBMkI7WUFDdEMsR0FBRyxFQUFFLFlBQVk7WUFDakIsSUFBSSxFQUFFLFlBQVk7WUFDbEIsR0FBRyxFQUFFLFdBQVc7WUFDaEIsSUFBSSxFQUFFLFlBQVk7WUFDbEIsR0FBRyxFQUFFLFdBQVc7WUFDaEIsR0FBRyxFQUFFLGlCQUFpQjtZQUN0QixHQUFHLEVBQUUsV0FBVztZQUNoQixJQUFJLEVBQUUsWUFBWTtZQUNsQixHQUFHLEVBQUUsV0FBVztZQUNoQixHQUFHLEVBQUUsV0FBVztZQUNoQixHQUFHLEVBQUUsaUJBQWlCO1lBQ3RCLEdBQUcsRUFBRSxhQUFhO1NBQ25CLENBQUM7UUFDRixNQUFNLElBQUksR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLElBQUksMEJBQTBCLENBQUM7UUFDeEQsTUFBTSxNQUFNLEdBQ1YsSUFBSSxDQUFDLFVBQVUsQ0FBQyxRQUFRLENBQUM7WUFDekIsSUFBSSxDQUFDLFVBQVUsQ0FBQyxRQUFRLENBQUM7WUFDekIsSUFBSSxLQUFLLGlCQUFpQixDQUFDO1FBQzdCLElBQUksQ0FBQyxHQUFHLENBQUMsR0FBRyxDQUFDLGNBQWMsRUFBRSxJQUFJLENBQUMsQ0FBQztRQUNuQyxJQUFJLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FBQyxnQkFBZ0IsRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQztRQUM3QyxJQUFJLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FDVixxQkFBcUIsRUFDckIsR0FBRyxNQUFNLENBQUMsQ0FBQyxDQUFDLFFBQVEsQ0FBQyxDQUFDLENBQUMsWUFBWSxlQUFlLGtCQUFrQixDQUFDLElBQUksQ0FBQyxHQUFHLENBQzlFLENBQUM7UUFDRixJQUFJLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FBQyxlQUFlLEVBQUUsdUJBQXVCLENBQUMsQ0FBQztRQUN2RCxJQUFJLENBQUMsR0FBRyxDQUFDLElBQUksR0FBRyxNQUFNLENBQUM7SUFDekIsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLE1BQU0sQ0FBUyxJQUFhO1FBQ2hDLElBQUksQ0FBQyxJQUFJLEVBQUUsR0FBRyxFQUFFLENBQUM7WUFDZixNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLFVBQVUsRUFBRSxRQUFRLENBQUMsQ0FBQztRQUNyRCxDQUFDO1FBQ0QsTUFBTSxHQUFHLEdBQUcsTUFBTSxJQUFJLENBQUMsYUFBYSxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsR0FBRyxFQUFFLEVBQUUsR0FBRyxFQUFFLENBQUMsQ0FBQztRQUNoRSxPQUFPLElBQUEsaUJBQUUsRUFBQyxFQUFFLEdBQUcsRUFBRSxJQUFJLENBQUMsR0FBRyxFQUFFLEdBQUcsRUFBRSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDeEQsQ0FBQztDQUNGLENBQUE7QUFqRlksNENBQWdCO0FBRTNCO0lBREMsSUFBQSxhQUFNLEdBQUU7OzZDQUNJO0FBR2I7SUFEQyxJQUFBLGFBQU0sR0FBRTs4QkFDTSw4QkFBYTt1REFBQztBQU12QjtJQUhMLElBQUEsV0FBSSxFQUFDLFNBQVMsRUFBRTtRQUNmLFVBQVUsRUFBRSxDQUFDLG1EQUF1QixDQUFDO0tBQ3RDLENBQUM7SUFFQyxXQUFBLElBQUEsWUFBSyxHQUFFLENBQUE7SUFDUCxXQUFBLElBQUEsYUFBTSxHQUFFLENBQUE7O3FDQURPLEtBQUs7OzhDQWdCdEI7QUFJSztJQURMLElBQUEsVUFBRyxFQUFDLGlCQUFpQixDQUFDO0lBRXBCLFdBQUEsSUFBQSxZQUFLLEVBQUMsS0FBSyxDQUFDLENBQUE7SUFDWixXQUFBLElBQUEsWUFBSyxFQUFDLEtBQUssQ0FBQyxDQUFBO0lBQ1osV0FBQSxJQUFBLFlBQUssRUFBQyxNQUFNLENBQUMsQ0FBQTs7OztnREFvQ2Y7QUFHSztJQURMLElBQUEsV0FBSSxFQUFDLGFBQWEsRUFBRSxFQUFFLFVBQVUsRUFBRSxDQUFDLG1EQUF1QixDQUFDLEVBQUUsQ0FBQztJQUNqRCxXQUFBLElBQUEsV0FBSSxHQUFFLENBQUE7O3FDQUFPLE9BQU87OzhDQU1qQzsyQkFoRlUsZ0JBQWdCO0lBRDVCLElBQUEsaUJBQVUsRUFBQyxZQUFZLENBQUM7R0FDWixnQkFBZ0IsQ0FpRjVCIn0=