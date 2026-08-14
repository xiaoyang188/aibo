import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Inject,
  Query,
  Param,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { AuthMiddleware } from '../middleware/auth.middleware';
import {
  LeadFollowStatus,
  LeadService,
  LeadSource,
} from '../service/lead.service';

import { FieldLimit, MOBILE_PHONE_PATTERN } from '../common/field-limits';

class LeadCreateDTO {
  @Rule(
    RuleType.string()
      .valid('mp_list', 'mp_device', 'mp_rent', 'web_coop', 'admin')
      .optional()
  )
  source?: LeadSource;

  @Rule(RuleType.string().required().max(FieldLimit.name))
  contactName: string;

  @Rule(RuleType.string().required().max(FieldLimit.phone).pattern(MOBILE_PHONE_PATTERN))
  phone: string;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  city?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  monthlyVolume?: string | null;

  @Rule(RuleType.string().optional().allow('', null).max(FieldLimit.industryNeed))
  industryNeed?: string | null;

  @Rule(RuleType.array().items(RuleType.object()).optional())
  devices?: Array<{ name: string; qty?: number; monthlyRent?: number }>;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  salesName?: string | null;

  @Rule(RuleType.string().allow('', null).optional().max(FieldLimit.note))
  followNote?: string | null;
}

class LeadFollowDTO {
  @Rule(RuleType.string().allow('', null).optional().max(64))
  salesName?: string | null;

  @Rule(
    RuleType.string()
      .valid('pending', 'following', 'invalid')
      .optional()
  )
  followStatus?: LeadFollowStatus;

  @Rule(RuleType.string().allow('', null).optional().max(FieldLimit.note))
  followNote?: string | null;
}

class LeadSignContractDTO {
  @Rule(RuleType.string().optional().max(64))
  salesName?: string;

  @Rule(RuleType.string().required().max(512))
  contractUrl: string;

  @Rule(RuleType.string().optional().allow('', null).max(255))
  contractKey?: string;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  contractNo?: string;

  @Rule(RuleType.string().optional().allow('', null))
  signedAt?: string;

  @Rule(RuleType.number().required().min(0))
  monthlyRent: number;

  @Rule(RuleType.number().required().min(1))
  leaseMonths: number;
}

@Controller('/v1/admin/leads', { middleware: [AuthMiddleware] })
export class LeadController {
  @Inject()
  ctx: Context;

  @Inject()
  leadService: LeadService;

  @Get('/')
  async list(
    @Query('source') source?: string,
    @Query('followStatus') followStatus?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.leadService.list({
      source,
      followStatus,
      keyword,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Get('/export')
  async exportCsv(
    @Query('source') source?: string,
    @Query('followStatus') followStatus?: string,
    @Query('keyword') keyword?: string,
    @Query('fields') fields?: string,
    @Query('mask') mask?: string
  ) {
    const csv = await this.leadService.exportCsv({
      source,
      followStatus,
      keyword,
      fields: String(fields || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      mask: mask !== '0',
    });
    const stamp = new Date().toISOString().slice(0, 10);
    this.ctx.set('Content-Type', 'text/csv; charset=utf-8');
    this.ctx.set(
      'Content-Disposition',
      `attachment; filename="leads-${stamp}.csv"`
    );
    this.ctx.body = Buffer.from(csv, 'utf8');
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    const item = await this.leadService.getById(id);
    return ok(item, this.ctx.requestId);
  }

  @Post('/')
  async create(@Body() _body: LeadCreateDTO) {
    throw new BizError(ErrorCode.FORBIDDEN, '后台不允许手工录入线索');
  }

  @Put('/:id/follow')
  async follow(@Param('id') id: string, @Body() body: LeadFollowDTO) {
    const item = await this.leadService.follow(id, body);
    return ok(item, this.ctx.requestId);
  }

  @Put('/:id/sign-contract')
  async signContract(
    @Param('id') id: string,
    @Body() body: LeadSignContractDTO
  ) {
    const item = await this.leadService.signContract(id, body);
    return ok(item, this.ctx.requestId);
  }
}
