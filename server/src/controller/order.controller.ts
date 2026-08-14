import {
  Controller,
  Get,
  Post,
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
import { OrderService, OrderStatus } from '../service/order.service';
import { FieldLimit } from '../common/field-limits';

class OrderStatusDTO {
  @Rule(RuleType.string().valid('done', 'cancelled').required())
  status: OrderStatus;
}

class OrderSalesDTO {
  @Rule(RuleType.string().required().max(64))
  salesName: string;
}

class OrderProofDTO {
  @Rule(RuleType.string().required().max(512))
  proofUrl: string;

  @Rule(RuleType.string().optional().allow('', null).max(255))
  proofKey?: string;

  @Rule(RuleType.number().required().min(1))
  installQty: number;

  @Rule(RuleType.string().optional().allow('', null))
  installedAt?: string;
}

class OrderCreateDTO {
  @Rule(RuleType.string().optional().allow('', null).max(32))
  customerId?: string | null;

  @Rule(RuleType.string().required().max(128))
  customerName: string;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  contactName?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.phone))
  phone?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  city?: string | null;

  @Rule(RuleType.string().required().max(255))
  deviceSummary: string;

  @Rule(RuleType.string().required().max(64))
  salesName: string;

  @Rule(RuleType.string().optional().allow('', null))
  signedAt?: string;

  @Rule(RuleType.number().optional().allow(null).min(0))
  monthlyRent?: number | null;

  @Rule(RuleType.number().optional().allow(null).min(1))
  leaseMonths?: number | null;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  contractNo?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(512))
  contractUrl?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(255))
  contractKey?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(32))
  leadId?: string | null;
}

@Controller('/v1/admin/orders', { middleware: [AuthMiddleware] })
export class OrderController {
  @Inject()
  ctx: Context;

  @Inject()
  orderService: OrderService;

  @Get('/')
  async list(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.orderService.list({
      status,
      keyword,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Post('/')
  async create(@Body() body: OrderCreateDTO) {
    return ok(await this.orderService.create(body), this.ctx.requestId);
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    return ok(await this.orderService.getById(id), this.ctx.requestId);
  }

  @Put('/:id/sales')
  async bindSales(@Param('id') id: string, @Body() body: OrderSalesDTO) {
    return ok(
      await this.orderService.bindSales(id, body.salesName),
      this.ctx.requestId
    );
  }

  @Post('/:id/proof')
  async submitProof(@Param('id') id: string, @Body() body: OrderProofDTO) {
    return ok(
      await this.orderService.submitProof(id, body),
      this.ctx.requestId
    );
  }

  @Post('/:id/status')
  async setStatus(@Param('id') id: string, @Body() body: OrderStatusDTO) {
    return ok(
      await this.orderService.setStatus(id, body.status),
      this.ctx.requestId
    );
  }
}
