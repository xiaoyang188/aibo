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
import { DeviceCategoryService } from '../service/device-category.service';

class CategoryCreateDTO {
  @Rule(RuleType.string().required().max(64))
  name: string;

  @Rule(RuleType.number().optional())
  sort?: number;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class CategoryUpdateDTO {
  @Rule(RuleType.string().optional().max(64))
  name?: string;

  @Rule(RuleType.number().optional())
  sort?: number;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

@Controller('/v1/admin/device-categories', { middleware: [AuthMiddleware] })
export class DeviceCategoryController {
  @Inject()
  ctx: Context;

  @Inject()
  deviceCategoryService: DeviceCategoryService;

  @Get('/')
  async list(
    @Query('enabledOnly') enabledOnly?: string,
    @Query('keyword') keyword?: string
  ) {
    const list = await this.deviceCategoryService.list({
      includeDisabled: enabledOnly !== '1',
      keyword,
    });
    return ok({ list }, this.ctx.requestId);
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    const item = await this.deviceCategoryService.getById(id);
    return ok(item, this.ctx.requestId);
  }

  @Post('/')
  async create(@Body() body: CategoryCreateDTO) {
    const item = await this.deviceCategoryService.create(body);
    return ok(item, this.ctx.requestId);
  }

  @Put('/:id')
  async update(@Param('id') id: string, @Body() body: CategoryUpdateDTO) {
    const item = await this.deviceCategoryService.update(id, body);
    return ok(item, this.ctx.requestId);
  }

  @Del('/:id')
  async remove(@Param('id') id: string) {
    await this.deviceCategoryService.delete(id);
    return ok({ ok: true }, this.ctx.requestId);
  }
}
