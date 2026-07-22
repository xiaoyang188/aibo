/**
 * PM2 配置模板 — 复制到 server/ 或宝塔项目目录后按环境修改
 * 启动：pm2 start ecosystem.config.cjs --env production
 */
module.exports = {
  apps: [
    {
      name: 'aibo-api',
      cwd: './server',
      script: 'bootstrap.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'development',
        MIDWAY_SERVER_PORT: 7001,
      },
      env_production: {
        NODE_ENV: 'production',
        MIDWAY_SERVER_PORT: 7001,
      },
    },
  ],
};
