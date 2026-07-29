import { Config, Provide } from '@midwayjs/core';
import { createConnection } from 'mysql2/promise';
import Redis from 'ioredis';

export type CheckResult =
  | { status: 'ok'; latencyMs: number }
  | { status: 'fail'; error: string; latencyMs: number };

@Provide()
export class HealthService {
  @Config('mysql')
  mysqlConfig: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };

  @Config('redis')
  redisConfig: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };

  async checkMysql(): Promise<CheckResult> {
    const start = Date.now();
    let conn;
    try {
      conn = await createConnection({
        host: this.mysqlConfig.host,
        port: this.mysqlConfig.port,
        user: this.mysqlConfig.user,
        password: this.mysqlConfig.password,
        database: this.mysqlConfig.database,
        connectTimeout: 3000,
      });
      await conn.query('SELECT 1');
      return { status: 'ok', latencyMs: Date.now() - start };
    } catch (err) {
      return {
        status: 'fail',
        error: err instanceof Error ? err.message : String(err),
        latencyMs: Date.now() - start,
      };
    } finally {
      if (conn) await conn.end().catch(() => undefined);
    }
  }

  async checkRedis(): Promise<CheckResult> {
    const start = Date.now();
    const client = new Redis({
      host: this.redisConfig.host,
      port: this.redisConfig.port,
      password: this.redisConfig.password || undefined,
      db: this.redisConfig.db,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    });
    try {
      await client.connect();
      const pong = await client.ping();
      if (pong !== 'PONG') {
        return {
          status: 'fail',
          error: `unexpected ping: ${pong}`,
          latencyMs: Date.now() - start,
        };
      }
      return { status: 'ok', latencyMs: Date.now() - start };
    } catch (err) {
      return {
        status: 'fail',
        error: err instanceof Error ? err.message : String(err),
        latencyMs: Date.now() - start,
      };
    } finally {
      client.disconnect();
    }
  }
}
