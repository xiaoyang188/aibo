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
exports.MainConfiguration = void 0;
const core_1 = require("@midwayjs/core");
const koa = __importStar(require("@midwayjs/koa"));
const validate = __importStar(require("@midwayjs/validate"));
const info = __importStar(require("@midwayjs/info"));
const upload = __importStar(require("@midwayjs/upload"));
const fs_1 = require("fs");
const path_1 = require("path");
require("./interface");
const default_filter_1 = require("./filter/default.filter");
const notfound_filter_1 = require("./filter/notfound.filter");
const request_id_middleware_1 = require("./middleware/request-id.middleware");
const report_middleware_1 = require("./middleware/report.middleware");
let MainConfiguration = class MainConfiguration {
    app;
    uploadConfig;
    async onReady() {
        // 兜底：系统 TEMP 被清理后，仍保证上传临时目录存在
        const tmpdir = this.uploadConfig?.tmpdir || (0, path_1.join)(__dirname, '../.data/upload-tmp');
        (0, fs_1.mkdirSync)(tmpdir, { recursive: true });
        this.app.useMiddleware([request_id_middleware_1.RequestIdMiddleware, report_middleware_1.ReportMiddleware]);
        this.app.useFilter([notfound_filter_1.NotFoundFilter, default_filter_1.DefaultErrorFilter]);
    }
};
exports.MainConfiguration = MainConfiguration;
__decorate([
    (0, core_1.App)('koa'),
    __metadata("design:type", Object)
], MainConfiguration.prototype, "app", void 0);
__decorate([
    (0, core_1.Config)('upload'),
    __metadata("design:type", Object)
], MainConfiguration.prototype, "uploadConfig", void 0);
exports.MainConfiguration = MainConfiguration = __decorate([
    (0, core_1.Configuration)({
        imports: [
            koa,
            validate,
            upload,
            {
                component: info,
                enabledEnvironment: ['local'],
            },
        ],
        importConfigs: [(0, path_1.join)(__dirname, './config')],
    })
], MainConfiguration);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29uZmlndXJhdGlvbi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uL3NyYy9jb25maWd1cmF0aW9uLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUE0RDtBQUM1RCxtREFBcUM7QUFDckMsNkRBQStDO0FBQy9DLHFEQUF1QztBQUN2Qyx5REFBMkM7QUFDM0MsMkJBQStCO0FBQy9CLCtCQUE0QjtBQUM1Qix1QkFBcUI7QUFDckIsNERBQTZEO0FBQzdELDhEQUEwRDtBQUMxRCw4RUFBeUU7QUFDekUsc0VBQWtFO0FBYzNELElBQU0saUJBQWlCLEdBQXZCLE1BQU0saUJBQWlCO0lBRTVCLEdBQUcsQ0FBa0I7SUFHckIsWUFBWSxDQUFzQjtJQUVsQyxLQUFLLENBQUMsT0FBTztRQUNYLDhCQUE4QjtRQUM5QixNQUFNLE1BQU0sR0FDVixJQUFJLENBQUMsWUFBWSxFQUFFLE1BQU0sSUFBSSxJQUFBLFdBQUksRUFBQyxTQUFTLEVBQUUscUJBQXFCLENBQUMsQ0FBQztRQUN0RSxJQUFBLGNBQVMsRUFBQyxNQUFNLEVBQUUsRUFBRSxTQUFTLEVBQUUsSUFBSSxFQUFFLENBQUMsQ0FBQztRQUV2QyxJQUFJLENBQUMsR0FBRyxDQUFDLGFBQWEsQ0FBQyxDQUFDLDJDQUFtQixFQUFFLG9DQUFnQixDQUFDLENBQUMsQ0FBQztRQUNoRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDLGdDQUFjLEVBQUUsbUNBQWtCLENBQUMsQ0FBQyxDQUFDO0lBQzNELENBQUM7Q0FDRixDQUFBO0FBaEJZLDhDQUFpQjtBQUU1QjtJQURDLElBQUEsVUFBRyxFQUFDLEtBQUssQ0FBQzs7OENBQ1U7QUFHckI7SUFEQyxJQUFBLGFBQU0sRUFBQyxRQUFRLENBQUM7O3VEQUNpQjs0QkFMdkIsaUJBQWlCO0lBWjdCLElBQUEsb0JBQWEsRUFBQztRQUNiLE9BQU8sRUFBRTtZQUNQLEdBQUc7WUFDSCxRQUFRO1lBQ1IsTUFBTTtZQUNOO2dCQUNFLFNBQVMsRUFBRSxJQUFJO2dCQUNmLGtCQUFrQixFQUFFLENBQUMsT0FBTyxDQUFDO2FBQzlCO1NBQ0Y7UUFDRCxhQUFhLEVBQUUsQ0FBQyxJQUFBLFdBQUksRUFBQyxTQUFTLEVBQUUsVUFBVSxDQUFDLENBQUM7S0FDN0MsQ0FBQztHQUNXLGlCQUFpQixDQWdCN0IifQ==