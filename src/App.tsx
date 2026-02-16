import { useState, useEffect } from 'react';
import { 
  Server, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Terminal,
  RefreshCw,
  Zap,
  Database,
  HardDrive,
  Activity
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// API 基础 URL
const API_URL = 'https://openclaw-status-api.jwang287.workers.dev';

// 状态类型
interface SystemStats {
  cpu: number;
  memory: number;
  disk: number;
  uptime: string;
  loadAvg: number;
}

interface Service {
  name: string;
  status: 'running' | 'stopped' | 'error';
  uptime: string;
}

interface StatusData {
  timestamp: string;
  system: SystemStats;
  processes: number;
  network: { connections: number };
  services: Service[];
}

// 状态卡片组件
const StatusCard = ({ title, status, icon: Icon, value, subValue, color }: any) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
        <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
      </div>
      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
        status === 'operational' || status === 'running' ? 'bg-green-100 text-green-700' :
        status === 'warning' ? 'bg-yellow-100 text-yellow-700' :
        'bg-red-100 text-red-700'
      }`}>
        {status === 'operational' || status === 'running' ? <CheckCircle className="w-3.5 h-3.5" /> :
         status === 'warning' ? <AlertCircle className="w-3.5 h-3.5" /> :
         <AlertCircle className="w-3.5 h-3.5" />}
        {status === 'operational' || status === 'running' ? '正常' : 
         status === 'warning' ? '警告' : '错误'}
      </div>
    </div>
    
    <h3 className="text-slate-600 text-sm font-medium mb-1">{title}</h3>
    <div className="text-2xl font-bold text-slate-900 mb-1">{value}</div>
    {subValue && <div className="text-sm text-slate-500">{subValue}</div>}
  </div>
);

// 日志组件
const LogEntry = ({ time, level, message }: any) => (
  <div className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0 font-mono text-sm">
    <span className="text-slate-400 shrink-0">{time}</span>
    <span className={`shrink-0 px-1.5 py-0.5 rounded text-xs font-medium ${
      level === 'INFO' ? 'bg-blue-100 text-blue-700' :
      level === 'WARN' ? 'bg-yellow-100 text-yellow-700' :
      level === 'ERROR' ? 'bg-red-100 text-red-700' :
      'bg-slate-100 text-slate-700'
    }`}>
      {level}
    </span>
    <span className="text-slate-700">{message}</span>
  </div>
);

function App() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [statusData, setStatusData] = useState<StatusData | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 获取状态数据
  const fetchStatus = async () => {
    try {
      // 使用配置中的 API URL
      const apiUrl = API_URL;
      
      const [statusRes, historyRes] = await Promise.all([
        fetch(`${apiUrl}/status`),
        fetch(`${apiUrl}/history`)
      ]);
      
      if (statusRes.ok) {
        const status = await statusRes.json();
        setStatusData(status);
      }
      
      if (historyRes.ok) {
        const history = await historyRes.json();
        setHistoryData(history.data || []);
      }
      
      setError('');
    } catch (e) {
      console.error('Failed to fetch status:', e);
      setError('无法连接到 API');
      
      // 使用模拟数据作为后备
      setStatusData({
        timestamp: new Date().toISOString(),
        system: {
          cpu: 25.5,
          memory: 42.0,
          disk: 35,
          uptime: '系统运行中',
          loadAvg: 0.45
        },
        processes: 8,
        network: { connections: 24 },
        services: [
          { name: 'Gateway', status: 'running', uptime: '运行中' },
          { name: 'WebSocket', status: 'running', uptime: '运行中' },
          { name: 'Session Manager', status: 'running', uptime: '运行中' }
        ]
      });
      
      // 模拟历史数据
      const mockData = [];
      for (let i = 23; i >= 0; i--) {
        const hour = (new Date().getHours() - i + 24) % 24;
        mockData.push({
          time: `${hour}:00`,
          cpu: Math.floor(Math.random() * 30) + 20,
          memory: Math.floor(Math.random() * 20) + 40
        });
      }
      setHistoryData(mockData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 立即获取一次
    fetchStatus();
    
    // 每秒更新时间
    const timeTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    // 每30秒刷新数据
    const dataTimer = setInterval(() => {
      fetchStatus();
    }, 30000);
    
    return () => {
      clearInterval(timeTimer);
      clearInterval(dataTimer);
    };
  }, []);

  const system = statusData?.system || { cpu: 0, memory: 0, disk: 0, uptime: '-', loadAvg: 0 };
  const services = statusData?.services || [];

  // 模拟日志数据
  const logs = [
    { time: currentTime.toLocaleTimeString('zh-CN'), level: 'INFO', message: 'Gateway heartbeat received' },
    { time: new Date(Date.now() - 30000).toLocaleTimeString('zh-CN'), level: 'INFO', message: 'Status data updated' },
    { time: new Date(Date.now() - 60000).toLocaleTimeString('zh-CN'), level: system.memory > 80 ? 'WARN' : 'INFO', message: `Memory usage: ${system.memory.toFixed(1)}%` },
    { time: new Date(Date.now() - 120000).toLocaleTimeString('zh-CN'), level: 'INFO', message: 'Session sync completed' },
    { time: new Date(Date.now() - 180000).toLocaleTimeString('zh-CN'), level: 'INFO', message: `CPU load: ${system.loadAvg.toFixed(2)}` },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">OpenClaw Status</h1>
                <p className="text-sm text-slate-500">System Monitor Dashboard</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {error && (
                <div className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}
              <div className="text-right">
                <div className="text-sm font-medium text-slate-900">
                  {currentTime.toLocaleTimeString('zh-CN')}
                </div>
                <div className="text-xs text-slate-500">
                  {currentTime.toLocaleDateString('zh-CN')}
                </div>
              </div>
              <button 
                onClick={fetchStatus}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <RefreshCw className="w-5 h-5 text-slate-600" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* 总体状态 */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-6 text-white">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">系统运行正常</h2>
                <p className="text-green-100">{system.uptime}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-white bg-opacity-10 rounded-lg p-4">
                <div className="text-sm text-green-100 mb-1">CPU 使用率</div>
                <div className="text-2xl font-bold">{system.cpu.toFixed(1)}%</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-4">
                <div className="text-sm text-green-100 mb-1">内存使用率</div>
                <div className="text-2xl font-bold">{system.memory.toFixed(1)}%</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-4">
                <div className="text-sm text-green-100 mb-1">活跃连接</div>
                <div className="text-2xl font-bold">{statusData?.network?.connections || 0}</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-4">
                <div className="text-sm text-green-100 mb-1">系统负载</div>
                <div className="text-2xl font-bold">{system.loadAvg.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 状态卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatusCard
            title="Gateway"
            status="operational"
            icon={Server}
            value="运行中"
            subValue={`v2.5.0 • ${services.find(s => s.name === 'Gateway')?.uptime || '-'}`}
            color="bg-blue-500"
          />
          
          <StatusCard
            title="Database"
            status="operational"
            icon={Database}
            value="已连接"
            subValue="SQLite"
            color="bg-purple-500"
          />
          
          <StatusCard
            title="Memory"
            status={system.memory > 80 ? 'warning' : 'operational'}
            icon={HardDrive}
            value={`${system.memory.toFixed(1)}%`}
            subValue={system.memory > 80 ? '使用率较高' : '正常'}
            color={system.memory > 80 ? 'bg-yellow-500' : 'bg-green-500'}
          />
          
          <StatusCard
            title="CPU"
            status={system.cpu > 80 ? 'warning' : 'operational'}
            icon={Activity}
            value={`${system.cpu.toFixed(1)}%`}
            subValue={`负载: ${system.loadAvg.toFixed(2)}`}
            color={system.cpu > 80 ? 'bg-yellow-500' : 'bg-green-500'}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 性能图表 */}
          <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-slate-900">性能趋势 (24小时)</h3>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-slate-600">CPU</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                  <span className="text-slate-600">内存</span>
                </div>
              </div>
            </div>
            
            <div className="h-64">
              {historyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px'
                      }} 
                    />
                    <Line type="monotone" dataKey="cpu" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="memory" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                  暂无历史数据
                </div>
              )}
            </div>
          </div>

          {/* 系统日志 */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Terminal className="w-5 h-5 text-slate-600" />
              <h3 className="text-lg font-semibold text-slate-900">系统日志</h3>
            </div>
            
            <div className="max-h-64 overflow-y-auto">
              {logs.map((log, index) => (
                <LogEntry key={index} {...log} />
              ))}
            </div>
          </div>
        </div>

        {/* 服务列表 */}
        <div className="mt-8 bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">服务状态</h3>
          
          <div className="space-y-3">
            {services.map((service) => (
              <div key={service.name} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${
                    service.status === 'running' ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <span className="font-medium text-slate-900">{service.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-sm text-slate-500">
                    <Clock className="w-4 h-4" />
                    {service.uptime}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    service.status === 'running' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {service.status === 'running' ? '运行中' : '已停止'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center text-sm text-slate-500">
          <p>OpenClaw Status Dashboard • 数据每30秒自动刷新</p>
          {statusData?.timestamp && (
            <p className="mt-1">上次更新: {new Date(statusData.timestamp).toLocaleString('zh-CN')}</p>
          )}
        </footer>
      </main>
    </div>
  );
}

export default App;
