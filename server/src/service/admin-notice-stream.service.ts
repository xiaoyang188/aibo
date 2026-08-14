import { Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { PassThrough } from 'stream';
import { randomBytes } from 'crypto';

export interface AdminNoticePayload {
  id: string;
  type: string;
  title: string;
  message: string;
  refType?: string | null;
  refId?: string | null;
  isRead: boolean;
  date: string;
  createdAt: string;
}

interface SseClient {
  id: string;
  stream: PassThrough;
  heartbeat: ReturnType<typeof setInterval>;
}

/** 后台通知 SSE 连接池（单进程内广播；多实例部署需 Redis pub/sub） */
@Provide()
@Scope(ScopeEnum.Singleton)
export class AdminNoticeStreamService {
  private clients = new Map<string, SseClient>();

  /** 单进程 SSE 连接上限，防止前端泄漏拖垮 API */
  private static MAX_CLIENTS = 64;

  register(stream: PassThrough): string {
    if (this.clients.size >= AdminNoticeStreamService.MAX_CLIENTS) {
      const oldest = this.clients.keys().next().value;
      if (oldest) this.unregister(oldest);
    }
    const id = randomBytes(8).toString('hex');
    const heartbeat = setInterval(() => {
      this.safeWrite(stream, ': ping\n\n');
    }, 25_000);
    const client: SseClient = { id, stream, heartbeat };
    this.clients.set(id, client);
    this.safeWrite(stream, `event: connected\ndata: {}\n\n`);
    stream.on('close', () => this.unregister(id));
    stream.on('error', () => this.unregister(id));
    return id;
  }

  unregister(id: string) {
    const client = this.clients.get(id);
    if (!client) return;
    clearInterval(client.heartbeat);
    this.clients.delete(id);
    try {
      client.stream.end();
    } catch {
      /* ignore */
    }
  }

  publishNotice(item: AdminNoticePayload) {
    this.broadcast('notice', item);
  }

  private broadcast(event: string, data: unknown) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const [id, client] of this.clients) {
      try {
        client.stream.write(payload);
      } catch {
        this.unregister(id);
      }
    }
  }

  private safeWrite(stream: PassThrough, chunk: string) {
    try {
      stream.write(chunk);
    } catch {
      /* ignore */
    }
  }
}
