import {
  Controller,
  Get,
  Put,
  Body,
  Inject,
  Query,
  Param,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { CustomerService } from '../service/customer.service';
import { FieldLimit } from '../common/field-limits';

class CustomerUpdateDTO {
  @Rule(RuleType.string().optional().max(128))
  name?: string;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  contactName?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.phone))
  phone?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  city?: string | null;
}

@Controller('/v1/admin/customers', { middleware: [AuthMiddleware] })
export class CustomerController {
  @Inject()
  ctx: Context;

  @Inject()
  customerService: CustomerService;

  @Get('/')
  async list(
    @Query('type') type?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.customerService.list({
      type,
      keyword,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    return ok(await this.customerService.getById(id), this.ctx.requestId);
  }

  @Put('/:id')
  async update(@Param('id') id: string, @Body() body: CustomerUpdateDTO) {
    return ok(await this.customerService.update(id, body), this.ctx.requestId);
  }
}
