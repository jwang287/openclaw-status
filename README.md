# OpenClaw Status Dashboard

OpenClaw 系统状态监控面板，实时显示系统运行状态、性能指标和日志。

## 🌐 在线访问

- **状态面板**: https://9c6ce8f9.openclaw-status.pages.dev
- **API 地址**: https://openclaw-status-api.jwang287.workers.dev

## 📁 项目结构

```
openclaw-status/
├── .github/workflows/
│   └── deploy-status.yml    # GitHub Actions CI/CD
├── src/
│   ├── App.tsx              # 主应用组件
│   ├── main.tsx             # 入口文件
│   └── index.css            # 样式
├── status-collector.sh      # 数据收集脚本
├── package.json
└── README.md

openclaw-status-api/
├── src/
│   └── index.ts             # Workers API
├── wrangler.toml            # Workers 配置
└── package.json
```

## 🚀 快速开始

### 1. 服务器数据收集

在你的 OpenClaw 服务器上运行：

```bash
# 创建目录
mkdir -p ~/.openclaw

# 复制数据收集脚本
cp status-collector.sh ~/.openclaw/
chmod +x ~/.openclaw/status-collector.sh

# 添加定时任务
crontab -e
```

添加以下行：
```
*/5 * * * * /home/ubuntu/.openclaw/status-collector.sh >> ~/.openclaw/collector.log 2>&1
```

### 2. GitHub Actions 配置

在 GitHub 仓库设置中添加 Secrets：

| Secret | 说明 | 获取方式 |
|--------|------|----------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token | https://dash.cloudflare.com/profile/api-tokens |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID | Cloudflare Dashboard 首页右侧 |
| `STATUS_API_URL` | API 地址 | `https://openclaw-status-api.jwang287.workers.dev` |

获取 API Token 步骤：
1. 访问 https://dash.cloudflare.com/profile/api-tokens
2. 点击 "Create Token"
3. 使用 "Custom token" 模板
4. 权限设置：
   - Account: Read
   - Workers Scripts: Edit
   - Cloudflare Pages: Edit
   - R2: Edit

### 3. 自动部署

推送代码到 main 分支即可自动部署：

```bash
git add .
git commit -m "Update status dashboard"
git push origin main
```

GitHub Actions 将自动：
- 构建并部署前端到 Cloudflare Pages
- 部署 API 到 Cloudflare Workers

## 📊 功能特性

- ✅ **实时监控** - CPU、内存、磁盘、网络
- ✅ **性能图表** - 24小时历史趋势
- ✅ **服务状态** - Gateway、WebSocket、Session Manager
- ✅ **系统日志** - 实时日志流
- ✅ **自动刷新** - 每30秒更新数据
- ✅ **响应式设计** - 支持桌面和移动端

## 🔧 API 端点

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| GET | `/api/status` | 获取当前状态 |
| GET | `/api/history` | 获取历史数据 |
| POST | `/api/push` | 推送服务器数据 |

## 📈 数据流

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  OpenClaw 服务器 │────▶│  Cloudflare API  │────▶│  状态面板       │
│  (数据收集脚本)  │     │  (Workers + R2)  │     │  (Pages)        │
└─────────────────┘     └──────────────────┘     └─────────────────┘
       │                        │                        │
       │                        │                        │
   每5分钟推送              R2 存储数据             每30秒拉取
```

## 🛠️ 本地开发

### 前端

```bash
cd openclaw-status
npm install
npm run dev
```

### API

```bash
cd openclaw-status-api
npm install -g wrangler
npx wrangler dev
```

## 📝 配置说明

### 修改 API URL

编辑 `src/App.tsx`：

```typescript
const API_URL = 'https://your-api.workers.dev';
```

### 修改监控频率

编辑 `src/App.tsx`：

```typescript
// 数据刷新间隔（毫秒）
const REFRESH_INTERVAL = 30000; // 30秒
```

### 修改数据收集频率

编辑服务器上的 `status-collector.sh`：

```bash
# cron 表达式，每5分钟
*/5 * * * *
```

## 🔒 安全说明

- API 设置了 CORS，只允许特定域名访问
- R2 存储桶数据私有，通过 Worker 代理访问
- 敏感信息通过 GitHub Secrets 管理

## 🐛 故障排除

### 面板显示 "无法连接到 API"

1. 检查 API URL 是否正确
2. 检查 Worker 是否部署成功
3. 查看浏览器控制台网络请求

### 没有实时数据

1. 检查服务器上的数据收集脚本是否运行
2. 查看 `~/.openclaw/collector.log` 日志
3. 手动运行脚本测试：`~/.openclaw/status-collector.sh`

### GitHub Actions 部署失败

1. 检查 Secrets 是否正确配置
2. 检查 API Token 权限是否足够
3. 查看 Actions 日志详情

## 📄 License

MIT
