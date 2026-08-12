import type { RequestClient } from '../request-client';
import type { RequestClientConfig } from '../types';

import { isUndefined } from '@vben/utils';

class FileUploader {
  private client: RequestClient;

  constructor(client: RequestClient) {
    this.client = client;
  }

  public async upload<T = any>(
    url: string,
    data: Record<string, any> & { file: Blob | File },
    config?: RequestClientConfig,
  ): Promise<T> {
    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          !isUndefined(item) && formData.append(`${key}[${index}]`, item);
        });
      } else if (
        key === 'file' &&
        value &&
        typeof value === 'object' &&
        typeof (value as File).name === 'string'
      ) {
        const file = value as File;
        formData.append(key, file, file.name || 'upload.bin');
      } else {
        !isUndefined(value) && formData.append(key, value);
      }
    });

    const finalConfig: RequestClientConfig = {
      ...config,
      headers: {
        // 不要写死 multipart/form-data，否则缺少 boundary，大文件易 Network Error
        ...config?.headers,
      },
    };

    // 让浏览器自动带 boundary
    if (finalConfig.headers) {
      delete (finalConfig.headers as any)['Content-Type'];
      delete (finalConfig.headers as any)['content-type'];
    }

    return this.client.post(url, formData, finalConfig);
  }
}

export { FileUploader };
