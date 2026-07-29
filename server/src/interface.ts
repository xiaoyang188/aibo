/**
 * @description UserConfig typed definition for Midway Config
 */
declare module '@midwayjs/core' {
  interface MidwayConfig {
    mysql?: {
      host: string;
      port: number;
      user: string;
      password: string;
      database: string;
    };
    redis?: {
      host: string;
      port: number;
      password?: string;
      db: number;
    };
    oss?: {
      mode: string;
      maxMb: number;
      localRoot: string;
      envPrefix: string;
    };
  }
}

declare module '@midwayjs/koa' {
  interface Context {
    requestId: string;
    user?: {
      userId: string;
      type: 'mp' | 'admin';
      role?: string;
    };
  }
}

export {};
