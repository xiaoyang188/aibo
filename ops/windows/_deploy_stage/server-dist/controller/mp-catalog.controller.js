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
exports.MpCatalogController = void 0;
const core_1 = require("@midwayjs/core");
const api_response_1 = require("../common/api-response");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const device_service_1 = require("../service/device.service");
const device_category_service_1 = require("../service/device-category.service");
const region_service_1 = require("../service/region.service");
/** 小程序公开只读：设备列表/详情/服务城市（无需登录） */
let MpCatalogController = class MpCatalogController {
    ctx;
    deviceService;
    deviceCategoryService;
    regionService;
    async regions() {
        const data = await this.regionService.listPublicCities();
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async deviceCategories() {
        const list = await this.deviceCategoryService.list({
            includeDisabled: false,
        });
        return (0, api_response_1.ok)({
            list: list.map((c) => ({
                id: c.id,
                name: c.name,
                sort: c.sort,
            })),
        }, this.ctx.requestId);
    }
    async devices(categoryId, keyword, city, page, pageSize, sort, ids) {
        const data = await this.deviceService.list({
            categoryId,
            keyword,
            city,
            ids,
            status: 1,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 10,
            sort,
        });
        return (0, api_response_1.ok)({
            ...data,
            list: data.list.map((d) => this.toPublic(d)),
        }, this.ctx.requestId);
    }
    async deviceDetail(id) {
        const item = await this.deviceService.getById(id);
        if (item.status !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '设备不存在或已下架');
        }
        return (0, api_response_1.ok)(this.toPublic(item, true), this.ctx.requestId);
    }
    toPublic(d, withDetail = false) {
        return {
            id: d.id,
            name: d.name,
            categoryId: d.categoryId,
            categoryName: d.categoryName,
            monthlyRent: d.monthlyRent,
            regions: d.regions || [],
            coverUrl: d.coverUrl || '',
            ...(withDetail
                ? {
                    video: d.video?.url
                        ? {
                            url: d.video.url,
                            posterUrl: d.video.posterUrl || '',
                        }
                        : null,
                    gallery: Array.isArray(d.gallery)
                        ? d.gallery
                            .filter((item) => item.type !== 'video')
                            .map((item) => ({
                            type: 'image',
                            url: item.url || '',
                            posterUrl: item.posterUrl || '',
                        }))
                        : [],
                    detailHtml: d.detailHtml || '',
                    specs: Array.isArray(d.specs) ? d.specs : [],
                }
                : {}),
        };
    }
};
exports.MpCatalogController = MpCatalogController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpCatalogController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", device_service_1.DeviceService)
], MpCatalogController.prototype, "deviceService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", device_category_service_1.DeviceCategoryService)
], MpCatalogController.prototype, "deviceCategoryService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", region_service_1.RegionService)
], MpCatalogController.prototype, "regionService", void 0);
__decorate([
    (0, core_1.Get)('/regions'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MpCatalogController.prototype, "regions", null);
__decorate([
    (0, core_1.Get)('/device-categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MpCatalogController.prototype, "deviceCategories", null);
__decorate([
    (0, core_1.Get)('/devices'),
    __param(0, (0, core_1.Query)('categoryId')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('city')),
    __param(3, (0, core_1.Query)('page')),
    __param(4, (0, core_1.Query)('pageSize')),
    __param(5, (0, core_1.Query)('sort')),
    __param(6, (0, core_1.Query)('ids')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], MpCatalogController.prototype, "devices", null);
__decorate([
    (0, core_1.Get)('/devices/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MpCatalogController.prototype, "deviceDetail", null);
exports.MpCatalogController = MpCatalogController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpCatalogController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtY2F0YWxvZy5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvbXAtY2F0YWxvZy5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUF1RTtBQUV2RSx5REFBNEM7QUFDNUMsbURBQStDO0FBQy9DLHVEQUFrRDtBQUNsRCw4REFBMEQ7QUFDMUQsZ0ZBQTJFO0FBQzNFLDhEQUEwRDtBQUUxRCxpQ0FBaUM7QUFFMUIsSUFBTSxtQkFBbUIsR0FBekIsTUFBTSxtQkFBbUI7SUFFOUIsR0FBRyxDQUFVO0lBR2IsYUFBYSxDQUFnQjtJQUc3QixxQkFBcUIsQ0FBd0I7SUFHN0MsYUFBYSxDQUFnQjtJQUd2QixBQUFOLEtBQUssQ0FBQyxPQUFPO1FBQ1gsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsYUFBYSxDQUFDLGdCQUFnQixFQUFFLENBQUM7UUFDekQsT0FBTyxJQUFBLGlCQUFFLEVBQUMsSUFBSSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDdEMsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLGdCQUFnQjtRQUNwQixNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxxQkFBcUIsQ0FBQyxJQUFJLENBQUM7WUFDakQsZUFBZSxFQUFFLEtBQUs7U0FDdkIsQ0FBQyxDQUFDO1FBQ0gsT0FBTyxJQUFBLGlCQUFFLEVBQ1A7WUFDRSxJQUFJLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQztnQkFDckIsRUFBRSxFQUFFLENBQUMsQ0FBQyxFQUFFO2dCQUNSLElBQUksRUFBRSxDQUFDLENBQUMsSUFBSTtnQkFDWixJQUFJLEVBQUUsQ0FBQyxDQUFDLElBQUk7YUFDYixDQUFDLENBQUM7U0FDSixFQUNELElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUNuQixDQUFDO0lBQ0osQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLE9BQU8sQ0FDVSxVQUFtQixFQUN0QixPQUFnQixFQUNuQixJQUFhLEVBQ2IsSUFBYSxFQUNULFFBQWlCLEVBQ3JCLElBQWEsRUFDZCxHQUFZO1FBRTFCLE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLGFBQWEsQ0FBQyxJQUFJLENBQUM7WUFDekMsVUFBVTtZQUNWLE9BQU87WUFDUCxJQUFJO1lBQ0osR0FBRztZQUNILE1BQU0sRUFBRSxDQUFDO1lBQ1QsSUFBSSxFQUFFLElBQUksQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzdCLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRTtZQUMxQyxJQUFJO1NBQ0wsQ0FBQyxDQUFDO1FBQ0gsT0FBTyxJQUFBLGlCQUFFLEVBQ1A7WUFDRSxHQUFHLElBQUk7WUFDUCxJQUFJLEVBQUUsSUFBSSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLElBQUksQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQUM7U0FDN0MsRUFDRCxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FDbkIsQ0FBQztJQUNKLENBQUM7SUFHSyxBQUFOLEtBQUssQ0FBQyxZQUFZLENBQWMsRUFBVTtRQUN4QyxNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxhQUFhLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQyxDQUFDO1FBQ2xELElBQUksSUFBSSxDQUFDLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQztZQUN0QixNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLFNBQVMsRUFBRSxXQUFXLENBQUMsQ0FBQztRQUN2RCxDQUFDO1FBQ0QsT0FBTyxJQUFBLGlCQUFFLEVBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztJQUMzRCxDQUFDO0lBRU8sUUFBUSxDQUNkLENBb0JDLEVBQ0QsVUFBVSxHQUFHLEtBQUs7UUFFbEIsT0FBTztZQUNMLEVBQUUsRUFBRSxDQUFDLENBQUMsRUFBRTtZQUNSLElBQUksRUFBRSxDQUFDLENBQUMsSUFBSTtZQUNaLFVBQVUsRUFBRSxDQUFDLENBQUMsVUFBVTtZQUN4QixZQUFZLEVBQUUsQ0FBQyxDQUFDLFlBQVk7WUFDNUIsV0FBVyxFQUFFLENBQUMsQ0FBQyxXQUFXO1lBQzFCLE9BQU8sRUFBRSxDQUFDLENBQUMsT0FBTyxJQUFJLEVBQUU7WUFDeEIsUUFBUSxFQUFFLENBQUMsQ0FBQyxRQUFRLElBQUksRUFBRTtZQUMxQixHQUFHLENBQUMsVUFBVTtnQkFDWixDQUFDLENBQUM7b0JBQ0UsS0FBSyxFQUFFLENBQUMsQ0FBQyxLQUFLLEVBQUUsR0FBRzt3QkFDakIsQ0FBQyxDQUFDOzRCQUNFLEdBQUcsRUFBRSxDQUFDLENBQUMsS0FBSyxDQUFDLEdBQUc7NEJBQ2hCLFNBQVMsRUFBRSxDQUFDLENBQUMsS0FBSyxDQUFDLFNBQVMsSUFBSSxFQUFFO3lCQUNuQzt3QkFDSCxDQUFDLENBQUMsSUFBSTtvQkFDUixPQUFPLEVBQUUsS0FBSyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDO3dCQUMvQixDQUFDLENBQUMsQ0FBQyxDQUFDLE9BQU87NkJBQ04sTUFBTSxDQUFDLENBQUMsSUFBSSxFQUFFLEVBQUUsQ0FBQyxJQUFJLENBQUMsSUFBSSxLQUFLLE9BQU8sQ0FBQzs2QkFDdkMsR0FBRyxDQUFDLENBQUMsSUFBSSxFQUFFLEVBQUUsQ0FBQyxDQUFDOzRCQUNkLElBQUksRUFBRSxPQUFPOzRCQUNiLEdBQUcsRUFBRSxJQUFJLENBQUMsR0FBRyxJQUFJLEVBQUU7NEJBQ25CLFNBQVMsRUFBRSxJQUFJLENBQUMsU0FBUyxJQUFJLEVBQUU7eUJBQ2hDLENBQUMsQ0FBQzt3QkFDUCxDQUFDLENBQUMsRUFBRTtvQkFDTixVQUFVLEVBQUUsQ0FBQyxDQUFDLFVBQVUsSUFBSSxFQUFFO29CQUM5QixLQUFLLEVBQUUsS0FBSyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLEVBQUU7aUJBQzdDO2dCQUNILENBQUMsQ0FBQyxFQUFFLENBQUM7U0FDUixDQUFDO0lBQ0osQ0FBQztDQUNGLENBQUE7QUFqSVksa0RBQW1CO0FBRTlCO0lBREMsSUFBQSxhQUFNLEdBQUU7O2dEQUNJO0FBR2I7SUFEQyxJQUFBLGFBQU0sR0FBRTs4QkFDTSw4QkFBYTswREFBQztBQUc3QjtJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNjLCtDQUFxQjtrRUFBQztBQUc3QztJQURDLElBQUEsYUFBTSxHQUFFOzhCQUNNLDhCQUFhOzBEQUFDO0FBR3ZCO0lBREwsSUFBQSxVQUFHLEVBQUMsVUFBVSxDQUFDOzs7O2tEQUlmO0FBR0s7SUFETCxJQUFBLFVBQUcsRUFBQyxvQkFBb0IsQ0FBQzs7OzsyREFlekI7QUFHSztJQURMLElBQUEsVUFBRyxFQUFDLFVBQVUsQ0FBQztJQUViLFdBQUEsSUFBQSxZQUFLLEVBQUMsWUFBWSxDQUFDLENBQUE7SUFDbkIsV0FBQSxJQUFBLFlBQUssRUFBQyxTQUFTLENBQUMsQ0FBQTtJQUNoQixXQUFBLElBQUEsWUFBSyxFQUFDLE1BQU0sQ0FBQyxDQUFBO0lBQ2IsV0FBQSxJQUFBLFlBQUssRUFBQyxNQUFNLENBQUMsQ0FBQTtJQUNiLFdBQUEsSUFBQSxZQUFLLEVBQUMsVUFBVSxDQUFDLENBQUE7SUFDakIsV0FBQSxJQUFBLFlBQUssRUFBQyxNQUFNLENBQUMsQ0FBQTtJQUNiLFdBQUEsSUFBQSxZQUFLLEVBQUMsS0FBSyxDQUFDLENBQUE7Ozs7a0RBbUJkO0FBR0s7SUFETCxJQUFBLFVBQUcsRUFBQyxjQUFjLENBQUM7SUFDQSxXQUFBLElBQUEsWUFBSyxFQUFDLElBQUksQ0FBQyxDQUFBOzs7O3VEQU05Qjs4QkF4RVUsbUJBQW1CO0lBRC9CLElBQUEsaUJBQVUsRUFBQyxRQUFRLENBQUM7R0FDUixtQkFBbUIsQ0FpSS9CIn0=