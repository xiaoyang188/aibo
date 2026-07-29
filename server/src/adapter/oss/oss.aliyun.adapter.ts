import { Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { OssPort, OssUploadOptions, OssUploadResult } from './oss.port';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

/** OSS_MODE=prod：奠基期占位，配置 AK 后可再接 ali-oss */
@Provide()
@Scope(ScopeEnum.Singleton)
export class OssAliyunAdapter implements OssPort {
  async upload(_buffer: Buffer, _options: OssUploadOptions): Promise<OssUploadResult> {
    throw new BizError(
      ErrorCode.OSS_UNAVAILABLE,
      '阿里云 OSS 尚未接入，请使用 OSS_MODE=test'
    );
  }

  async getSignedUrl(_key: string, _expiresSec?: number): Promise<string> {
    throw new BizError(ErrorCode.OSS_UNAVAILABLE, '阿里云 OSS 尚未接入');
  }
}
