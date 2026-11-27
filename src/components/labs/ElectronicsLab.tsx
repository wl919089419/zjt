import { useState } from 'react';
import {
  solveTransistorCircuit,
  SensorType,
  TransistorPolarity,
} from '../../lib/gtSimulations';
import { DiodePanel } from './electronics/DiodePanel';
import { TransistorDeepPanel } from './electronics/TransistorDeepPanel';
import { ComplexLevelProbePanel } from './electronics/ComplexLevelProbePanel';

type ElectronicsTab = 'diode' | 'transistor' | 'probe' | 'relay';

export function ElectronicsLab() {
  const [activeTab, setActiveTab] = useState<ElectronicsTab>('diode');

  // Tab 4: Sensor + Transistor (NPN/PNP) + Relay Practical Lab
  const [sensorType, setSensorType] = useState<SensorType>('ntc-thermistor');
  const [polarity, setPolarity] = useState<TransistorPolarity>('NPN');
  const [envValue, setEnvValue] = useState<number>(35);
  const [rpKOhm, setRpKOhm] = useState<number>(4);
  const [sensorOnUpper, setSensorOnUpper] = useState<boolean>(true);

  const circuit = solveTransistorCircuit({
    vcc: 6,
    sensorType,
    envValue,
    rpKOhm,
    sensorOnUpperBranch: sensorOnUpper,
    polarity,
  });

  const envLabel = sensorType === 'photoresistor' ? '环境光照强度' : '环境检测温度';
  const envUnit = sensorType === 'photoresistor' ? 'Lux%' : '℃';
  const sensorShort =
    sensorType === 'photoresistor'
      ? 'Rg (光敏)'
      : sensorType === 'ntc-thermistor'
        ? 'Rt (负温NTC)'
        : 'Rt (正温PTC)';

  const regionStyle =
    circuit.region === '饱和导通'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
      : circuit.region === '放大'
        ? 'bg-amber-50 text-amber-800 border-amber-300'
        : 'bg-slate-100 text-slate-700 border-slate-300';

  return (
    <div className="space-y-5">
      {/* 4-Stage Progressive Electronics Curriculum Sub-Navigation */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="电子控制技术进阶专题"
        >
          {(
            [
              ['diode', '1. 二极管与钳位'],
              ['transistor', '2. NPN / PNP 与三态'],
              ['probe', '3. 复杂电路高低电平探针'],
              ['relay', '4. 传感器继电器实战'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          建议按 1 → 2 → 3 → 4 顺序渐进掌握浙江选考电子控制电路
        </span>
      </div>

      {activeTab === 'diode' && <DiodePanel />}
      {activeTab === 'transistor' && <TransistorDeepPanel />}
      {activeTab === 'probe' && <ComplexLevelProbePanel />}

      {activeTab === 'relay' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Interactive Circuit Schematic */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  传感器 + {polarity} 三极管 + 继电器综合实战台
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  支持自由切换 NPN / PNP、传感器类型与上下支路，验证电位器 Rp 调节对触发阈值的影响
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="传感器类型">
                {(
                  [
                    ['ntc-thermistor', '负温 NTC'],
                    ['ptc-thermistor', '正温 PTC'],
                    ['photoresistor', '光敏电阻'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={sensorType === id}
                    onClick={() => setSensorType(id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      sensorType === id
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 blueprint-grid space-y-5">
              <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
                <svg viewBox="0 0 560 300" className="w-full h-72" role="img" aria-label={`${polarity}三极管与继电器电子控制原理图`}>
                  {/* Top +6V Vcc Rail */}
                  <line x1="60" y1="30" x2="490" y2="30" stroke="#dc2626" strokeWidth="2.5" />
                  <text x="62" y="20" fontSize="12" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">+6V (Vcc)</text>

                  {/* Bottom GND Rail */}
                  <line x1="60" y1="265" x2="490" y2="265" stroke="#334155" strokeWidth="2.5" />
                  <text x="62" y="284" fontSize="11" fontFamily="JetBrains Mono" fill="#475569">GND (0V)</text>

                  {/* Left Voltage Divider Branch */}
                  <line x1="120" y1="30" x2="120" y2="70" stroke="#334155" strokeWidth="2" />
                  <rect x="106" y="70" width="28" height="58" rx="3" fill={sensorOnUpper ? '#dbeafe' : '#f1f5f9'} stroke="#1e293b" strokeWidth="1.8" />
                  <text x="142" y="95" fontSize="11" fontWeight="600" fill="#0f172a">
                    {sensorOnUpper ? sensorShort : 'Rp (可调)'}
                  </text>
                  <text x="142" y="112" fontSize="11" fontFamily="JetBrains Mono" fill="#2563eb">
                    {sensorOnUpper ? `${circuit.sensorResistanceKOhm} kΩ` : `${rpKOhm} kΩ`}
                  </text>

                  <line x1="120" y1="128" x2="120" y2="178" stroke="#334155" strokeWidth="2" />
                  <circle cx="120" cy="153" r="4.5" fill="#2563eb" />

                  <rect x="106" y="178" width="28" height="58" rx="3" fill={!sensorOnUpper ? '#dbeafe' : '#f1f5f9'} stroke="#1e293b" strokeWidth="1.8" />
                  <line x1="120" y1="236" x2="120" y2="265" stroke="#334155" strokeWidth="2" />
                  <text x="142" y="205" fontSize="11" fontWeight="600" fill="#0f172a">
                    {!sensorOnUpper ? sensorShort : 'Rp (可调)'}
                  </text>
                  <text x="142" y="222" fontSize="11" fontFamily="JetBrains Mono" fill="#2563eb">
                    {!sensorOnUpper ? `${circuit.sensorResistanceKOhm} kΩ` : `${rpKOhm} kΩ`}
                  </text>

                  {/* Base Resistor & Current Path */}
                  <line
                    x1="120"
                    y1="153"
                    x2="262"
                    y2="153"
                    stroke={circuit.baseCurrentMa > 0.05 ? '#dc2626' : '#64748b'}
                    strokeWidth={circuit.baseCurrentMa > 0.05 ? 2.5 : 2}
                    className={circuit.baseCurrentMa > 0.05 ? 'animate-signal-flow' : ''}
                  />
                  <rect x="162" y="143" width="46" height="20" rx="2" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                  <text x="185" y="137" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">Rb 1kΩ</text>
                  <text x="234" y="173" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="#2563eb" fontWeight="700">
                    Vb={circuit.baseVoltageV}V
                  </text>

                  {/* Transistor Symbol (Adapts for NPN vs PNP!) */}
                  <circle
                    cx="290"
                    cy="153"
                    r="28"
                    fill={circuit.region === '饱和导通' ? '#ecfdf5' : circuit.region === '放大' ? '#fffbeb' : '#f8fafc'}
                    stroke={circuit.region === '饱和导通' ? '#059669' : '#1e293b'}
                    strokeWidth="2"
                  />
                  <line x1="276" y1="138" x2="276" y2="168" stroke="#0f172a" strokeWidth="3" />
                  <line x1="262" y1="153" x2="276" y2="153" stroke="#0f172a" strokeWidth="2" />
                  <line x1="276" y1="145" x2="305" y2="128" stroke="#0f172a" strokeWidth="2" />
                  <line x1="276" y1="161" x2="305" y2="178" stroke="#0f172a" strokeWidth="2" />

                  {polarity === 'NPN' ? (
                    <>
                      {/* Outward arrow on lower leg (E) */}
                      <polygon points="304,178 294,177 299,169" fill="#dc2626" />
                      <text x="245" y="196" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                        V1 (NPN)
                      </text>
                      {/* Emitter to GND */}
                      <line
                        x1="305"
                        y1="178"
                        x2="305"
                        y2="265"
                        stroke={circuit.collectorCurrentMa > 1 ? '#059669' : '#334155'}
                        strokeWidth="2"
                        className={circuit.collectorCurrentMa > 1 ? 'animate-signal-flow' : ''}
                      />
                      {/* Collector up to Relay Coil */}
                      <line
                        x1="305"
                        y1="128"
                        x2="305"
                        y2="108"
                        stroke={circuit.collectorCurrentMa > 1 ? '#059669' : '#334155'}
                        strokeWidth="2"
                        className={circuit.collectorCurrentMa > 1 ? 'animate-signal-flow' : ''}
                      />
                      <rect
                        x="287"
                        y="54"
                        width="36"
                        height="54"
                        rx="3"
                        fill={circuit.relayEnergized ? '#d1fae5' : '#f8fafc'}
                        stroke={circuit.relayEnergized ? '#059669' : '#334155'}
                        strokeWidth="2"
                      />
                      <text x="305" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">J 线圈</text>
                      <line x1="305" y1="30" x2="305" y2="54" stroke="#334155" strokeWidth="2" />
                      {/* Freewheeling diode parallel to upper coil */}
                      <line x1="305" y1="45" x2="352" y2="45" stroke="#64748b" strokeWidth="1.5" />
                      <line x1="305" y1="114" x2="352" y2="114" stroke="#64748b" strokeWidth="1.5" />
                      <line x1="352" y1="45" x2="352" y2="114" stroke="#64748b" strokeWidth="1.5" />
                      <polygon points="352,70 344,86 360,86" fill="#334155" />
                      <line x1="344" y1="70" x2="360" y2="70" stroke="#334155" strokeWidth="2" />
                      <text x="366" y="83" fontSize="10" fill="#475569">续流保护</text>
                    </>
                  ) : (
                    <>
                      {/* PNP: Inward arrow on upper leg (E connected to +6V), Relay Coil on lower collector branch */}
                      <polygon points="280,143 291,142 286,134" fill="#0f766e" />
                      <text x="245" y="196" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f766e">
                        V1 (PNP)
                      </text>
                      <line
                        x1="305"
                        y1="30"
                        x2="305"
                        y2="128"
                        stroke={circuit.collectorCurrentMa > 1 ? '#0f766e' : '#334155'}
                        strokeWidth="2"
                        className={circuit.collectorCurrentMa > 1 ? 'animate-signal-flow' : ''}
                      />
                      <line
                        x1="305"
                        y1="178"
                        x2="305"
                        y2="196"
                        stroke={circuit.collectorCurrentMa > 1 ? '#0f766e' : '#334155'}
                        strokeWidth="2"
                        className={circuit.collectorCurrentMa > 1 ? 'animate-signal-flow' : ''}
                      />
                      <rect
                        x="287"
                        y="196"
                        width="36"
                        height="50"
                        rx="3"
                        fill={circuit.relayEnergized ? '#d1fae5' : '#f8fafc'}
                        stroke={circuit.relayEnergized ? '#059669' : '#334155'}
                        strokeWidth="2"
                      />
                      <text x="305" y="224" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">J 线圈</text>
                      <line x1="305" y1="246" x2="305" y2="265" stroke="#334155" strokeWidth="2" />
                      {/* Freewheeling diode parallel to lower coil */}
                      <line x1="305" y1="188" x2="352" y2="188" stroke="#64748b" strokeWidth="1.5" />
                      <line x1="305" y1="254" x2="352" y2="254" stroke="#64748b" strokeWidth="1.5" />
                      <line x1="352" y1="188" x2="352" y2="254" stroke="#64748b" strokeWidth="1.5" />
                      <polygon points="352,212 344,228 360,228" fill="#334155" />
                      <line x1="344" y1="212" x2="360" y2="212" stroke="#334155" strokeWidth="2" />
                      <text x="366" y="224" fontSize="10" fill="#475569">续流保护</text>
                    </>
                  )}

                  {/* Magnetic coupling dashed link to Relay Contact */}
                  <line
                    x1="323"
                    y1={polarity === 'NPN' ? 81 : 221}
                    x2="430"
                    y2="88"
                    stroke="#059669"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                    opacity={circuit.relayEnergized ? 1 : 0.3}
                  />

                  {/* Controlled Load Loop */}
                  <line x1="450" y1="30" x2="450" y2="68" stroke="#334155" strokeWidth="2" />
                  <circle cx="450" cy="68" r="3.5" fill="#0f172a" />
                  <circle cx="450" cy="108" r="3.5" fill="#0f172a" />
                  <line
                    x1="450"
                    y1="108"
                    x2={circuit.relayEnergized ? 450 : 434}
                    y2="68"
                    stroke={circuit.relayEnergized ? '#059669' : '#dc2626'}
                    strokeWidth="2.8"
                  />
                  <text x="462" y="92" fontSize="10" fontWeight="600" fill={circuit.relayEnergized ? '#059669' : '#64748b'}>
                    {circuit.relayEnergized ? 'J-1 吸合' : 'J-1 断开'}
                  </text>

                  <line x1="450" y1="108" x2="450" y2="155" stroke="#334155" strokeWidth="2" />
                  <circle
                    cx="450"
                    cy="182"
                    r="26"
                    fill={circuit.loadActive ? '#fef08a' : '#f1f5f9'}
                    stroke={circuit.loadActive ? '#d97706' : '#64748b'}
                    strokeWidth="2.2"
                  />
                  <text x="450" y="186" textAnchor="middle" fontSize="11" fontWeight="700" fill={circuit.loadActive ? '#92400e' : '#64748b'}>
                    {circuit.loadActive ? '负载工作' : '负载熄灭'}
                  </text>
                  <line x1="450" y1="208" x2="450" y2="265" stroke="#334155" strokeWidth="2" />
                </svg>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">电位器阈值漂移解析：</strong>
                {circuit.thresholdHint}
              </div>
            </div>
          </div>

          {/* Right Parameter Sliders & Telemetry */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">电路实时状态</h4>
                <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${regionStyle}`}>
                  {polarity}：{circuit.region}
                </span>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">三极管类型切换</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPolarity('NPN')}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      polarity === 'NPN'
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    NPN 管 (高导通)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolarity('PNP')}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      polarity === 'PNP'
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    PNP 管 (低导通)
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="elec-env" className="font-medium text-slate-700">{envLabel}</label>
                  <span className="font-mono font-bold text-teal-700 tabular-nums">
                    {envValue} {envUnit}
                  </span>
                </div>
                <input
                  id="elec-env"
                  type="range"
                  min={0}
                  max={100}
                  value={envValue}
                  onChange={(e) => setEnvValue(Number(e.target.value))}
                  className="w-full accent-teal-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="elec-rp" className="font-medium text-slate-700">可调电位器 Rp 阻值</label>
                  <span className="font-mono font-bold text-blue-700 tabular-nums">{rpKOhm} kΩ</span>
                </div>
                <input
                  id="elec-rp"
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={rpKOhm}
                  onChange={(e) => setRpKOhm(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-medium text-slate-700 mb-2">传感器接法</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSensorOnUpper(true)}
                    className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors ${
                      sensorOnUpper
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    传感器在上支路
                  </button>
                  <button
                    type="button"
                    onClick={() => setSensorOnUpper(false)}
                    className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors ${
                      !sensorOnUpper
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    传感器在下支路
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">传感器当前阻值</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {circuit.sensorResistanceKOhm} kΩ
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">基极电位 Vb</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {circuit.baseVoltageV} V
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">基极电流 Ib / 集电极电流 Ic</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {circuit.baseCurrentMa} mA / {circuit.collectorCurrentMa} mA
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">继电器触点状态</span>
                  <span
                    className={`font-semibold ${
                      circuit.relayEnergized ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {circuit.relayEnergized ? '吸合（常开闭合）' : '释放（常开断开）'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
