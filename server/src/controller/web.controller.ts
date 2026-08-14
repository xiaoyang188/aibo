import {
  Controller,
  Get,
  Post,
  Body,
  Inject,
  Query,
  Param,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { WebPublicService } from '../service/web-public.service';

class CoopLeadDTO {
  @Rule(RuleType.string().required().max(64))
  contactName: string;

  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.string().required().max(64))
  city: string;

  @Rule(RuleType.string().required().max(64))
  monthlyVolume: string;

  @Rule(RuleType.string().optional().allow('', null).max(2000))
  industryNeed?: string;

  @Rule(RuleType.string().required())
  captchaToken: string;
}

/** 官网公开接口：无需登录 */
@Controller('/v1/web')
export class WebController {
  @Inject()
  ctx: Context;

  @Inject()
  webPublicService: WebPublicService;

  @Get('/site-config')
  async siteConfig() {
    return ok(await this.webPublicService.getSiteConfig(), this.ctx.requestId);
  }

  @Get('/monthly-volume-options')
  async monthlyVolumeOptions() {
    return ok(
      await this.webPublicService.getMonthlyVolumeOptions(),
      this.ctx.requestId
    );
  }

  @Get('/home')
  async home() {
    return ok(await this.webPublicService.getHomeConfig(), this.ctx.requestId);
  }

  @Get('/ads')
  async ads(@Query('slot') slot?: string) {
    return ok(
      { list: await this.webPublicService.listAds(slot) },
      this.ctx.requestId
    );
  }

  @Get('/solution-categories')
  async solutionCategories() {
    return ok(
      { list: await this.webPublicService.listSolutionCategories() },
      this.ctx.requestId
    );
  }

  @Get('/solutions')
  async solutions(
    @Query('categoryId') categoryId?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.webPublicService.listSolutions({
        categoryId,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/solutions/:id')
  async solutionDetail(@Param('id') id: string) {
    return ok(await this.webPublicService.getSolution(id), this.ctx.requestId);
  }

  @Get('/articles')
  async articles(
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.webPublicService.listArticles({
        category,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/articles/:id')
  async articleDetail(@Param('id') id: string) {
    return ok(await this.webPublicService.getArticle(id), this.ctx.requestId);
  }

  @Get('/pages')
  async pageByPath(@Query('path') path?: string) {
    return ok(
      await this.webPublicService.getPageByPath(path || ''),
      this.ctx.requestId
    );
  }

  @Post('/captcha/challenge')
  async captchaChallenge() {
    return ok(
      await this.webPublicService.createCaptchaChallenge(),
      this.ctx.requestId
    );
  }

  @Post('/captcha/verify')
  async captchaVerify(
    @Body() body: { challengeId?: string; answer?: string }
  ) {
    return ok(
      await this.webPublicService.verifyCaptchaChallenge(
        String(body?.challengeId || ''),
        String(body?.answer || '')
      ),
      this.ctx.requestId
    );
  }

  @Post('/coop-leads')
  async submitCoop(@Body() body: CoopLeadDTO) {
    const data = await this.webPublicService.submitCoopLead({
      ...body,
      ip: this.ctx.ip,
    });
    return ok(data, this.ctx.requestId);
  }
}
