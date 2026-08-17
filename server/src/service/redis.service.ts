import { Config, Init, Provide, Scope, ScopeEnum, Destroy } from '@midwayjs/core';
import Redis from 'ioredis';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

@Provide()
@Scope(ScopeEnum.Singleton)
export class RedisService {
  @Config('redis')
  redisConfig: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };

  client: Redis;

  @Init()
  async init() {
    this.client = new Redis({
      host: this.redisConfig.host,
      port: this.redisConfig.port,
      password: this.redisConfig.password || undefined,
      db: this.redisConfig.db,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 3000,
      commandTimeout: 3000,
      enableOfflineQueue: false,
    });
    await this.client.connect();
  }

  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(JSON.stringify({ level: 'error', msg: 'redis error', error: msg }));
      throw new BizError(ErrorCode.UNAVAILABLE, '缓存服务暂时不可用，请稍后重试');
    }
  }

  @Destroy()
  async destroy() {
    if (this.client) {
      this.client.disconnect();
    }
  }

  async ping(): Promise<string> {
    return this.run(() => this.client.ping());
  }

  async get(key: string): Promise<string | null> {
    return this.run(() => this.client.get(key));
  }

  async setex(key: string, ttlSec: number, value: string): Promise<void> {
    await this.run(() => this.client.setex(key, ttlSec, value));
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length) await this.run(() => this.client.del(...keys));
  }

  async incr(key: string): Promise<number> {
    return this.run(() => this.client.incr(key));
  }

  async expire(key: string, ttlSec: number): Promise<void> {
    await this.run(() => this.client.expire(key, ttlSec));
  }

  async exists(key: string): Promise<boolean> {
    return this.run(async () => (await this.client.exists(key)) === 1);
  }
}
