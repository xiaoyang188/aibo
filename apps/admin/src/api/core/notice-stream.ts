import type { AdminNoticeItem } from './notice';

function parseSseBlock(
  block: string,
  onEvent: (event: string, data: string) => void,
) {
  const lines = block.split('\n');
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of lines) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  if (dataLines.length) {
    onEvent(event, dataLines.join('\n'));
  }
}

export interface AdminNoticeStreamOptions {
  apiBase: string;
  token: string;
  onNotice: (item: AdminNoticeItem) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
  signal?: AbortSignal;
}

/** 后台通知 SSE（fetch + ReadableStream，支持 Authorization） */
export function connectAdminNoticeStream(
  options: AdminNoticeStreamOptions,
): () => void {
  let stopped = false;
  let retryMs = 1000;

  const stop = () => {
    stopped = true;
  };

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });

  const run = async () => {
    while (!stopped) {
      if (options.signal?.aborted) break;
      try {
        const url = `${options.apiBase.replace(/\/$/, '')}/v1/admin/notices/stream`;
        const resp = await fetch(url, {
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${options.token}`,
          },
          signal: options.signal,
        });
        if (!resp.ok || !resp.body) {
          throw new Error(`SSE ${resp.status}`);
        }

        retryMs = 1000;
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!stopped) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() || '';
          for (const block of chunks) {
            parseSseBlock(block, (event, data) => {
              if (event === 'connected') {
                options.onConnected?.();
                return;
              }
              if (event !== 'notice') return;
              try {
                const item = JSON.parse(data) as AdminNoticeItem;
                options.onNotice(item);
              } catch {
                /* ignore malformed payload */
              }
            });
          }
        }
      } catch {
        if (stopped || options.signal?.aborted) break;
        options.onDisconnected?.();
      }

      if (stopped || options.signal?.aborted) break;
      await sleep(Math.min(retryMs, 15_000));
      retryMs = Math.min(retryMs * 2, 15_000);
    }
  };

  void run();
  return stop;
}
