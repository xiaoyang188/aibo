import {
  Controller,
  Get,
  Post,
  Put,
  Del,
  Body,
  Inject,
  Query,
  Param,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { DeviceService, type DeviceGalleryItem, type DeviceVideo } from '../service/device.service';

class DeviceCreateDTO {
  @Rule(RuleType.string().required().max(128))
  name: string;

  @Rule(RuleType.string().required())
  categoryId: string;

  @Rule(RuleType.number().required().min(0))
  monthlyRent: number;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;

  @Rule(RuleType.array().items(RuleType.string()).optional())
  regions?: string[];

  @Rule(RuleType.string().optional().allow('').max(255))
  coverKey?: string;

  @Rule(RuleType.string().optional().allow('').max(2048))
  coverUrl?: string;

  @Rule(RuleType.array().items(RuleType.object()).optional())
  gallery?: DeviceGalleryItem[];

  @Rule(RuleType.object().optional().allow(null))
  video?: DeviceVideo | null;

  @Rule(RuleType.string().optional().allow(''))
  detailHtml?: string;

  @Rule(RuleType.array().items(RuleType.object()).optional())
  specs?: { label: string; value: string }[];
}

class DeviceUpdateDTO {
  @Rule(RuleType.string().optional().max(128))
  name?: string;

  @Rule(RuleType.string().optional())
  categoryId?: string;

  @Rule(RuleType.number().optional().min(0))
  monthlyRent?: number;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;

  @Rule(RuleType.array().items(RuleType.string()).optional())
  regions?: string[];

  @Rule(RuleType.string().optional().allow(null, '').max(255))
  coverKey?: string | null;

  @Rule(RuleType.string().optional().allow(null, '').max(2048))
  coverUrl?: string | null;

  @Rule(RuleType.array().items(RuleType.object()).optional().allow(null))
  gallery?: DeviceGalleryItem[] | null;

  @Rule(RuleType.object().optional().allow(null))
  video?: DeviceVideo | null;

  @Rule(RuleType.string().optional().allow(null, ''))
  detailHtml?: string | null;

  @Rule(RuleType.array().items(RuleType.object()).optional().allow(null))
  specs?: { label: string; value: string }[] | null;
}

class DeviceStatusDTO {
  @Rule(RuleType.number().valid(0, 1).required())
  status: number;
}

@Controller('/v1/admin/devices', { middleware: [AuthMiddleware] })
export class DeviceController {
  @Inject()
  ctx: Context;

  @Inject()
  deviceService: DeviceService;

  @Get('/')
  async list(
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.deviceService.list({
      categoryId: categoryId || undefined,
      status:
        status === '0' || status === '1' ? Number(status) : undefined,
      keyword,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    const item = await this.deviceService.getById(id);
    return ok(item, this.ctx.requestId);
  }

  @Post('/')
  async create(@Body() body: DeviceCreateDTO) {
    const item = await this.deviceService.create(body);
    return ok(item, this.ctx.requestId);
  }

  @Put('/:id')
  async update(@Param('id') id: string, @Body() body: DeviceUpdateDTO) {
    const item = await this.deviceService.update(id, body);
    return ok(item, this.ctx.requestId);
  }

  @Post('/:id/status')
  async setStatus(@Param('id') id: string, @Body() body: DeviceStatusDTO) {
    const item = await this.deviceService.setStatus(id, body.status);
    return ok(item, this.ctx.requestId);
  }

  @Del('/:id')
  async remove(@Param('id') id: string) {
    await this.deviceService.delete(id);
    return ok({ ok: true }, this.ctx.requestId);
  }
}
