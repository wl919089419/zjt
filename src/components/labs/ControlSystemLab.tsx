import { useState, useEffect } from 'react';
import { Snowflake, Play, Pause, RotateCcw } from 'lucide-react';
import { stepControlSystem } from '../../lib/gtSimulations';

export function ControlSystemLab() {
  const [mode, setMode] = useState<'closed-loop' | 'open-loop'>('closed-loop');
  const [targetTemp, setTargetTemp] = useState<number>(65);
  const [currentTemp, setCurrentTemp] = useState<number>(64);
  const [actuatorPower, setActuatorPower] = useState<number>(20);
  const [pendingDisturbance, setPendingDisturbance] = useState<number>(0);
  const [history, setHistory] = useState<number[]>(Array(24).fill(64));
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [eventLog, setEventLog] = useState<string>('系统稳定运行中，可点击「注入冷水干扰」观察开环与闭环响应差异。');

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setCurrentTemp((prevTemp) => {
        const res = stepControlSystem({
          mode,
          currentValue: prevTemp,
          targetValue: targetTemp,
          disturbance: pendingDisturbance,
        });
        setActuatorPower(res.actuatorPower);
        setHistory((h) => [...h.slice(1), res.currentValue]);
        return res.currentValue;
      });
      if (pendingDisturbance !== 0) {
        setPendingDisturbance(0);
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [isRunning, mode, targetTemp, pendingDisturbance]);

  const injectColdWater = () => {
    setPendingDisturbance(-14);
    setEventLog(
      mode === 'closed-loop'
        ? '已倒入冷水（干扰 -14℃）：热电偶检测到水温骤降，比较器产生正偏差，控制器自动加大加热功率使水温回升！'
        : '已倒入冷水（干扰 -14℃）：开环系统没有温度反馈通道，加热功率维持不变，水温偏离目标后恢复极慢且存在稳态误差！'
    );
  };

  const handleModeSwitch = (nextMode: 'closed-loop' | 'open-loop') => {
    setMode(nextMode);
    setCurrentTemp(64);
    setHistory(Array(24).fill(64));
    setEventLog(
      nextMode === 'closed-loop'
        ? '已切换至【闭环恒温控制】：具备检测装置与负反馈，可自动克服干扰。'
        : '已切换至【开环定时/定功率控制】：无反馈通道，控制器不感知实际水温。'
    );
  };

  const errorVal = Number((targetTemp - currentTemp).toFixed(1));

  // Build SVG polyline for temperature history
  const chartPoints = history
    .map((val, i) => {
      const x = 36 + (i / (history.length - 1)) * 470;
      const y = 132 - ((val - 20) / 80) * 105;
      return `${x.toFixed(1)},${Math.max(18, Math.min(132, y)).toFixed(1)}`;
    })
    .join(' ');

  const targetY = Math.max(18, Math.min(132, 132 - ((targetTemp - 20) / 80) * 105));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Block Diagram & Live Response Curve */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">控制系统方框图与响应曲线仿真</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              以「电热水箱恒温控制」为例，直观区分开环与闭环系统的信号流向与抗干扰能力
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="控制系统模式">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'closed-loop'}
              onClick={() => handleModeSwitch('closed-loop')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'closed-loop'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              闭环控制系统
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'open-loop'}
              onClick={() => handleModeSwitch('open-loop')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'open-loop'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              开环控制系统
            </button>
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          {/* Dynamic Control Block Diagram SVG */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
            <svg viewBox="0 0 560 175" className="w-full h-44" role="img" aria-label="控制系统方框图">
              {/* Input arrow */}
              <text x="12" y="42" fontSize="11" fill="#0f172a" fontWeight="600">设定水温</text>
              <text x="12" y="57" fontSize="11" fontFamily="JetBrains Mono" fill="#0f766e" fontWeight="700">{targetTemp}℃</text>
              <line x1="62" y1="50" x2="96" y2="50" stroke="#0f766e" strokeWidth="2" className={isRunning ? 'animate-signal-flow' : ''} />

              {/* Comparator Circle (only active in closed-loop) */}
              <circle
                cx="108"
                cy="50"
                r="12"
                fill={mode === 'closed-loop' ? '#f0fdfa' : '#f1f5f9'}
                stroke={mode === 'closed-loop' ? '#0f766e' : '#cbd5e1'}
                strokeWidth="2"
              />
              <text x="108" y="54" textAnchor="middle" fontSize="12" fontWeight="700" fill={mode === 'closed-loop' ? '#0f766e' : '#94a3b8'}>
                {mode === 'closed-loop' ? 'Σ' : '→'}
              </text>

              {/* Forward Path Blocks */}
              <line x1="120" y1="50" x2="148" y2="50" stroke="#0f766e" strokeWidth="2" className={isRunning ? 'animate-signal-flow' : ''} />

              {/* Controller */}
              <rect x="148" y="28" width="90" height="44" rx="6" fill="#ffffff" stroke="#0f766e" strokeWidth="1.8" />
              <text x="193" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">控制器</text>
              <text x="193" y="62" textAnchor="middle" fontSize="10" fill="#64748b">单片机/比较</text>

              <line x1="238" y1="50" x2="266" y2="50" stroke="#0f766e" strokeWidth="2" className={isRunning ? 'animate-signal-flow' : ''} />

              {/* Actuator */}
              <rect
                x="266"
                y="28"
                width="94"
                height="44"
                rx="6"
                fill={actuatorPower > 35 ? '#fef2f2' : '#ffffff'}
                stroke={actuatorPower > 35 ? '#dc2626' : '#0f766e'}
                strokeWidth="1.8"
              />
              <text x="313" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">执行器(加热管)</text>
              <text x="313" y="62" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="#dc2626">
                功率 {actuatorPower}%
              </text>

              <line x1="360" y1="50" x2="388" y2="50" stroke="#dc2626" strokeWidth="2" className={isRunning ? 'animate-signal-flow' : ''} />

              {/* Disturbance Arrow */}
              <line x1="435" y1="5" x2="435" y2="26" stroke="#2563eb" strokeWidth="2" />
              <text x="444" y="16" fontSize="10" fill="#2563eb" fontWeight="600">外界干扰(冷水/散热)</text>

              {/* Controlled Object */}
              <rect x="388" y="28" width="96" height="44" rx="6" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
              <text x="436" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">被控对象</text>
              <text x="436" y="62" textAnchor="middle" fontSize="10" fill="#64748b">水箱内的水</text>

              {/* Output */}
              <line x1="484" y1="50" x2="514" y2="50" stroke="#0f172a" strokeWidth="2" />
              <text x="518" y="46" fontSize="11" fill="#0f172a" fontWeight="600">实际水温</text>
              <text x="518" y="62" fontSize="12" fontFamily="JetBrains Mono" fill="#0f766e" fontWeight="700">
                {currentTemp.toFixed(1)}℃
              </text>

              {/* Feedback Loop (only solid/animated in closed-loop) */}
              {mode === 'closed-loop' ? (
                <g>
                  <path
                    d="M 498 50 L 498 135 L 352 135"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2"
                    className={isRunning ? 'animate-signal-flow' : ''}
                  />
                  <rect x="242" y="114" width="110" height="42" rx="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />
                  <text x="297" y="133" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">检测装置</text>
                  <text x="297" y="148" textAnchor="middle" fontSize="10" fill="#3b82f6">温度传感器(反馈)</text>
                  <path
                    d="M 242 135 L 108 135 L 108 62"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2"
                    className={isRunning ? 'animate-signal-flow' : ''}
                  />
                  <text x="116" y="76" fontSize="12" fontWeight="700" fill="#2563eb">−</text>
                </g>
              ) : (
                <g opacity="0.45">
                  <path d="M 498 50 L 498 135 L 108 135 L 108 62" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
                  <text x="303" y="128" textAnchor="middle" fontSize="11" fill="#64748b">
                    开环控制：无反馈检测通道（无法感知水温下降）
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Live Temperature Response Curve */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>水温实时响应曲线（绿虚线：目标设定值 · 蓝实线：实际水温）</span>
              <span className="font-mono tabular-nums">
                偏差 e = {errorVal > 0 ? `+${errorVal}` : errorVal} ℃
              </span>
            </div>
            <svg viewBox="0 0 530 148" className="w-full h-36" role="img" aria-label="水温实时响应曲线">
              <line x1="36" y1="18" x2="36" y2="132" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="36" y1="132" x2="510" y2="132" stroke="#cbd5e1" strokeWidth="1" />
              <text x="8" y="25" fontSize="10" fontFamily="JetBrains Mono" fill="#94a3b8">100</text>
              <text x="14" y="80" fontSize="10" fontFamily="JetBrains Mono" fill="#94a3b8">60</text>
              <text x="14" y="134" fontSize="10" fontFamily="JetBrains Mono" fill="#94a3b8">20</text>

              {/* Target line */}
              <line x1="36" y1={targetY} x2="510" y2={targetY} stroke="#059669" strokeWidth="1.5" strokeDasharray="5 4" />
              {/* Actual curve */}
              <polyline fill="none" stroke="#2563eb" strokeWidth="2.4" points={chartPoints} strokeLinejoin="round" />
            </svg>
            <div className="mt-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
              {eventLog}
            </div>
          </div>
        </div>
      </div>

      {/* Right Control Deck */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <h4 className="text-sm font-semibold text-slate-900">仿真控制面板</h4>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ctrl-target" className="font-medium text-slate-700">目标设定水温 (输入量)</label>
              <span className="font-mono font-bold text-teal-700 tabular-nums">{targetTemp} ℃</span>
            </div>
            <input
              id="ctrl-target"
              type="range"
              min={40}
              max={90}
              value={targetTemp}
              onChange={(e) => setTargetTemp(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <button
            type="button"
            onClick={injectColdWater}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Snowflake className="w-4 h-4" />
            注入外界干扰：倒入冷水 (-14℃)
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isRunning ? '暂停仿真' : '继续仿真'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentTemp(targetTemp);
                setHistory(Array(24).fill(targetTemp));
              }}
              aria-label="重置曲线"
              className="px-3 py-2 text-xs text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">当前实际水温（输出量）</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{currentTemp.toFixed(1)} ℃</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">加热管执行功率</span>
              <span className="font-mono font-bold text-red-600 tabular-nums">{actuatorPower}%</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">控制方式</span>
              <span className="font-semibold text-teal-700">
                {mode === 'closed-loop' ? '闭环负反馈' : '开环无反馈'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
