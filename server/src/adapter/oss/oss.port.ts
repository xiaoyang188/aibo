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
  /** Buffer 或本地临时文件路径（大视频避免二次整文件进内存） */
  upload(
    data: Buffer | string,
    options: OssUploadOptions
  ): Promise<OssUploadResult>;
  getSignedUrl(key: string, expiresSec?: number): Promise<string>;
}
