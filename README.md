# NurseHandoff-Queue — 护理交班排队论态势屏

用 M/M/c 排队论模型分析各病区护理交班等待链，输出单屏 ASCII 排队状态图，让护士长一眼判断哪个病区交班压力最大、哪个时段最拥挤。

## 项目概述

**核心功能**：
- 采集护理交班事件时间戳（接班护士到达时间、开始交班时间、交班完成时间）
- 用 M/M/c 排队论模型计算各病区：平均队长（Lq）、平均等待时长（Wq）、护士利用率（ρ）
- 输出 ASCII 态势矩阵图，红黄绿三色显示 utilization 可视化
- 支持企业微信推送告警（当某病区利用率超过阈值时自动推送）
- 提供 CLI 客户端、REST API、Web 可视化界面

**技术栈**：
- **Golang**：排队论核心引擎（`cmd/queue-engine`、`pkg/queuing`）
- **TypeScript/Node.js**：TUI 渲染、API 服务、Web 可视化（`src/`）

## 快速开始

### 前置依赖

- Go 1.21+
- Node.js 20+
- npm

### 安装

```bash
# 克隆仓库
git clone https://github.com/xxx/nurse-handoff-queue.git
cd nurse-handoff-queue

# 安装 Node.js 依赖
npm install

# 编译 Golang 引擎
go build -o bin/queue-engine ./cmd/queue-engine
```

### 使用

#### CLI 模式

```bash
# 查看帮助
./bin/queue-engine --help

# 运行分析（默认 CLI 输出）
./bin/queue-engine --input data/sample-input.json

# 输出 JSON 格式
./bin/queue-engine --input data/sample-input.json --format json --output result.json

# 干运行（不依赖外部服务）
./bin/queue-engine --input data/sample-input.json --dry-run
```

#### API 服务模式

```bash
# 启动 Golang 引擎（后台）
./bin/queue-engine &

# 启动 Node.js API 服务
npm run dev

# 调用示例
curl -X POST http://localhost:3000/api/dept-metrics \
  -H "Content-Type: application/json" \
  -d @data/sample-input.json
```

#### Web 可视化

```bash
npm run dev:web
# 访问 http://localhost:5173
```

功能：
- 首页：实时显示各病区排队态势（利用率指示灯、队长、等待时长）
- 批量导入：拖拽上传 JSON/CSV 文件
- 报表导出：CSV 导出和打印报表
- 系统设置：配置企业微信 Webhook 和查看告警历史

#### 企业微信告警推送

配置方式：

1. **通过 Web 界面配置（推荐）**：
   - 访问 http://localhost:5173/settings
   - 填入企业微信群机器人 Webhook URL
   - 设置告警阈值（建议 0.75-0.90）
   - 点击"发送测试消息"验证连接

2. **通过环境变量配置**：
   ```bash
   export WECOM_WEBHOOK_URL="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxxx"
   export WECOM_THRESHOLD_RHO=0.85
   ```

3. **通过 CLI 启用推送**：
   ```bash
   ./bin/cli.js --input data/sample-input.json --push --threshold 0.85
   ```

## 目录结构

```
nurse-handoff-queue/
├── bin/                      # 编译产物
├── cmd/                      # Golang 入口
│   └── queue-engine/         # 排队论引擎
│       └── main.go
├── pkg/                      # Golang 核心包
│   ├── models/               # 数据模型
│   │   └── models.go
│   └── queuing/              # 排队论算法
│       └── queuing.go
├── src/                      # TypeScript/Node.js
│   ├── api/                  # REST API
│   ├── tui/                  # ASCII TUI
│   ├── push/                 # 企业微信推送
│   ├── types/                # TypeScript 类型
│   ├── utils/                # 工具函数
│   ├── adapters/             # 数据适配器
│   ├── config/               # 配置加载
│   └── web/                  # React Web 界面
├── data/                     # 示例数据
├── templates/                 # HTML 报表模板
├── package.json
├── tsconfig.json
└── README.md
```

## API 文档

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/health` | GET | 健康检查 |
| `/api/calculate` | POST | 单病区排队论计算 |
| `/api/dept-metrics` | POST | 获取病区指标 |
| `/api/dept-metrics/csv` | GET | 导出 CSV |
| `/api/dept-metrics/printable` | GET | 打印报表 HTML |
| `/api/dept-metrics/report` | GET | 格式化文本报告 |
| `/api/calculate-batch` | POST | 批量计算多病区 |
| `/api/alerts/history` | GET | 告警历史 |
| `/api/alerts/history` | DELETE | 清空告警历史 |
| `/api/push/config` | POST | 配置企业微信推送 |
| `/api/push/test` | POST | 测试 Webhook 连接 |
| `/api/push/trigger` | POST | 手动触发告警推送 |

Swagger UI: http://localhost:3000/api/docs

## 配置

创建 `.env` 或 `config.json`：

```bash
# .env
PORT=3000
GOLANG_ENGINE_URL=http://localhost:8080
WECOM_WEBHOOK_URL=https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxxx
WECOM_THRESHOLD_RHO=0.85
API_KEY=your-secret-key
```

或使用 `data/config.example.json` 复制到 `config.json`。

## 数据格式

### 输入格式（DeptInput）

```json
{
  "dept_id": "ICU-3",
  "dept_name": "ICU三病区",
  "c": 2,
  "events": [
    {
      "handover_id": "H001",
      "nurse_id": "N1001",
      "arrival_time": "2024-01-15T08:00:00Z",
      "handover_start": "2024-01-15T08:02:00Z",
      "handover_end": "2024-01-15T08:05:00Z"
    }
  ]
}
```

### 输出格式（DeptMetrics）

```json
{
  "dept_id": "ICU-3",
  "dept_name": "ICU三病区",
  "lambda": 12.5,
  "mu": 15.0,
  "c": 2,
  "rho": 0.42,
  "Lq": 0.15,
  "Wq_minutes": 0.72,
  "Po": 0.35
}
```

## 部署

### Docker

```bash
# 构建镜像
docker build -t nurse-handoff-queue:latest .

# 使用 docker-compose 启动（推荐）
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f api-server

# 停止服务
docker-compose down
```

### Kubernetes

```bash
# 应用所有 K8s 资源
kubectl apply -f k8s/

# 查看 Pod 状态
kubectl get pods -l app=nurse-handoff

# 查看服务
kubectl get svc

# 转发端口进行测试
kubectl port-forward svc/api-server-service 3000:3000
```

#### 前置条件

- Kubernetes 1.20+
- kubectl 配置正确
- 可选：Ingress Controller（如 nginx）

## CI/CD

本项目使用 GitHub Actions 进行持续集成和部署。

### 功能

- 自动运行 Lint、TypeScript 类型检查、单元测试
- 自动构建 Node.js 和 Golang 组件
- 自动构建 Docker 镜像
- Docker Compose 环境验证

### 触发条件

- push 到 main/master 分支
- pull request 到 main/master 分支

### API 认证

部分 API 端点需要 API Key 认证（除了 `/api/health`）。配置方式：

```bash
# 在 .env 中设置
API_KEY=your-secret-api-key-here
```

请求时添加 Header：
```
X-API-Key: your-secret-api-key-here
```

## 开发

```bash
# Lint
npm run lint

# Format
npm run format

# Test
npm test

# Go vet
go vet ./...
```

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |