import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { MpCartService } from '../service/mp-cart.service';

class CartAddDTO {
  @Rule(RuleType.string().required().max(32))
  deviceId: string;
}

class CartUpdateDTO {
  @Rule(RuleType.number().optional().min(1).max(999))
  qty?: number;

  @Rule(RuleType.boolean().optional())
  checked?: boolean;
}

class CartCheckAllDTO {
  @Rule(RuleType.boolean().required())
  checked: boolean;
}

class CartClearDTO {
  @Rule(RuleType.array().items(RuleType.string().max(32)).required())
  deviceIds: string[];
}

class CartMergeDTO {
  @Rule(RuleType.array().items(RuleType.object()).max(50).required())
  items: Array<{ deviceId: string; qty?: number; checked?: boolean }>;
}

/** 小程序待租清单（需登录） */
@Controller('/v1/mp')
export class MpCartController {
  @Inject()
  ctx: Context;

  @Inject()
  mpCartService: MpCartService;

  @Get('/cart', { middleware: [AuthMiddleware] })
  async list() {
    const data = await this.mpCartService.list(this.ctx.user.userId);
    return ok(data, this.ctx.requestId);
  }

  @Post('/cart', { middleware: [AuthMiddleware] })
  async add(@Body() body: CartAddDTO) {
    const item = await this.mpCartService.add(
      this.ctx.user.userId,
      body.deviceId
    );
    return ok(item, this.ctx.requestId);
  }

  @Post('/cart/merge', { middleware: [AuthMiddleware] })
  async merge(@Body() body: CartMergeDTO) {
    const data = await this.mpCartService.merge(
      this.ctx.user.userId,
      body.items || []
    );
    return ok(data, this.ctx.requestId);
  }

  @Post('/cart/check-all', { middleware: [AuthMiddleware] })
  async checkAll(@Body() body: CartCheckAllDTO) {
    await this.mpCartService.setAllChecked(
      this.ctx.user.userId,
      !!body.checked
    );
    const data = await this.mpCartService.list(this.ctx.user.userId);
    return ok(data, this.ctx.requestId);
  }

  @Post('/cart/clear', { middleware: [AuthMiddleware] })
  async clear(@Body() body: CartClearDTO) {
    await this.mpCartService.clearByIds(
      this.ctx.user.userId,
      body.deviceIds || []
    );
    return ok({ ok: true }, this.ctx.requestId);
  }

  @Put('/cart/:deviceId', { middleware: [AuthMiddleware] })
  async update(@Param('deviceId') deviceId: string, @Body() body: CartUpdateDTO) {
    const item = await this.mpCartService.update(
      this.ctx.user.userId,
      deviceId,
      {
        qty: body.qty,
        checked: body.checked,
      }
    );
    return ok(item, this.ctx.requestId);
  }

  @Post('/cart/:deviceId/remove', { middleware: [AuthMiddleware] })
  async remove(@Param('deviceId') deviceId: string) {
    await this.mpCartService.remove(this.ctx.user.userId, deviceId);
    return ok({ ok: true }, this.ctx.requestId);
  }
}
