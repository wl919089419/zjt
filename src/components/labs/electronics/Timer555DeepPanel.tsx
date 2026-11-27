import { useState } from 'react';
import { NE555_PIN_GUIDE, solve555Chip, Pin555Info } from '../../../lib/gtSimulations';

export function Timer555DeepPanel() {
  const [selectedPin, setSelectedPin] = useState<Pin555Info['pin']>(2);
  const [tiedMode, setTiedMode] = useState<boolean>(true); // Pin 2 & 6 tied together (95% Zhejiang exam style)
  const [v2, setV2] = useState<number>(3.0);
  const [v6, setV6] = useState<number>(3.0);
  const [pin4ResetHigh, setPin4ResetHigh] = useState<boolean>(true);
  const [usePin5Control, setUsePin5Control] = useState<boolean>(false);
  const [v5ControlV, setV5ControlV] = useState<number>(4.0);
  const [prevOut, setPrevOut] = useState<0 | 1>(1);

  const chip = solve555Chip({
    vcc: 6,
    v2,
    v6: tiedMode ? v2 : v6,
    pin4ResetHigh,
    v5ControlV: usePin5Control ? v5ControlV : null,
    prevOut,
  });

  // Update memory state whenever an input actively triggers 0 or 1
  const applyVoltages = (nextV2: number, nextV6: number, nextPin4 = pin4ResetHigh) => {
    setV2(nextV2);
    setV6(nextV6);
    setPin4ResetHigh(nextPin4);
    const nextState = solve555Chip({
      vcc: 6,
      v2: nextV2,
      v6: tiedMode ? nextV2 : nextV6,
      pin4ResetHigh: nextPin4,
      v5ControlV: usePin5Control ? v5ControlV : null,
      prevOut,
    });
    if (nextState.pin3Out !== prevOut) {
      setPrevOut(nextState.pin3Out);
    }
  };

  const activePinInfo =
    NE555_PIN_GUIDE.find((p) => p.pin === selectedPin) ?? NE555_PIN_GUIDE[0];

  const truthRows = [
    {
      idx: 0,
      p4: '0 (低)',
      p2: '× (任意)',
      p6: '× (任意)',
      p3: '0 (强制清零)',
      p7: '导通接地',
      meaning: '4脚低电平强行复位',
    },
    {
      idx: 1,
      p4: '1 (高)',
      p2: `< ${chip.vLowRef.toFixed(1)}V (1/3Vcc)`,
      p6: '× (任意)',
      p3: '1 (高电平)',
      p7: '截止悬空',
      meaning: '2脚低触发 → 输出 1',
    },
    {
      idx: 2,
      p4: '1 (高)',
      p2: `> ${chip.vLowRef.toFixed(1)}V`,
      p6: `> ${chip.vHighRef.toFixed(1)}V (2/3Vcc)`,
      p3: '0 (低电平)',
      p7: '导通接地',
      meaning: '6脚高触发 → 输出 0',
    },
    {
      idx: 3,
      p4: '1 (高)',
      p2: `> ${chip.vLowRef.toFixed(1)}V`,
      p6: `< ${chip.vHighRef.toFixed(1)}V`,
      p3: '保持原状态',
      p7: '保持原状态',
      meaning: '处于区间 → 记忆保持！',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: What is 555 + Interactive DIP-8 Pinout + Live Internal Anatomy SVG + Truth Table */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                NE555 芯片零基础深度剖析（为什么叫 555？内部长什么样？）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                555 是把「分压基准 + 双比较器 + 记忆触发器 + 放电开关」封装进 8 脚黑盒的经典集成电路
              </p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-bold rounded border whitespace-nowrap ${
                chip.pin3Out === 1
                  ? 'bg-red-50 text-red-700 border-red-300'
                  : 'bg-blue-50 text-blue-700 border-blue-300'
              }`}
            >
              3 脚输出 Vo = {chip.pin3Out}（{chip.pin3Out === 1 ? '高电平' : '低电平'}）
            </span>
          </div>
          <div className="text-xs text-teal-900 bg-teal-50/80 border border-teal-200 rounded-lg px-3.5 py-2 leading-relaxed">
            <strong>零基础一句话秒懂：</strong>
            为什么叫 <strong>555</strong>？因为芯片内部串联了 <strong>3 个 5kΩ 精密电阻</strong>，把电源 Vcc 精准切出
            <strong> 2/3 Vcc（高基准）</strong> 和 <strong>1/3 Vcc（低基准）</strong> 两条“红线”。输入电压越过红线就翻转输出，夹在两条红线之间就<strong>锁死记忆原状态</strong>！
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          {/* Dual Visual: Clickable DIP-8 Pinout + Internal Block Anatomy */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* Clickable 8-Pin DIP Package */}
            <div className="md:col-span-5 bg-white/95 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div className="text-xs font-semibold text-slate-800 mb-2">
                NE555 实物 8 引脚图（点击任意引脚看详解）
              </div>
              <svg viewBox="0 0 210 190" className="w-full h-44" role="img" aria-label="NE555八引脚封装交互图">
                {/* IC Black Body */}
                <rect x="64" y="16" width="82" height="158" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
                {/* Top Orientation Notch */}
                <path d="M 93 16 A 12 12 0 0 0 117 16" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                <text x="105" y="92" textAnchor="middle" fontSize="13" fontFamily="JetBrains Mono" fontWeight="700" fill="#f8fafc">
                  NE555
                </text>
                <text x="105" y="109" textAnchor="middle" fontSize="9" fill="#94a3b8">
                  逆时针数 1~8 脚
                </text>

                {/* Left side pins 1, 2, 3, 4 (top to bottom) */}
                {([1, 2, 3, 4] as const).map((pinNum, idx) => {
                  const y = 38 + idx * 36;
                  const isSel = selectedPin === pinNum;
                  const info = NE555_PIN_GUIDE.find((p) => p.pin === pinNum)!;
                  return (
                    <g
                      key={pinNum}
                      onClick={() => setSelectedPin(pinNum)}
                      role="button"
                      tabIndex={0}
                      aria-label={`555第${pinNum}脚 ${info.chineseName}`}
                      className="cursor-pointer"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPin(pinNum);
                        }
                      }}
                    >
                      <rect
                        x="42"
                        y={y - 8}
                        width="22"
                        height="16"
                        rx="2"
                        fill={isSel ? '#0f766e' : '#cbd5e1'}
                        stroke={isSel ? '#0f766e' : '#475569'}
                        strokeWidth="1.2"
                      />
                      <text x="53" y={y + 3.5} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fontWeight="700" fill={isSel ? '#ffffff' : '#0f172a'}>
                        {pinNum}
                      </text>
                      <text x="37" y={y + 3.5} textAnchor="end" fontSize="9.5" fontWeight={isSel ? '700' : '500'} fill={isSel ? '#0f766e' : '#475569'}>
                        {info.shortName.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}

                {/* Right side pins 8, 7, 6, 5 (top to bottom) */}
                {([8, 7, 6, 5] as const).map((pinNum, idx) => {
                  const y = 38 + idx * 36;
                  const isSel = selectedPin === pinNum;
                  const info = NE555_PIN_GUIDE.find((p) => p.pin === pinNum)!;
                  return (
                    <g
                      key={pinNum}
                      onClick={() => setSelectedPin(pinNum)}
                      role="button"
                      tabIndex={0}
                      aria-label={`555第${pinNum}脚 ${info.chineseName}`}
                      className="cursor-pointer"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPin(pinNum);
                        }
                      }}
                    >
                      <rect
                        x="146"
                        y={y - 8}
                        width="22"
                        height="16"
                        rx="2"
                        fill={isSel ? '#0f766e' : '#cbd5e1'}
                        stroke={isSel ? '#0f766e' : '#475569'}
                        strokeWidth="1.2"
                      />
                      <text x="157" y={y + 3.5} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fontWeight="700" fill={isSel ? '#ffffff' : '#0f172a'}>
                        {pinNum}
                      </text>
                      <text x="173" y={y + 3.5} textAnchor="start" fontSize="9.5" fontWeight={isSel ? '700' : '500'} fill={isSel ? '#0f766e' : '#475569'}>
                        {info.shortName.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                <div className="font-bold text-teal-800">
                  第 {activePinInfo.pin} 脚 · {activePinInfo.chineseName}
                </div>
                <p className="text-slate-700 leading-relaxed">{activePinInfo.role}</p>
                <p className="text-blue-700 font-medium">考点：{activePinInfo.examTip}</p>
              </div>
            </div>

            {/* Live Internal Architecture Diagram */}
            <div className="md:col-span-7 bg-white/95 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-800">555 内部四大模块实时透视图</span>
                <span className="font-mono text-slate-600">Vcc = 6.0V</span>
              </div>

              <svg viewBox="0 0 420 220" className="w-full h-56" role="img" aria-label="NE555内部三大5k电阻、双比较器与RS触发器实时原理图">
                {/* 3x 5kOhm Voltage Divider Chain on far left (x=20..44) */}
                <text x="32" y="15" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">
                  8脚 +6V
                </text>
                <line x1="32" y1="20" x2="32" y2="34" stroke="#dc2626" strokeWidth="2" />
                <rect x="20" y="34" width="24" height="26" rx="3" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.4" />
                <text x="32" y="50" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#991b1b">
                  5kΩ
                </text>

                {/* Upper Tap: 2/3 Vcc (Pin 5) */}
                <line x1="32" y1="60" x2="32" y2="84" stroke="#dc2626" strokeWidth="2" />
                <circle cx="32" cy="72" r="3.5" fill="#dc2626" />
                <line x1="32" y1="72" x2="162" y2="72" stroke="#dc2626" strokeWidth="1.6" />
                <text x="104" y="67" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">
                  {chip.vHighRef.toFixed(1)}V (2/3)
                </text>

                <rect x="20" y="84" width="24" height="26" rx="3" fill="#fffbeb" stroke="#d97706" strokeWidth="1.4" />
                <text x="32" y="100" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#92400e">
                  5kΩ
                </text>

                {/* Lower Tap: 1/3 Vcc */}
                <line x1="32" y1="110" x2="32" y2="134" stroke="#2563eb" strokeWidth="2" />
                <circle cx="32" cy="122" r="3.5" fill="#2563eb" />
                <line x1="32" y1="122" x2="162" y2="122" stroke="#2563eb" strokeWidth="1.6" />
                <text x="104" y="117" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#2563eb">
                  {chip.vLowRef.toFixed(1)}V (1/3)
                </text>

                <rect x="20" y="134" width="24" height="26" rx="3" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.4" />
                <text x="32" y="150" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#1e40af">
                  5kΩ
                </text>
                <line x1="32" y1="160" x2="32" y2="182" stroke="#334155" strokeWidth="2" />
                <text x="32" y="196" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  1脚 GND
                </text>

                {/* Comparator C1 (High Threshold: Pin 6 vs 2/3 Vcc) */}
                <polygon
                  points="162,40 162,84 206,62"
                  fill={chip.c1Triggered ? '#fee2e2' : '#f8fafc'}
                  stroke={chip.c1Triggered ? '#dc2626' : '#334155'}
                  strokeWidth="1.8"
                />
                <text x="178" y="65" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={chip.c1Triggered ? '#991b1b' : '#334155'}>
                  C1
                </text>
                {/* Pin 6 input line (cleanly clear of resistor column) */}
                <line x1="124" y1="48" x2="162" y2="48" stroke="#0f172a" strokeWidth="1.6" />
                <circle cx="124" cy="48" r="2.5" fill="#0f172a" />
                <text x="118" y="51" textAnchor="end" fontSize="8.8" fontFamily="JetBrains Mono" fontWeight="700" fill="#0f172a">
                  6脚:{chip.v6.toFixed(1)}V
                </text>

                {/* Comparator C2 (Low Trigger: Pin 2 vs 1/3 Vcc) */}
                <polygon
                  points="162,112 162,156 206,134"
                  fill={chip.c2Triggered ? '#d1fae5' : '#f8fafc'}
                  stroke={chip.c2Triggered ? '#059669' : '#334155'}
                  strokeWidth="1.8"
                />
                <text x="178" y="137" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={chip.c2Triggered ? '#065f46' : '#334155'}>
                  C2
                </text>
                {/* Pin 2 input line (cleanly clear of resistor column) */}
                <line x1="124" y1="146" x2="162" y2="146" stroke="#0f172a" strokeWidth="1.6" />
                <circle cx="124" cy="146" r="2.5" fill="#0f172a" />
                <text x="118" y="149" textAnchor="end" fontSize="8.8" fontFamily="JetBrains Mono" fontWeight="700" fill="#0f172a">
                  2脚:{chip.v2.toFixed(1)}V
                </text>

                {/* Lines from C1/C2 to RS Flip-Flop */}
                <line x1="206" y1="62" x2="244" y2="62" stroke={chip.c1Triggered ? '#dc2626' : '#94a3b8'} strokeWidth="1.8" />
                <text x="225" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={chip.c1Triggered ? '#dc2626' : '#64748b'}>
                  {chip.c1Triggered ? '复位R!' : '稳'}
                </text>
                <line x1="206" y1="134" x2="244" y2="134" stroke={chip.c2Triggered ? '#059669' : '#94a3b8'} strokeWidth="1.8" />
                <text x="225" y="129" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={chip.c2Triggered ? '#059669' : '#64748b'}>
                  {chip.c2Triggered ? '置位S!' : '稳'}
                </text>

                {/* RS Flip-Flop (Memory Latch) */}
                <rect
                  x="244"
                  y="44"
                  width="76"
                  height="112"
                  rx="6"
                  fill={!chip.pin4ResetHigh ? '#fef2f2' : '#f8fafc'}
                  stroke={!chip.pin4ResetHigh ? '#dc2626' : '#1e293b'}
                  strokeWidth="1.8"
                />
                <text x="282" y="88" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
                  RS 触发器
                </text>
                <text x="282" y="104" textAnchor="middle" fontSize="8.5" fill="#475569">
                  (状态记忆盒)
                </text>
                <text x="282" y="124" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={chip.pin3Out === 1 ? '#dc2626' : '#2563eb'}>
                  当前 Q = {chip.pin3Out}
                </text>

                {/* Pin 4 Forced Reset Input at Top of RS Latch */}
                <line x1="282" y1="22" x2="282" y2="44" stroke={chip.pin4ResetHigh ? '#64748b' : '#dc2626'} strokeWidth="1.8" />
                <text x="282" y="15" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono" fontWeight="700" fill={chip.pin4ResetHigh ? '#475569' : '#dc2626'}>
                  4脚复位:{chip.pin4ResetHigh ? '1(正常)' : '0(强清零!)'}
                </text>

                {/* Pin 3 Output Stage */}
                <line
                  x1="320"
                  y1="82"
                  x2="368"
                  y2="82"
                  stroke={chip.pin3Out === 1 ? '#dc2626' : '#2563eb'}
                  strokeWidth="2.4"
                />
                <rect
                  x="368"
                  y="66"
                  width="44"
                  height="32"
                  rx="5"
                  fill={chip.pin3Out === 1 ? '#fee2e2' : '#eff6ff'}
                  stroke={chip.pin3Out === 1 ? '#dc2626' : '#2563eb'}
                  strokeWidth="1.8"
                />
                <text x="390" y="79" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0f172a">
                  3脚OUT
                </text>
                <text x="390" y="92" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill={chip.pin3Out === 1 ? '#dc2626' : '#1d4ed8'}>
                  {chip.pin3Out}
                </text>

                {/* Pin 7 Discharge NPN Transistor T */}
                <line x1="320" y1="138" x2="346" y2="138" stroke={chip.pin7Discharging ? '#059669' : '#94a3b8'} strokeWidth="1.8" />
                <circle
                  cx="358"
                  cy="168"
                  r="16"
                  fill={chip.pin7Discharging ? '#d1fae5' : '#f8fafc'}
                  stroke={chip.pin7Discharging ? '#059669' : '#64748b'}
                  strokeWidth="1.6"
                />
                <text x="358" y="171" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={chip.pin7Discharging ? '#065f46' : '#64748b'}>
                  T管
                </text>
                <line x1="346" y1="138" x2="346" y2="168" stroke={chip.pin7Discharging ? '#059669' : '#94a3b8'} strokeWidth="1.6" />
                <line x1="358" y1="184" x2="358" y2="202" stroke="#334155" strokeWidth="1.8" />
                <line x1="348" y1="202" x2="368" y2="202" stroke="#334155" strokeWidth="2" />
                {/* Pin 7 terminal out */}
                <line x1="374" y1="168" x2="408" y2="168" stroke={chip.pin7Discharging ? '#059669' : '#94a3b8'} strokeWidth="2" />
                <text x="394" y="156" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={chip.pin7Discharging ? '#059669' : '#64748b'}>
                  7脚DIS
                </text>
                <text x="392" y="190" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={chip.pin7Discharging ? '#059669' : '#64748b'}>
                  {chip.pin7Discharging ? '导通接地' : '截止悬空'}
                </text>
              </svg>

              <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 leading-relaxed">
                <strong>实时推理：</strong>
                {chip.explanation}
              </div>
            </div>
          </div>

          {/* Standard Zhejiang 555 Truth Table (Live Highlighted) */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4 overflow-x-auto">
            <div className="text-xs font-semibold text-slate-900 mb-2.5">
              浙江选考 555 芯片标准逻辑功能真值表（当前命中：{chip.latchAction}）
            </div>
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600">
                  <th className="border border-slate-200 py-2 px-2">4脚 (复位)</th>
                  <th className="border border-slate-200 py-2 px-2">2脚 (低触发)</th>
                  <th className="border border-slate-200 py-2 px-2">6脚 (高触发)</th>
                  <th className="border border-slate-200 py-2 px-2">3脚 (输出 Vo)</th>
                  <th className="border border-slate-200 py-2 px-2">7脚 (放电端)</th>
                  <th className="border border-slate-200 py-2 px-2">记忆口诀</th>
                </tr>
              </thead>
              <tbody>
                {truthRows.map((row) => (
                  <tr
                    key={row.idx}
                    className={
                      chip.activeRowIndex === row.idx
                        ? 'bg-teal-50 text-teal-950 font-bold'
                        : 'bg-white text-slate-600'
                    }
                  >
                    <td className="border border-slate-200 py-2 px-2 font-mono">{row.p4}</td>
                    <td className="border border-slate-200 py-2 px-2 font-mono">{row.p2}</td>
                    <td className="border border-slate-200 py-2 px-2 font-mono">{row.p6}</td>
                    <td className="border border-slate-200 py-2 px-2 font-mono">{row.p3}</td>
                    <td className="border border-slate-200 py-2 px-2">{row.p7}</td>
                    <td className="border border-slate-200 py-2 px-2">{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Interactive Pin Voltage Controls */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">555 引脚电平实测台</h4>
            <button
              type="button"
              onClick={() => setTiedMode((v) => !v)}
              className="px-2.5 py-1 text-[11px] font-semibold rounded border border-teal-300 bg-teal-50 text-teal-800 whitespace-nowrap"
            >
              {tiedMode ? '2/6脚并联(选考常见)' : '2/6脚独立调节'}
            </button>
          </div>

          {tiedMode ? (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label htmlFor="pin26-v" className="font-medium text-slate-700">
                  输入电压 V2 = V6（来回拖动看记忆！）
                </label>
                <span className="font-mono font-bold text-blue-700 tabular-nums">{v2.toFixed(1)} V</span>
              </div>
              <input
                id="pin26-v"
                type="range"
                min={0}
                max={6}
                step={0.1}
                value={v2}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  applyVoltages(val, val);
                }}
                className="w-full accent-blue-600"
              />
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => applyVoltages(1.2, 1.2)}
                  className="py-1.5 text-[11px] font-medium border border-slate-200 rounded hover:border-teal-600 hover:text-teal-700"
                >
                  低于1/3 (1.2V)
                </button>
                <button
                  type="button"
                  onClick={() => applyVoltages(3.0, 3.0)}
                  className="py-1.5 text-[11px] font-medium border border-slate-200 rounded hover:border-teal-600 hover:text-teal-700"
                >
                  中间保持 (3.0V)
                </button>
                <button
                  type="button"
                  onClick={() => applyVoltages(4.8, 4.8)}
                  className="py-1.5 text-[11px] font-medium border border-slate-200 rounded hover:border-teal-600 hover:text-teal-700"
                >
                  高于2/3 (4.8V)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="pin2-ind" className="font-medium text-slate-700">2 脚电压 V2（低触发端）</label>
                  <span className="font-mono font-bold text-blue-700 tabular-nums">{v2.toFixed(1)} V</span>
                </div>
                <input
                  id="pin2-ind"
                  type="range"
                  min={0}
                  max={6}
                  step={0.1}
                  value={v2}
                  onChange={(e) => applyVoltages(Number(e.target.value), v6)}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="pin6-ind" className="font-medium text-slate-700">6 脚电压 V6（高触发端）</label>
                  <span className="font-mono font-bold text-red-700 tabular-nums">{v6.toFixed(1)} V</span>
                </div>
                <input
                  id="pin6-ind"
                  type="range"
                  min={0}
                  max={6}
                  step={0.1}
                  value={v6}
                  onChange={(e) => applyVoltages(v2, Number(e.target.value))}
                  className="w-full accent-red-600"
                />
              </div>
            </div>
          )}

          {/* Pin 4 Forced Reset Switch */}
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={() => applyVoltages(v2, v6, !pin4ResetHigh)}
              className={`w-full py-2 px-3 text-xs font-bold rounded-lg border flex items-center justify-between ${
                pin4ResetHigh
                  ? 'bg-slate-50 border-slate-300 text-slate-800'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              <span>4 脚强制复位端 (R)</span>
              <span className="font-mono">{pin4ResetHigh ? '接 +6V（正常工作）' : '接 0V（强制清零!）'}</span>
            </button>

            {/* Optional Pin 5 Control Voltage */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">5 脚外接控制电压 V5</span>
                <button
                  type="button"
                  onClick={() => setUsePin5Control((v) => !v)}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${
                    usePin5Control
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  {usePin5Control ? '已接入' : '默认悬空'}
                </button>
              </div>
              {usePin5Control && (
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-500">
                      上限 = {v5ControlV.toFixed(1)}V · 下限 = {(v5ControlV / 2).toFixed(1)}V
                    </span>
                    <span className="font-mono font-bold text-teal-700">{v5ControlV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2.0}
                    max={5.4}
                    step={0.2}
                    value={v5ControlV}
                    onChange={(e) => setV5ControlV(Number(e.target.value))}
                    className="w-full accent-teal-700"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
          <h4 className="text-sm font-semibold text-slate-900">555 芯片为什么考这么频繁？</h4>
          <div>
            · <strong>痛点解决</strong>：如果只用普通三极管做温控，温度在 28℃ 上下 0.1℃ 波动时，继电器就会疯狂抖动烧毁触点。
          </div>
          <div>
            · <strong>555 妙用</strong>：利用 <strong>1/3 Vcc 与 2/3 Vcc 之间的保持区</strong>，可以轻松实现“低于 24℃ 启动加热，高于 30℃ 停止，24~30℃ 保持不动”的双阈值迟滞控制！
          </div>
        </div>
      </div>
    </div>
  );
}
