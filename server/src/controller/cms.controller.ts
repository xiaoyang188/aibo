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
import { CmsService } from '../service/cms.service';
import { FieldLimit } from '../common/field-limits';

class StatusDTO {
  @Rule(RuleType.number().valid(0, 1).required())
  status: number;
}

class SortDTO {
  @Rule(RuleType.number().integer().required())
  sort: number;
}

class CategorySaveDTO {
  @Rule(RuleType.string().required().max(FieldLimit.name))
  name: string;

  @Rule(RuleType.number().optional())
  sort?: number;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class SolutionSaveDTO {
  @Rule(RuleType.string().required().max(FieldLimit.title))
  title: string;

  @Rule(RuleType.string().required().max(32))
  categoryId: string;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.summary))
  summary?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.richText))
  content?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.url))
  coverUrl?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(255))
  coverKey?: string | null;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class AdSaveDTO {
  @Rule(RuleType.string().required().max(FieldLimit.title))
  title: string;

  @Rule(RuleType.string().required().max(64))
  slot: string;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.url))
  imageUrl?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(255))
  imageKey?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.url))
  linkUrl?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(1024))
  videoUrl?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(255))
  videoKey?: string | null;

  @Rule(RuleType.string().optional().allow('', null))
  startAt?: string | null;

  @Rule(RuleType.string().optional().allow('', null))
  endAt?: string | null;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;

  @Rule(RuleType.number().optional())
  sort?: number;
}

class ArticleSaveDTO {
  @Rule(RuleType.string().required().max(FieldLimit.title))
  title: string;

  @Rule(RuleType.string().optional().max(64))
  category?: string;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.richText))
  content?: string | null;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class PageSaveDTO {
  @Rule(RuleType.string().required().max(FieldLimit.title))
  title: string;

  @Rule(RuleType.string().required().max(FieldLimit.path))
  path: string;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.richText))
  content?: string | null;

  @Rule(RuleType.number().valid(0, 1).optional())
  status?: number;
}

class MessageSaveDTO {
  @Rule(RuleType.string().required().max(FieldLimit.title))
  title: string;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  audience?: string;

  @Rule(RuleType.string().optional().allow('', null).max(32))
  category?: string;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.richText))
  content?: string | null;

  @Rule(RuleType.string().optional().valid('draft', 'sent'))
  status?: string;
}

class FeedbackHandleDTO {
  @Rule(RuleType.string().optional().valid('pending', 'done'))
  status?: string;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.note))
  replyNote?: string | null;
}

@Controller('/v1/admin/cms', { middleware: [AuthMiddleware] })
export class CmsController {
  @Inject()
  ctx: Context;

  @Inject()
  cmsService: CmsService;

  // 行业分类
  @Get('/solution-categories')
  async listSolutionCategories() {
    return ok(
      { list: await this.cmsService.listSolutionCategories() },
      this.ctx.requestId
    );
  }

  @Get('/solution-categories/:id')
  async getSolutionCategory(@Param('id') id: string) {
    return ok(
      await this.cmsService.getSolutionCategory(id),
      this.ctx.requestId
    );
  }

  @Post('/solution-categories')
  async createSolutionCategory(@Body() body: CategorySaveDTO) {
    return ok(
      await this.cmsService.saveSolutionCategory(null, body || {}),
      this.ctx.requestId
    );
  }

  @Put('/solution-categories/:id')
  async updateSolutionCategory(@Param('id') id: string, @Body() body: CategorySaveDTO) {
    return ok(
      await this.cmsService.saveSolutionCategory(id, body || {}),
      this.ctx.requestId
    );
  }

  @Post('/solution-categories/:id/status')
  async setSolutionCategoryStatus(
    @Param('id') id: string,
    @Body() body: StatusDTO
  ) {
    return ok(
      await this.cmsService.setSolutionCategoryStatus(id, body.status),
      this.ctx.requestId
    );
  }

  @Post('/solution-categories/:id/sort')
  async setSolutionCategorySort(
    @Param('id') id: string,
    @Body() body: SortDTO
  ) {
    return ok(
      await this.cmsService.setSolutionCategorySort(id, body.sort),
      this.ctx.requestId
    );
  }

  @Del('/solution-categories/:id')
  async deleteSolutionCategory(@Param('id') id: string) {
    await this.cmsService.deleteSolutionCategory(id);
    return ok({ ok: true }, this.ctx.requestId);
  }

  // 方案
  @Get('/solutions')
  async listSolutions(
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.cmsService.listSolutions({
        categoryId,
        status: status === '0' || status === '1' ? Number(status) : undefined,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/solutions/:id')
  async getSolution(@Param('id') id: string) {
    return ok(await this.cmsService.getSolution(id), this.ctx.requestId);
  }

  @Post('/solutions')
  async createSolution(@Body() body: SolutionSaveDTO) {
    return ok(
      await this.cmsService.saveSolution(null, body || {}),
      this.ctx.requestId
    );
  }

  @Put('/solutions/:id')
  async updateSolution(@Param('id') id: string, @Body() body: SolutionSaveDTO) {
    return ok(
      await this.cmsService.saveSolution(id, body || {}),
      this.ctx.requestId
    );
  }

  @Post('/solutions/:id/status')
  async setSolutionStatus(@Param('id') id: string, @Body() body: StatusDTO) {
    return ok(
      await this.cmsService.setSolutionStatus(id, body.status),
      this.ctx.requestId
    );
  }

  @Del('/solutions/:id')
  async deleteSolution(@Param('id') id: string) {
    await this.cmsService.deleteSolution(id);
    return ok({ ok: true }, this.ctx.requestId);
  }

  // 广告
  @Get('/ads')
  async listAds(
    @Query('slot') slot?: string,
    @Query('channel') channel?: string,
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.cmsService.listAds({
        slot,
        channel: channel === 'web' || channel === 'mp' ? channel : undefined,
        status: status === '0' || status === '1' ? Number(status) : undefined,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/ads/:id')
  async getAd(@Param('id') id: string) {
    return ok(await this.cmsService.getAd(id), this.ctx.requestId);
  }

  @Post('/ads')
  async createAd(@Body() body: AdSaveDTO) {
    return ok(await this.cmsService.saveAd(null, body || {}), this.ctx.requestId);
  }

  @Put('/ads/:id')
  async updateAd(@Param('id') id: string, @Body() body: AdSaveDTO) {
    return ok(await this.cmsService.saveAd(id, body || {}), this.ctx.requestId);
  }

  @Post('/ads/:id/status')
  async setAdStatus(@Param('id') id: string, @Body() body: StatusDTO) {
    return ok(
      await this.cmsService.setAdStatus(id, body.status),
      this.ctx.requestId
    );
  }

  @Post('/ads/:id/sort')
  async setAdSort(@Param('id') id: string, @Body() body: SortDTO) {
    return ok(
      await this.cmsService.setAdSort(id, body.sort),
      this.ctx.requestId
    );
  }

  @Del('/ads/:id')
  async deleteAd(@Param('id') id: string) {
    await this.cmsService.deleteAd(id);
    return ok({ ok: true }, this.ctx.requestId);
  }

  // 文章
  @Get('/articles')
  async listArticles(
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.cmsService.listArticles({
        category,
        status: status === '0' || status === '1' ? Number(status) : undefined,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/articles/:id')
  async getArticle(@Param('id') id: string) {
    return ok(await this.cmsService.getArticle(id), this.ctx.requestId);
  }

  @Post('/articles')
  async createArticle(@Body() body: ArticleSaveDTO) {
    return ok(
      await this.cmsService.saveArticle(null, body || {}),
      this.ctx.requestId
    );
  }

  @Put('/articles/:id')
  async updateArticle(@Param('id') id: string, @Body() body: ArticleSaveDTO) {
    return ok(
      await this.cmsService.saveArticle(id, body || {}),
      this.ctx.requestId
    );
  }

  @Post('/articles/:id/status')
  async setArticleStatus(@Param('id') id: string, @Body() body: StatusDTO) {
    return ok(
      await this.cmsService.setArticleStatus(id, body.status),
      this.ctx.requestId
    );
  }

  @Del('/articles/:id')
  async deleteArticle(@Param('id') id: string) {
    await this.cmsService.deleteArticle(id);
    return ok({ ok: true }, this.ctx.requestId);
  }

  // 单页
  @Get('/pages')
  async listPages(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.cmsService.listPages({
        status: status === '0' || status === '1' ? Number(status) : undefined,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/pages/:id')
  async getPage(@Param('id') id: string) {
    return ok(await this.cmsService.getPage(id), this.ctx.requestId);
  }

  @Post('/pages')
  async createPage(@Body() body: PageSaveDTO) {
    return ok(
      await this.cmsService.savePage(null, body || {}),
      this.ctx.requestId
    );
  }

  @Put('/pages/:id')
  async updatePage(@Param('id') id: string, @Body() body: PageSaveDTO) {
    return ok(
      await this.cmsService.savePage(id, body || {}),
      this.ctx.requestId
    );
  }

  @Post('/pages/:id/status')
  async setPageStatus(@Param('id') id: string, @Body() body: StatusDTO) {
    return ok(
      await this.cmsService.setPageStatus(id, body.status),
      this.ctx.requestId
    );
  }

  @Del('/pages/:id')
  async deletePage(@Param('id') id: string) {
    await this.cmsService.deletePage(id);
    return ok({ ok: true }, this.ctx.requestId);
  }

  // 站内信
  @Get('/messages')
  async listMessages(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.cmsService.listMessages({
        status,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Get('/messages/:id')
  async getMessage(@Param('id') id: string) {
    return ok(await this.cmsService.getMessage(id), this.ctx.requestId);
  }

  @Post('/messages')
  async createMessage(@Body() body: MessageSaveDTO) {
    return ok(
      await this.cmsService.saveMessage(null, body || {}),
      this.ctx.requestId
    );
  }

  @Put('/messages/:id')
  async updateMessage(@Param('id') id: string, @Body() body: MessageSaveDTO) {
    return ok(
      await this.cmsService.saveMessage(id, body || {}),
      this.ctx.requestId
    );
  }

  @Post('/messages/:id/send')
  async sendMessage(@Param('id') id: string) {
    return ok(await this.cmsService.sendMessage(id), this.ctx.requestId);
  }

  @Del('/messages/:id')
  async deleteMessage(@Param('id') id: string) {
    await this.cmsService.deleteMessage(id);
    return ok({ ok: true }, this.ctx.requestId);
  }

  // 反馈
  @Get('/feedback')
  async listFeedback(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return ok(
      await this.cmsService.listFeedback({
        status,
        keyword,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
      }),
      this.ctx.requestId
    );
  }

  @Put('/feedback/:id')
  async handleFeedback(@Param('id') id: string, @Body() body: FeedbackHandleDTO) {
    return ok(
      await this.cmsService.handleFeedback(id, body || {}),
      this.ctx.requestId
    );
  }
}
