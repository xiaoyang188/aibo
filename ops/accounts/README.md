# 三方账号台账

记录阿里云、微信、域名等**账号归属与配置项**，便于团队交接与环境核对。

## 安全规则

1. **密钥、AppSecret、AccessKey 禁止提交 Git**
2. 可提交：`checklist.md`（核对项）、`registry.template.md`（无密钥模板）
3. 真实台账放 `local/` 目录（已加入 `.gitignore`）

## 建议本地文件结构

```text
ops/accounts/
├── checklist.md              # 可提交：开通/审核核对项
├── registry.template.md      # 可提交：台账模板（无密钥）
└── local/
    ├── registry.md           # 本地：账号 ID、负责人、备注
    └── credentials.env       # 本地：密钥（绝不提交）
```

## 关联规范

- 环境变量清单 → [`docs/platform-foundation/references/env-variables.md`](../../docs/platform-foundation/references/env-variables.md)
- 三方集成边界 → [`docs/platform-foundation/04-third-party.md`](../../docs/platform-foundation/04-third-party.md)
