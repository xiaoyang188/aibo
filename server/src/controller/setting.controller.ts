import { Controller, Get, Put, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { SettingService } from '../service/setting.service';

@Controller('/v1/admin/settings', { middleware: [AuthMiddleware] })
export class SettingController {
  @Inject()
  ctx: Context;

  @Inject()
  settingService: SettingService;

  @Get('/site')
  async getSite() {
    return ok(await this.settingService.get('site_config'), this.ctx.requestId);
  }

  @Put('/site')
  async saveSite(@Body() body: Record<string, any>) {
    let current: Record<string, any> = {};
    try {
      current = (await this.settingService.get('site_config')) || {};
    } catch {
      current = {};
    }
    const next = { ...current, ...(body || {}) };
    return ok(await this.settingService.save('site_config', next), this.ctx.requestId);
  }

  @Get('/home')
  async getHome() {
    return ok(await this.settingService.get('home_config'), this.ctx.requestId);
  }

  @Put('/home')
  async saveHome(@Body() body: Record<string, any>) {
    return ok(
      await this.settingService.save('home_config', body || {}),
      this.ctx.requestId
    );
  }

  @Get('/ad-slots')
  async getAdSlots() {
    return ok(await this.settingService.getAdSlots(), this.ctx.requestId);
  }

  @Put('/ad-slots')
  async saveAdSlots(@Body() body: Record<string, any>) {
    return ok(
      await this.settingService.saveAdSlots(body || {}),
      this.ctx.requestId
    );
  }

  @Get('/article-categories')
  async getArticleCategories() {
    return ok(await this.settingService.getArticleCategories(), this.ctx.requestId);
  }

  @Put('/article-categories')
  async saveArticleCategories(@Body() body: Record<string, any>) {
    return ok(
      await this.settingService.saveArticleCategories(body || {}),
      this.ctx.requestId
    );
  }

  @Get('/monthly-volume-options')
  async getMonthlyVolumeOptions() {
    return ok(
      await this.settingService.getMonthlyVolumeOptions(),
      this.ctx.requestId
    );
  }

  @Put('/monthly-volume-options')
  async saveMonthlyVolumeOptions(@Body() body: Record<string, any>) {
    return ok(
      await this.settingService.saveMonthlyVolumeOptions(body || {}),
      this.ctx.requestId
    );
  }
}
