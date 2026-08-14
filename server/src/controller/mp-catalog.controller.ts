import { Controller, Get, Inject, Query, Param } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ok } from '../common/api-response';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { DeviceService } from '../service/device.service';
import { DeviceCategoryService } from '../service/device-category.service';
import { RegionService } from '../service/region.service';

/** 小程序公开只读：设备列表/详情/服务城市（无需登录） */
@Controller('/v1/mp')
export class MpCatalogController {
  @Inject()
  ctx: Context;

  @Inject()
  deviceService: DeviceService;

  @Inject()
  deviceCategoryService: DeviceCategoryService;

  @Inject()
  regionService: RegionService;

  @Get('/regions')
  async regions() {
    const data = await this.regionService.listPublicCities();
    return ok(data, this.ctx.requestId);
  }

  @Get('/device-categories')
  async deviceCategories() {
    const list = await this.deviceCategoryService.list({
      includeDisabled: false,
    });
    return ok(
      {
        list: list.map((c) => ({
          id: c.id,
          name: c.name,
          sort: c.sort,
        })),
      },
      this.ctx.requestId
    );
  }

  @Get('/devices')
  async devices(
    @Query('categoryId') categoryId?: string,
    @Query('keyword') keyword?: string,
    @Query('city') city?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('sort') sort?: string,
    @Query('ids') ids?: string
  ) {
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
    return ok(
      {
        ...data,
        list: data.list.map((d) => this.toPublic(d)),
      },
      this.ctx.requestId
    );
  }

  @Get('/devices/:id')
  async deviceDetail(@Param('id') id: string) {
    const item = await this.deviceService.getById(id);
    if (item.status !== 1) {
      throw new BizError(ErrorCode.NOT_FOUND, '设备不存在或已下架');
    }
    return ok(this.toPublic(item, true), this.ctx.requestId);
  }

  private toPublic(
    d: {
      id: string;
      name: string;
      categoryId: string;
      categoryName: string;
      monthlyRent: number;
      status: number;
      regions: string[];
      coverUrl?: string | null;
      gallery?: Array<{
        type: string;
        url: string;
        posterUrl?: string | null;
      }>;
      video?: {
        url: string;
        posterUrl?: string | null;
      } | null;
      detailHtml?: string | null;
      specs?: { label: string; value: string }[];
    },
    withDetail = false
  ) {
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
}
