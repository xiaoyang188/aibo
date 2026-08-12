import { defineConfig } from '@vben/vite-config';

export default defineConfig(async () => {
  return {
    application: {},
    vite: {
      server: {
        port: 5173,
        proxy: {
          '/api': {
            changeOrigin: true,
            // 富文本视频等大文件上传，避免代理过早断开导致 Network Error
            timeout: 600_000,
            proxyTimeout: 600_000,
            rewrite: (path) => path.replace(/^\/api/, ''),
            target: 'http://127.0.0.1:7001',
            ws: true,
          },
        },
      },
    },
  };
});
