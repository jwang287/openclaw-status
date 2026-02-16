#!/bin/bash
# OpenClaw 系统状态收集脚本
# 每分钟运行一次，将数据保存到 JSON 文件

DATA_DIR="/home/ubuntu/.openclaw/status-data"
mkdir -p "$DATA_DIR"

# 获取当前时间
TIMESTAMP=$(date -Iseconds)

# 获取 CPU 使用率
CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)
if [ -z "$CPU_USAGE" ]; then
    CPU_USAGE=0
fi

# 获取内存使用率
MEM_USAGE=$(free | grep Mem | awk '{printf "%.0f", $3/$2 * 100.0}')
if [ -z "$MEM_USAGE" ]; then
    MEM_USAGE=0
fi

# 获取磁盘使用率
DISK_USAGE=$(df -h / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ -z "$DISK_USAGE" ]; then
    DISK_USAGE=0
fi

# 获取系统运行时间
UPTIME=$(uptime -p 2>/dev/null || uptime | awk -F',' '{print $1}')

# 获取负载
LOAD_AVG=$(uptime | awk -F'load average:' '{print $2}' | awk '{print $1}' | sed 's/,//')

# 获取 OpenClaw 进程
PROCESSES=$(ps aux | grep -E 'openclaw|node' | grep -v grep | wc -l)

# 获取网络连接
CONNECTIONS=$(netstat -an 2>/dev/null | grep ESTABLISHED | wc -l || ss -s 2>/dev/null | grep estab | awk '{print $1}' || echo 0)

# 创建状态 JSON
cat > "$DATA_DIR/current.json" << EOF
{
  "timestamp": "$TIMESTAMP",
  "system": {
    "cpu": $CPU_USAGE,
    "memory": $MEM_USAGE,
    "disk": $DISK_USAGE,
    "uptime": "$UPTIME",
    "loadAvg": $LOAD_AVG
  },
  "processes": $PROCESSES,
  "network": {
    "connections": $CONNECTIONS
  }
}
EOF

# 追加到历史数据（保留最近 24 小时）
HOUR=$(date +%H)
echo "{\"time\":\"$HOUR:00\",\"cpu\":$CPU_USAGE,\"memory\":$MEM_USAGE}" >> "$DATA_DIR/history.json"

# 只保留最近 24 条记录
tail -n 24 "$DATA_DIR/history.json" > "$DATA_DIR/history.tmp"
mv "$DATA_DIR/history.tmp" "$DATA_DIR/history.json"

echo "[$TIMESTAMP] Status collected: CPU=${CPU_USAGE}% MEM=${MEM_USAGE}%"
