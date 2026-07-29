import { Controller, Post, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { JwtService } from '../service/jwt.service';

class RefreshDTO {
  @Rule(RuleType.string().required())
  refreshToken: string;
}

@Controller('/v1/common/auth')
export class RefreshController {
  @Inject()
  ctx: Context;

  @Inject()
  jwtService: JwtService;

  @Post('/refresh')
  async refresh(@Body() body: RefreshDTO) {
    const tokens = await this.jwtService.refresh(body.refreshToken);
    return ok(tokens, this.ctx.requestId);
  }
}
