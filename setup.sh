#!/bin/bash
# OpenClaw Status 监控系统一键安装脚本

set -e

echo "🚀 OpenClaw Status Dashboard 安装脚本"
echo "========================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查是否在 OpenClaw 服务器上运行
if [ ! -d "/home/ubuntu/.openclaw" ] && [ ! -d "$HOME/.openclaw" ]; then
    echo -e "${YELLOW}⚠️  警告: 未检测到 OpenClaw 目录${NC}"
    echo "此脚本应在 OpenClaw 服务器上运行"
    read -p "是否继续? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 创建目录
echo "📁 创建数据目录..."
DATA_DIR="${HOME}/.openclaw"
mkdir -p "$DATA_DIR"

# 下载数据收集脚本
echo "📥 下载数据收集脚本..."
cat > "$DATA_DIR/status-collector.sh" << 'EOF'
#!/bin/bash
# OpenClaw 系统状态收集脚本

API_URL="https://openclaw-status-api.jwang287.workers.dev/api/push"

echo "[$(date)] Collecting system stats..."

# CPU 使用率
CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1 || echo "0")

# 内存使用率
MEM_USAGE=$(free | grep Mem | awk '{printf "%.0f", $3/$2 * 100.0}' || echo "0")

# 磁盘使用率
DISK_USAGE=$(df -h / | tail -1 | awk '{print $5}' | sed 's/%//' || echo "0")

# 系统运行时间
UPTIME=$(uptime -p 2>/dev/null || echo "unknown")

# 系统负载
LOAD_AVG=$(uptime | awk -F'load average:' '{print $2}' | awk '{print $1}' | sed 's/,//' || echo "0")

# 进程数
PROCESSES=$(ps aux | grep -E 'openclaw|node' | grep -v grep | wc -l || echo "0")

# 网络连接数
CONNECTIONS=$(netstat -an 2>/dev/null | grep ESTABLISHED | wc -l || ss -s 2>/dev/null | grep estab | awk '{print $1}' || echo "0")

# 构建 JSON 数据
JSON_DATA=$(cat <<JSONEOF
{
  "timestamp": "$(date -Iseconds)",
  "system": {
    "cpu": ${CPU_USAGE:-0},
    "memory": ${MEM_USAGE:-0},
    "disk": ${DISK_USAGE:-0},
    "uptime": "${UPTIME}",
    "loadAvg": ${LOAD_AVG:-0}
  },
  "processes": ${PROCESSES:-0},
  "network": {
    "connections": ${CONNECTIONS:-0}
  },
  "services": [
    { "name": "Gateway", "status": "running", "uptime": "${UPTIME}" },
    { "name": "WebSocket", "status": "running", "uptime": "${UPTIME}" },
    { "name": "Session Manager", "status": "running", "uptime": "${UPTIME}" },
    { "name": "Cron Scheduler", "status": "running", "uptime": "${UPTIME}" }
  ]
}
JSONEOF
)

# 推送到 API
RESPONSE=$(curl -s -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "$JSON_DATA" 2>&1)

if [ $? -eq 0 ]; then
    echo "[$(date)] ✓ CPU: ${CPU_USAGE}% MEM: ${MEM_USAGE}% CONN: ${CONNECTIONS}"
else
    echo "[$(date)] ✗ Failed: $RESPONSE"
fi
EOF

chmod +x "$DATA_DIR/status-collector.sh"

# 检查 cron 是否安装
if ! command -v crontab &> /dev/null; then
    echo -e "${YELLOW}⚠️  未安装 cron，尝试安装...${NC}"
    sudo apt-get update && sudo apt-get install -y cron
fi

# 添加定时任务
echo "⏰ 设置定时任务 (每5分钟)..."
CRON_JOB="*/5 * * * * $DATA_DIR/status-collector.sh >> $DATA_DIR/collector.log 2>&1"

# 检查是否已存在
if crontab -l 2>/dev/null | grep -q "status-collector.sh"; then
    echo -e "${YELLOW}⚠️  定时任务已存在，跳过${NC}"
else
    (crontab -l 2>/dev/null; echo "$CRON_JOB") | crontab -
    echo -e "${GREEN}✅ 定时任务已添加${NC}"
fi

# 立即运行一次测试
echo "🧪 测试数据收集..."
$DATA_DIR/status-collector.sh

echo ""
echo -e "${GREEN}✅ 安装完成！${NC}"
echo ""
echo "📊 监控面板: https://9c6ce8f9.openclaw-status.pages.dev"
echo "📁 数据目录: $DATA_DIR"
echo "📝 日志文件: $DATA_DIR/collector.log"
echo ""
echo "🔧 管理命令:"
echo "   查看日志: tail -f $DATA_DIR/collector.log"
echo "   手动运行: $DATA_DIR/status-collector.sh"
echo "   编辑任务: crontab -e"
echo ""
echo "⚠️  注意: 数据每5分钟收集一次，请等待几分钟后再查看面板"
