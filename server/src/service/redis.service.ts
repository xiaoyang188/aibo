import { Config, Init, Provide, Scope, ScopeEnum, Destroy } from '@midwayjs/core';
import Redis from 'ioredis';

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
    });
    await this.client.connect();
  }

  @Destroy()
  async destroy() {
    if (this.client) {
      this.client.disconnect();
    }
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async setex(key: string, ttlSec: number, value: string): Promise<void> {
    await this.client.setex(key, ttlSec, value);
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length) await this.client.del(...keys);
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async expire(key: string, ttlSec: number): Promise<void> {
    await this.client.expire(key, ttlSec);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }
}
