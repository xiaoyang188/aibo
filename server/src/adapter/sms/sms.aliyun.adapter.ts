import { Provide, Scope, ScopeEnum, Init } from '@midwayjs/core';
import { SmsPort } from './sms.port';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

// CommonJS 默认导出
// eslint-disable-next-line @typescript-eslint/no-require-imports
const RPCClient = require('@alicloud/pop-core');

function requireEnv(keys: string[]) {
  const missing = keys.filter((k) => !String(process.env[k] || '').trim());
  if (missing.length) {
    throw new Error(
      `SMS_MODE=prod 缺少环境变量: ${missing.join(', ')}（见 server/.env.example）`
    );
  }
}

/** SMS_MODE=prod：阿里云 Dysmsapi SendSms */
@Provide()
@Scope(ScopeEnum.Singleton)
export class SmsAliyunAdapter implements SmsPort {
  private client: any = null;
  private signName = '';
  private templateCode = '';

  @Init()
  async init() {
    if ((process.env.SMS_MODE || 'test') !== 'prod') return;
    requireEnv([
      'ALIYUN_ACCESS_KEY_ID',
      'ALIYUN_ACCESS_KEY_SECRET',
      'SMS_SIGN_NAME',
      'SMS_TEMPLATE_CODE',
    ]);
    this.signName = process.env.SMS_SIGN_NAME!.trim();
    this.templateCode = process.env.SMS_TEMPLATE_CODE!.trim();
    this.client = new RPCClient({
      accessKeyId: process.env.ALIYUN_ACCESS_KEY_ID!.trim(),
      accessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET!.trim(),
      endpoint: 'https://dysmsapi.aliyuncs.com',
      apiVersion: '2017-05-25',
    });
  }

  async sendVerificationCode(
    phone: string,
    code: string,
    _scene: string
  ): Promise<void> {
    if (!this.client) {
      throw new BizError(
        ErrorCode.SMS_UNAVAILABLE,
        '阿里云短信未初始化，请检查 SMS_MODE=prod 与密钥配置'
      );
    }
    try {
      const res: any = await this.client.request(
        'SendSms',
        {
          PhoneNumbers: phone,
          SignName: this.signName,
          TemplateCode: this.templateCode,
          TemplateParam: JSON.stringify({ code }),
        },
        { method: 'POST' }
      );
      if (res?.Code && String(res.Code) !== 'OK') {
        console.error(
          JSON.stringify({
            level: 'error',
            msg: 'aliyun sms failed',
            code: res.Code,
            message: res.Message,
          })
        );
        throw new BizError(ErrorCode.SMS_UNAVAILABLE);
      }
    } catch (e) {
      if (e instanceof BizError) throw e;
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'aliyun sms exception',
          error: e instanceof Error ? e.message : String(e),
        })
      );
      throw new BizError(ErrorCode.SMS_UNAVAILABLE);
    }
  }
}
