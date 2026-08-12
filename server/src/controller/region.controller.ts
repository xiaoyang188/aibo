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
import { RegionService } from '../service/region.service';

class RegionCreateDTO {
  @Rule(RuleType.string().required().max(64))
  name: string;

  @Rule(RuleType.array().items(RuleType.string()).optional())
  cities?: string[];

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class RegionUpdateDTO {
  @Rule(RuleType.string().optional().max(64))
  name?: string;

  @Rule(RuleType.array().items(RuleType.string()).optional())
  cities?: string[];

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

@Controller('/v1/admin/regions', { middleware: [AuthMiddleware] })
export class RegionController {
  @Inject()
  ctx: Context;

  @Inject()
  regionService: RegionService;

  @Get('/')
  async list(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string
  ) {
    const list = await this.regionService.list({
      status: status === '0' || status === '1' ? Number(status) : undefined,
      keyword,
    });
    return ok({ list }, this.ctx.requestId);
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    return ok(await this.regionService.getById(id), this.ctx.requestId);
  }

  @Post('/')
  async create(@Body() body: RegionCreateDTO) {
    return ok(await this.regionService.create(body), this.ctx.requestId);
  }

  @Put('/:id')
  async update(@Param('id') id: string, @Body() body: RegionUpdateDTO) {
    return ok(await this.regionService.update(id, body), this.ctx.requestId);
  }

  @Del('/:id')
  async remove(@Param('id') id: string) {
    await this.regionService.delete(id);
    return ok({ ok: true }, this.ctx.requestId);
  }
}
