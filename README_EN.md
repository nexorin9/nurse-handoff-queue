# NurseHandoff-Queue — Nursing Handoff Queuing Theory Status Screen

Using the M/M/c queuing theory model to analyze nursing handoff wait chains across different hospital wards, outputting a single-screen ASCII queue status view that allows head nurses to instantly identify which wards have the highest handoff pressure and which time periods are most congested.

## Project Overview

**Core Features**:
- Collect nursing handoff event timestamps (arrival time of oncoming nurse, handoff start time, handoff completion time)
- Calculate ward-level metrics using M/M/c queuing theory: average queue length (Lq), average wait time (Wq), nurse utilization rate (ρ)
- Output ASCII status matrix with red/yellow/green color coding for utilization visualization
- Support WeChat Work alert push notifications (automatically push when ward utilization exceeds threshold)
- Provide CLI client, REST API, and Web visualization interface

**Tech Stack**:
- **Golang**: Queuing theory core engine (`cmd/queue-engine`, `pkg/queuing`)
- **TypeScript/Node.js**: TUI rendering, API service, Web visualization (`src/`)

## Quick Start

### Prerequisites

- Go 1.21+
- Node.js 20+
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/xxx/nurse-handoff-queue.git
cd nurse-handoff-queue

# Install Node.js dependencies
npm install

# Build Golang engine
go build -o bin/queue-engine ./cmd/queue-engine
```

### Usage

#### CLI Mode

```bash
# View help
./bin/queue-engine --help

# Run analysis (default CLI output)
./bin/queue-engine --input data/sample-input.json

# Output JSON format
./bin/queue-engine --input data/sample-input.json --format json --output result.json

# Dry run (no external service dependency)
./bin/queue-engine --input data/sample-input.json --dry-run
```

#### API Service Mode

```bash
# Start Golang engine (background)
./bin/queue-engine &

# Start Node.js API service
npm run dev

# Example API call
curl -X POST http://localhost:3000/api/dept-metrics \
  -H "Content-Type: application/json" \
  -d @data/sample-input.json
```

#### Web Visualization

```bash
npm run dev:web
# Visit http://localhost:5173
```

Features:
- Home: Real-time display of queue status for all wards (utilization indicator, queue length, wait time)
- Batch Import: Drag-and-drop upload of JSON/CSV files
- Report Export: CSV export and print report
- System Settings: Configure WeChat Work webhook and view alert history

#### WeChat Work Alert Push

Configuration methods:

1. **Configure via Web Interface (Recommended)**:
   - Visit http://localhost:5173/settings
   - Enter WeChat Work group bot Webhook URL
   - Set alert threshold (recommended 0.75-0.90)
   - Click "Send Test Message" to verify connection

2. **Configure via Environment Variables**:
   ```bash
   export WECOM_WEBHOOK_URL="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxxx"
   export WECOM_THRESHOLD_RHO=0.85
   ```

3. **Enable Push via CLI**:
   ```bash
   ./bin/cli.js --input data/sample-input.json --push --threshold 0.85
   ```

## Directory Structure

```
nurse-handoff-queue/
├── bin/                      # Compiled binaries
├── cmd/                      # Golang entry point
│   └── queue-engine/         # Queuing theory engine
│       └── main.go
├── pkg/                      # Golang core packages
│   ├── models/               # Data models
│   │   └── models.go
│   └── queuing/              # Queuing theory algorithms
│       └── queuing.go
├── src/                      # TypeScript/Node.js
│   ├── api/                  # REST API
│   ├── tui/                  # ASCII TUI
│   ├── push/                 # WeChat Work push
│   ├── types/                # TypeScript types
│   ├── utils/                # Utilities
│   ├── adapters/             # Data adapters
│   ├── config/               # Config loading
│   └── web/                  # React Web interface
├── data/                     # Sample data
├── templates/                 # HTML report templates
├── package.json
├── tsconfig.json
└── README.md
```

## API Documentation

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/calculate` | POST | Single ward queuing calculation |
| `/api/dept-metrics` | POST | Get ward metrics |
| `/api/dept-metrics/csv` | GET | Export CSV |
| `/api/dept-metrics/printable` | GET | Printable HTML report |
| `/api/dept-metrics/report` | GET | Formatted text report |
| `/api/calculate-batch` | POST | Batch calculate multiple wards |
| `/api/alerts/history` | GET | Alert history |
| `/api/alerts/history` | DELETE | Clear alert history |
| `/api/push/config` | POST | Configure WeChat Work push |
| `/api/push/test` | POST | Test Webhook connection |
| `/api/push/trigger` | POST | Manually trigger alert push |

Swagger UI: http://localhost:3000/api/docs

## Configuration

Create `.env` or `config.json`:

```bash
# .env
PORT=3000
GOLANG_ENGINE_URL=http://localhost:8080
WECOM_WEBHOOK_URL=https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxxx
WECOM_THRESHOLD_RHO=0.85
API_KEY=your-secret-key
```

Or copy `data/config.example.json` to `config.json`.

## Data Format

### Input Format (DeptInput)

```json
{
  "dept_id": "ICU-3",
  "dept_name": "ICU Ward 3",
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

### Output Format (DeptMetrics)

```json
{
  "dept_id": "ICU-3",
  "dept_name": "ICU Ward 3",
  "lambda": 12.5,
  "mu": 15.0,
  "c": 2,
  "rho": 0.42,
  "Lq": 0.15,
  "Wq_minutes": 0.72,
  "Po": 0.35
}
```

## Deployment

### Docker

```bash
# Build image
docker build -t nurse-handoff-queue:latest .

# Start with docker-compose (recommended)
docker-compose up -d

# View service status
docker-compose ps

# View logs
docker-compose logs -f api-server

# Stop services
docker-compose down
```

### Kubernetes

```bash
# Apply all K8s resources
kubectl apply -f k8s/

# View pod status
kubectl get pods -l app=nurse-handoff

# View services
kubectl get svc

# Port forward for testing
kubectl port-forward svc/api-server-service 3000:3000
```

#### Prerequisites

- Kubernetes 1.20+
- kubectl configured correctly
- Optional: Ingress Controller (e.g., nginx)

## CI/CD

This project uses GitHub Actions for continuous integration and deployment.

### Features

- Automatically run Lint, TypeScript type check, and unit tests
- Automatically build Node.js and Golang components
- Automatically build Docker images
- Docker Compose environment verification

### Triggers

- Push to main/master branch
- Pull request to main/master branch

### API Authentication

Some API endpoints require API Key authentication (except `/api/health`). Configuration:

```bash
# Set in .env
API_KEY=your-secret-api-key-here
```

Add header to requests:
```
X-API-Key: your-secret-api-key-here
```

## Development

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

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
