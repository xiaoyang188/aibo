import { Controller, Post, Get, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { AdminAuthService } from '../service/admin-auth.service';
import { AuthMiddleware } from '../middleware/auth.middleware';

class SmsLoginDTO {
  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.string().required())
  code: string;
}

class PasswordLoginDTO {
  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.string().required())
  password: string;
}

class LogoutDTO {
  @Rule(RuleType.string().optional().allow(''))
  refreshToken?: string;
}

class ResetPasswordDTO {
  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.string().required())
  code: string;

  @Rule(RuleType.string().min(6).max(64).required())
  password: string;
}

@Controller('/v1/admin/auth')
export class AdminAuthController {
  @Inject()
  ctx: Context;

  @Inject()
  adminAuthService: AdminAuthService;

  @Post('/sms-login')
  async smsLogin(@Body() body: SmsLoginDTO) {
    const result = await this.adminAuthService.smsLogin({
      phone: body.phone,
      code: body.code,
      ip: this.ctx.ip,
    });
    return ok(
      {
        ...result.tokens,
        user: result.user,
      },
      this.ctx.requestId
    );
  }

  @Post('/password-login')
  async passwordLogin(@Body() body: PasswordLoginDTO) {
    const result = await this.adminAuthService.passwordLogin({
      phone: body.phone,
      password: body.password,
      ip: this.ctx.ip,
    });
    return ok(
      {
        ...result.tokens,
        user: result.user,
      },
      this.ctx.requestId
    );
  }

  @Post('/reset-password')
  async resetPassword(@Body() body: ResetPasswordDTO) {
    const result = await this.adminAuthService.resetPasswordBySms({
      phone: body.phone,
      code: body.code,
      password: body.password,
      ip: this.ctx.ip,
    });
    return ok(result, this.ctx.requestId);
  }

  @Get('/me', { middleware: [AuthMiddleware] })
  async me() {
    const user = await this.adminAuthService.me(this.ctx.user.userId);
    return ok(user, this.ctx.requestId);
  }

  @Post('/logout', { middleware: [AuthMiddleware] })
  async logout(@Body() body: LogoutDTO) {
    await this.adminAuthService.logout(body?.refreshToken);
    return ok({}, this.ctx.requestId);
  }
}
