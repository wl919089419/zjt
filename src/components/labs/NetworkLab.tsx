import { useState, useEffect } from 'react';
import { Send, Thermometer, Server, Database, Monitor, Cpu } from 'lucide-react';
import { calculateSubnet } from '../../lib/itSimulations';

const FLOW_STAGES = [
  { id: 0, title: '1. 传感采集', desc: '温度传感器采集环境模拟量并经 ADC 转为数字量' },
  { id: 1, title: '2. 智能终端', desc: 'ESP32 / micro:bit 组装 HTTP GET 请求：/upload?temp=31.5' },
  { id: 2, title: '3. 网络传输', desc: '通过 Wi-Fi 与 TCP/IP 协议栈路由转发至服务器端口 5000' },
  { id: 3, title: '4. Flask 路由', desc: 'Web 服务器匹配 @app.route("/upload") 并写入 SQLite 数据库' },
  { id: 4, title: '5. 反馈与展示', desc: '返回状态码 200 OK，浏览器刷新图表并下发风扇开启指令' },
];

export function NetworkLab() {
  const [activeStage, setActiveStage] = useState<number>(-1);
  const [sensorTemp, setSensorTemp] = useState<number>(31.5);
  const [ipAddr, setIpAddr] = useState<string>('192.168.10.25');
  const [subnetMask, setSubnetMask] = useState<string>('255.255.255.0');
  const [peerIp, setPeerIp] = useState<string>('192.168.10.188');

  useEffect(() => {
    if (activeStage < 0 || activeStage >= FLOW_STAGES.length - 1) return;
    const t = window.setTimeout(() => {
      setActiveStage((s) => s + 1);
    }, 900);
    return () => window.clearTimeout(t);
  }, [activeStage]);

  const subnetResult = calculateSubnet(ipAddr, subnetMask, peerIp);

  const triggerRequest = () => {
    setActiveStage(0);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">物联网与 B/S 信息系统通信追踪器</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              模拟浙江必修2典型实验：传感器 → 智能终端 → Flask 服务器 → 数据库与浏览器
            </p>
          </div>
          <button
            type="button"
            onClick={triggerRequest}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            发起一次传感上报请求
          </button>
        </div>

        <div className="p-6 blueprint-grid space-y-6">
          {/* Animated System Topology */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { idx: 0, label: '温度传感器', sub: `${sensorTemp} ℃`, icon: Thermometer },
                { idx: 1, label: '智能终端', sub: 'ESP32 Wi-Fi', icon: Cpu },
                { idx: 2, label: 'TCP/IP 网络', sub: 'HTTP GET', icon: Send },
                { idx: 3, label: 'Flask 服务器', sub: 'SQLite 存储', icon: Server },
                { idx: 4, label: '浏览器客户端', sub: 'B/S 界面', icon: Monitor },
              ].map((node) => {
                const Icon = node.icon;
                const isActive = activeStage === node.idx;
                const isPassed = activeStage > node.idx;
                return (
                  <button
                    key={node.idx}
                    type="button"
                    onClick={() => setActiveStage(node.idx)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isActive
                        ? 'bg-blue-600 border-blue-700 text-white shadow-sm'
                        : isPassed
                          ? 'bg-blue-50 border-blue-300 text-blue-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-2" />
                    <div className="text-xs font-semibold">{node.label}</div>
                    <div
                      className={`text-[11px] font-mono mt-0.5 ${
                        isActive ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {node.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 text-xs">
              {activeStage >= 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-blue-700">
                    {FLOW_STAGES[activeStage].title}：
                  </span>
                  <span className="text-slate-700 flex-1">{FLOW_STAGES[activeStage].desc}</span>
                </div>
              ) : (
                <span className="text-slate-500">
                  点击右上角「发起一次传感上报请求」或点击任意环节节点，观察完整信息流转路径。
                </span>
              )}
            </div>
          </div>

          {/* Flask Code + Request URL Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-xs leading-6 overflow-x-auto">
              <div className="text-slate-400 mb-1"># Flask 服务端路由（浙江选考常见代码）</div>
              <div className={activeStage === 3 ? 'text-sky-300 font-semibold' : ''}>
                @app.route("/upload")
              </div>
              <div>def upload_data():</div>
              <div className="pl-4">t = float(request.args.get("temp"))</div>
              <div className="pl-4 text-emerald-300">
                # 当前接收值：{sensorTemp} → {sensorTemp > 30 ? '触发降温' : '状态正常'}
              </div>
              <div className="pl-4">return "200 OK"</div>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="iot-temp" className="font-medium text-slate-700">
                  模拟传感器采集温度
                </label>
                <span className="font-mono font-bold text-blue-700 tabular-nums">
                  {sensorTemp.toFixed(1)} ℃
                </span>
              </div>
              <input
                id="iot-temp"
                type="range"
                min={15}
                max={42}
                step={0.5}
                value={sensorTemp}
                onChange={(e) => setSensorTemp(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
              <div className="text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-700 break-all">
                GET http://{ipAddr}:5000/upload?temp={sensorTemp.toFixed(1)}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Database className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  执行器联动判断：{sensorTemp > 30 ? '温度 > 30℃，下发开启风机指令' : '温度正常，维持待机'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right IPv4 Subnet Mask Calculator */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">IPv4 与子网掩码按位与计算器</h4>
          <div className="space-y-3">
            <div>
              <label htmlFor="ip-a" className="block text-xs font-medium text-slate-700 mb-1">
                本机 IPv4 地址
              </label>
              <input
                id="ip-a"
                type="text"
                value={ipAddr}
                onChange={(e) => setIpAddr(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="ip-mask" className="block text-xs font-medium text-slate-700 mb-1">
                子网掩码
              </label>
              <input
                id="ip-mask"
                type="text"
                value={subnetMask}
                onChange={(e) => setSubnetMask(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="ip-peer" className="block text-xs font-medium text-slate-700 mb-1">
                对比主机 IP 地址
              </label>
              <input
                id="ip-peer"
                type="text"
                value={peerIp}
                onChange={(e) => setPeerIp(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {subnetResult.valid ? (
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">按位与网络号：</span>
                <span className="font-mono font-bold text-blue-700">{subnetResult.networkAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">同子网判定：</span>
                <span
                  className={`font-semibold ${
                    subnetResult.sameSubnetWithPeer ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {subnetResult.sameSubnetWithPeer ? '处于同一子网 ✓' : '不在同一子网 ✕'}
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-600 space-y-1 overflow-x-auto">
                <div>IP: {subnetResult.ipBinary}</div>
                <div>MK: {subnetResult.maskBinary}</div>
                <div className="text-blue-700 font-semibold">NT: {subnetResult.networkBinary}</div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-red-600">请输入合法的 IPv4 地址格式（如 192.168.10.25）</div>
          )}
        </div>
      </div>
    </div>
  );
}
