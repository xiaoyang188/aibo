export interface OssUploadOptions {
  category: string;
  mime: string;
  ext: string;
}

export interface OssUploadResult {
  key: string;
  /** 可访问的签名 URL（本地为带 sign 的下载地址） */
  url: string;
}

export interface OssPort {
  upload(buffer: Buffer, options: OssUploadOptions): Promise<OssUploadResult>;
  getSignedUrl(key: string, expiresSec?: number): Promise<string>;
}
