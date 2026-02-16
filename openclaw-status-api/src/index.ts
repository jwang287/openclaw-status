// OpenClaw Status API
// Worker 提供系统状态数据接口

export interface Env {
  STATUS_DATA: R2Bucket;
  CACHE: KVNamespace;
}

// CORS 头
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

// 生成响应
function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    
    // CORS 预检
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }
    
    // 健康检查
    if (path === '/health') {
      return jsonResponse({
        status: 'ok',
        service: 'OpenClaw Status API',
        timestamp: new Date().toISOString()
      });
    }
    
    // 获取当前状态
    if (path === '/api/status') {
      try {
        // 尝试从 R2 读取最新状态
        const object = await env.STATUS_DATA.get('current.json');
        
        if (object) {
          const data = await object.json();
          return jsonResponse(data);
        }
        
        // 如果没有数据，返回模拟数据
        return jsonResponse({
          timestamp: new Date().toISOString(),
          system: {
            cpu: 25.5,
            memory: 42.0,
            disk: 35,
            uptime: '3 days, 12 hours',
            loadAvg: 0.45
          },
          processes: 8,
          network: {
            connections: 24
          },
          services: [
            { name: 'Gateway', status: 'running', uptime: '3d 12h' },
            { name: 'WebSocket', status: 'running', uptime: '3d 12h' },
            { name: 'Session Manager', status: 'running', uptime: '3d 12h' },
            { name: 'Cron Scheduler', status: 'running', uptime: '3d 12h' }
          ]
        });
      } catch (e) {
        console.error('Error reading status:', e);
        return jsonResponse({ error: 'Failed to read status' }, 500);
      }
    }
    
    // 获取历史数据
    if (path === '/api/history') {
      try {
        const object = await env.STATUS_DATA.get('history.json');
        
        if (object) {
          const data = await object.text();
          const lines = data.trim().split('\n');
          const history = lines.map(line => JSON.parse(line));
          return jsonResponse({ data: history });
        }
        
        // 返回模拟历史数据
        const mockData = [];
        for (let i = 23; i >= 0; i--) {
          const hour = (new Date().getHours() - i + 24) % 24;
          mockData.push({
            time: `${hour}:00`,
            cpu: Math.floor(Math.random() * 30) + 20,
            memory: Math.floor(Math.random() * 20) + 40
          });
        }
        return jsonResponse({ data: mockData });
      } catch (e) {
        return jsonResponse({ error: 'Failed to read history' }, 500);
      }
    }
    
    // 接收数据推送（用于数据收集脚本上传）
    if (path === '/api/push' && request.method === 'POST') {
      try {
        const data = await request.json();
        
        // 保存到 R2
        await env.STATUS_DATA.put('current.json', JSON.stringify(data), {
          httpMetadata: { contentType: 'application/json' }
        });
        
        // 同时追加到历史
        const historyEntry = {
          time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
          cpu: data.system.cpu,
          memory: data.system.memory
        };
        
        // 读取现有历史
        const existing = await env.STATUS_DATA.get('history.json');
        let history = [];
        if (existing) {
          const text = await existing.text();
          history = text.trim().split('\n').map(l => JSON.parse(l));
        }
        
        // 添加新记录，保持最多 24 条
        history.push(historyEntry);
        if (history.length > 24) {
          history = history.slice(-24);
        }
        
        await env.STATUS_DATA.put('history.json', history.map(h => JSON.stringify(h)).join('\n'));
        
        return jsonResponse({ success: true });
      } catch (e) {
        console.error('Push error:', e);
        return jsonResponse({ error: 'Failed to save data' }, 500);
      }
    }
    
    return jsonResponse({ error: 'Not found' }, 404);
  }
};
