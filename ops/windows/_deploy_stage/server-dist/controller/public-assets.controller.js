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
exports.PublicAssetsController = void 0;
const core_1 = require("@midwayjs/core");
const fs_1 = require("fs");
const path_1 = require("path");
const MIME = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
};
function candidateRoots() {
    const cwd = process.cwd();
    const fromEnv = (process.env.WEB_ASSETS_ROOT || '').trim();
    const list = [
        fromEnv,
        'D:/aibo/web/assets',
        (0, path_1.join)(cwd, '../web/assets'),
        (0, path_1.join)(cwd, 'web/assets'),
        (0, path_1.join)(__dirname, '../../../apps/web/public/assets'),
        (0, path_1.join)(__dirname, '../../../../apps/web/public/assets'),
        (0, path_1.join)(cwd, '../apps/web/public/assets'),
    ];
    return [...new Set(list.filter(Boolean).map((p) => (0, path_1.resolve)(p)))];
}
function isInsideRoot(root, file) {
    const rel = (0, path_1.relative)(root, file);
    return !!rel && !rel.startsWith('..') && !(0, path_1.isAbsolute)(rel);
}
/**
 * 把官网 assets 挂到 API，供小程序加载 Banner/封面
 * 访问：GET /assets/mock/xxx.jpg
 * 生产请设 WEB_ASSETS_ROOT=D:/aibo/web/assets
 */
let PublicAssetsController = class PublicAssetsController {
    ctx;
    async assets() {
        const raw = String(this.ctx.path || '').replace(/^\/assets\/?/, '');
        const safe = (0, path_1.normalize)(raw).replace(/^(\.\.(\/|\\|$))+/, '');
        if (!safe || safe.includes('..')) {
            this.ctx.status = 400;
            return;
        }
        let file = null;
        for (const root of candidateRoots()) {
            if (!(0, fs_1.existsSync)(root))
                continue;
            const candidate = (0, path_1.resolve)(root, safe);
            if (!isInsideRoot(root, candidate))
                continue;
            if ((0, fs_1.existsSync)(candidate) && (0, fs_1.statSync)(candidate).isFile()) {
                file = candidate;
                break;
            }
        }
        if (!file) {
            this.ctx.status = 404;
            return;
        }
        const ext = (0, path_1.extname)(file).toLowerCase();
        this.ctx.type = MIME[ext] || 'application/octet-stream';
        this.ctx.set('Cache-Control', 'public, max-age=3600');
        this.ctx.body = (0, fs_1.createReadStream)(file);
    }
};
exports.PublicAssetsController = PublicAssetsController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], PublicAssetsController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Get)('/assets/*'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PublicAssetsController.prototype, "assets", null);
exports.PublicAssetsController = PublicAssetsController = __decorate([
    (0, core_1.Controller)('/')
], PublicAssetsController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHVibGljLWFzc2V0cy5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvcHVibGljLWFzc2V0cy5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUF5RDtBQUV6RCwyQkFBNEQ7QUFDNUQsK0JBQStFO0FBRS9FLE1BQU0sSUFBSSxHQUEyQjtJQUNuQyxNQUFNLEVBQUUsV0FBVztJQUNuQixNQUFNLEVBQUUsWUFBWTtJQUNwQixPQUFPLEVBQUUsWUFBWTtJQUNyQixNQUFNLEVBQUUsV0FBVztJQUNuQixPQUFPLEVBQUUsWUFBWTtJQUNyQixNQUFNLEVBQUUsZUFBZTtJQUN2QixNQUFNLEVBQUUseUJBQXlCO0lBQ2pDLEtBQUssRUFBRSx1Q0FBdUM7Q0FDL0MsQ0FBQztBQUVGLFNBQVMsY0FBYztJQUNyQixNQUFNLEdBQUcsR0FBRyxPQUFPLENBQUMsR0FBRyxFQUFFLENBQUM7SUFDMUIsTUFBTSxPQUFPLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLGVBQWUsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJLEVBQUUsQ0FBQztJQUMzRCxNQUFNLElBQUksR0FBRztRQUNYLE9BQU87UUFDUCxvQkFBb0I7UUFDcEIsSUFBQSxXQUFJLEVBQUMsR0FBRyxFQUFFLGVBQWUsQ0FBQztRQUMxQixJQUFBLFdBQUksRUFBQyxHQUFHLEVBQUUsWUFBWSxDQUFDO1FBQ3ZCLElBQUEsV0FBSSxFQUFDLFNBQVMsRUFBRSxpQ0FBaUMsQ0FBQztRQUNsRCxJQUFBLFdBQUksRUFBQyxTQUFTLEVBQUUsb0NBQW9DLENBQUM7UUFDckQsSUFBQSxXQUFJLEVBQUMsR0FBRyxFQUFFLDJCQUEyQixDQUFDO0tBQ3ZDLENBQUM7SUFDRixPQUFPLENBQUMsR0FBRyxJQUFJLEdBQUcsQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDLE9BQU8sQ0FBQyxDQUFDLEdBQUcsQ0FBQyxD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