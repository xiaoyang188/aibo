import { Controller, Post, Get, Patch, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { MpAuthService } from '../service/mp-auth.service';
import { AuthMiddleware } from '../middleware/auth.middleware';

class WxLoginDTO {
  @Rule(RuleType.string().required())
  code: string;
}

class BindPhoneDTO {
  @Rule(RuleType.string().required())
  wxSessionId: string;

  @Rule(RuleType.string().optional().allow('').max(11))
  phone?: string;

  @Rule(RuleType.string().optional().allow(''))
  phoneCode?: string;

  @Rule(RuleType.string().optional().allow(''))
  encryptedData?: string;

  @Rule(RuleType.string().optional().allow(''))
  iv?: string;
}

class UpdateProfileDTO {
  @Rule(RuleType.string().optional().max(32))
  nickname?: string;

  @Rule(RuleType.string().optional().allow(''))
  avatarKey?: string;

  @Rule(RuleType.number().optional().valid(0, 1, 2))
  gender?: number;

  @Rule(RuleType.string().optional().allow('', null))
  birthday?: string | null;
}

@Controller('/v1/mp')
export class MpAuthController {
  @Inject()
  ctx: Context;

  @Inject()
  mpAuthService: MpAuthService;

  @Post('/auth/wx-login')
  async wxLogin(@Body() body: WxLoginDTO) {
    const result = await this.mpAuthService.wxLogin(body.code);
    return ok(result, this.ctx.requestId);
  }

  @Post('/auth/bind-phone')
  async bindPhone(@Body() body: BindPhoneDTO) {
    const result = await this.mpAuthService.bindPhone(body);
    return ok(
      {
        ...result.tokens,
        user: result.user,
      },
      this.ctx.requestId
    );
  }

  @Get('/user/profile', { middleware: [AuthMiddleware] })
  async profile() {
    const user = await this.mpAuthService.profile(this.ctx.user.userId);
    return ok(user, this.ctx.requestId);
  }

  @Patch('/user/profile', { middleware: [AuthMiddleware] })
  async updateProfile(@Body() body: UpdateProfileDTO) {
    const user = await this.mpAuthService.updateProfile(this.ctx.user.userId, body);
    return ok(user, this.ctx.requestId);
  }
}
