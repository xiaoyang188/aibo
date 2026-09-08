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
import { SalesService } from '../service/sales.service';

class SalesCreateDTO {
  @Rule(RuleType.string().required().max(64))
  name: string;

  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.array().items(RuleType.string()).optional())
  regions?: string[];

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class SalesUpdateDTO {
  @Rule(RuleType.string().optional().max(64))
  name?: string;

  @Rule(RuleType.string().optional().allow('', null).max(11))
  phone?: string;

  @Rule(RuleType.array().items(RuleType.string()).optional())
  regions?: string[];

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

@Controller('/v1/admin/sales', { middleware: [AuthMiddleware] })
export class SalesController {
  @Inject()
  ctx: Context;

  @Inject()
  salesService: SalesService;

  @Get('/')
  async list(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string
  ) {
    const list = await this.salesService.list({
      status: status === '0' || status === '1' ? Number(status) : undefined,
      keyword,
    });
    return ok({ list }, this.ctx.requestId);
  }

  @Get('/:id/relations')
  async relations(@Param('id') id: string) {
    return ok(await this.salesService.listRelations(id), this.ctx.requestId);
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    return ok(await this.salesService.getById(id), this.ctx.requestId);
  }

  @Post('/')
  async create(@Body() body: SalesCreateDTO) {
    return ok(await this.salesService.create(body), this.ctx.requestId);
  }

  @Put('/:id')
  async update(@Param('id') id: string, @Body() body: SalesUpdateDTO) {
    return ok(await this.salesService.update(id, body), this.ctx.requestId);
  }

  @Del('/:id')
  async remove(@Param('id') id: string) {
    await this.salesService.delete(id);
    return ok({ ok: true }, this.ctx.requestId);
  }
}
