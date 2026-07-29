import { Config, Init, Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { createPool, Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

@Provide()
@Scope(ScopeEnum.Singleton)
export class MysqlService {
  @Config('mysql')
  mysqlConfig: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };

  private pool: Pool;

  @Init()
  async init() {
    this.pool = createPool({
      host: this.mysqlConfig.host,
      port: this.mysqlConfig.port,
      user: this.mysqlConfig.user,
      password: this.mysqlConfig.password,
      database: this.mysqlConfig.database,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 10,
    });
  }

  async query<T extends RowDataPacket[]>(sql: string, params: any[] = []): Promise<T> {
    const [rows] = await this.pool.query<T>(sql, params);
    return rows;
  }

  async execute(sql: string, params: any[] = []): Promise<ResultSetHeader> {
    const [result] = await this.pool.execute<ResultSetHeader>(sql, params);
    return result;
  }

  async ping(): Promise<void> {
    await this.pool.query('SELECT 1');
  }
}
