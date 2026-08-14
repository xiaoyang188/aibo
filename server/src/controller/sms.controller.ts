import { Controller, Post, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { SmsService } from '../service/sms.service';

class SmsSendDTO {
  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.string().required())
  captchaToken: string;

  @Rule(RuleType.string().valid('admin_login', 'admin_reset_password').required())
  scene: string;
}

@Controller('/v1/common')
export class SmsController {
  @Inject()
  ctx: Context;

  @Inject()
  smsService: SmsService;

  @Post('/sms/send')
  async send(@Body() body: SmsSendDTO) {
    const data = await this.smsService.sendAdminLoginCode({
      phone: body.phone,
      captchaToken: body.captchaToken,
      ip: this.ctx.ip,
      scene: body.scene,
    });
    return ok(data, this.ctx.requestId);
  }
}
