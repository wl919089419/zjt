import { useState } from 'react';
import {
  solveDiodeCircuit,
  solveDiodeClampGate,
  DiodeKind,
} from '../../../lib/gtSimulations';

export function DiodePanel() {
  const [subTab, setSubTab] = useState<'single' | 'clamp'>('single');
  const [kind, setKind] = useState<DiodeKind>('silicon');
  const [sourceV, setSourceV] = useState<number>(5.0);
  const [forwardBiased, setForwardBiased] = useState<boolean>(true);

  const [inA, setInA] = useState<0 | 1>(1);
  const [inB, setInB] = useState<0 | 1>(0);

  const singleRes = solveDiodeCircuit({
    kind,
    sourceV,
    forwardBiased,
  });
  const clampRes = solveDiodeClampGate(inA, inB);

  const handleKindChange = (next: DiodeKind) => {
    setKind(next);
    if (next === 'zener') {
      setForwardBiased(false); // Zener normally operates in reverse breakdown
      setSourceV(5.5);
    } else {
      setForwardBiased(true);
      setSourceV(5.0);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Diode Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">二极管单向导电与高低电平钳位实验</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              掌握阳极(A)/阴极(K)识别、导通门槛压降、稳压管反接特性及二极管如何决定节点高低电平
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="二极管实验模式">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'single'}
              onClick={() => setSubTab('single')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'single'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              单管特性与稳压
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'clamp'}
              onClick={() => setSubTab('clamp')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'clamp'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              二极管线与钳位
            </button>
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          {subTab === 'single' ? (
            <>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['silicon', '普通硅二极管 (0.7V)'],
                    ['led', '发光二极管 LED (2.0V)'],
                    ['zener', '稳压二极管 (反接 3.3V)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleKindChange(id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      kind === id
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
                <svg viewBox="0 0 540 235" className="w-full h-56" role="img" aria-label="二极管伏安特性与偏置电路图">
                  {/* Voltage Source on Left */}
                  <line x1="70" y1="45" x2="70" y2="98" stroke="#dc2626" strokeWidth="2.5" />
                  <line x1="52" y1="98" x2="88" y2="98" stroke="#dc2626" strokeWidth="3" />
                  <line x1="60" y1="112" x2="80" y2="112" stroke="#334155" strokeWidth="3" />
                  <line x1="70" y1="112" x2="70" y2="195" stroke="#334155" strokeWidth="2.5" />
                  <text x="20" y="96" fontSize="11" fontWeight="700" fill="#dc2626">+</text>
                  <text x="20" y="122" fontSize="11" fontWeight="700" fill="#334155">−</text>
                  <text x="16" y="152" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="#0f172a">
                    {sourceV.toFixed(1)}V
                  </text>

                  {/* Top wire + Series Resistor R */}
                  <line
                    x1="70"
                    y1="45"
                    x2="180"
                    y2="45"
                    stroke={singleRes.conducting ? '#dc2626' : '#64748b'}
                    strokeWidth="2.4"
                    className={singleRes.conducting ? 'animate-signal-flow' : ''}
                  />
                  <rect x="180" y="34" width="66" height="22" rx="3" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
                  <text x="213" y="25" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">
                    限流 R=330Ω
                  </text>
                  <text x="213" y="49" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="#0f172a">
                    UR={singleRes.resistorDropV}V
                  </text>

                  <line
                    x1="246"
                    y1="45"
                    x2="370"
                    y2="45"
                    stroke={singleRes.conducting ? '#dc2626' : '#64748b'}
                    strokeWidth="2.4"
                    className={singleRes.conducting ? 'animate-signal-flow' : ''}
                  />

                  {/* Output Probe Node P */}
                  <circle cx="370" cy="45" r="5" fill="#2563eb" />
                  <line x1="370" y1="45" x2="465" y2="45" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="4 3" />
                  <text x="472" y="42" fontSize="11" fontWeight="700" fill="#1d4ed8">输出点 P</text>
                  <text x="472" y="58" fontSize="12" fontFamily="JetBrains Mono" fontWeight="700" fill="#1d4ed8">
                    {singleRes.outputNodeV}V
                  </text>

                  {/* Vertical Diode Branch */}
                  <line
                    x1="370"
                    y1="45"
                    x2="370"
                    y2="92"
                    stroke={singleRes.conducting ? '#059669' : '#64748b'}
                    strokeWidth="2.4"
                    className={singleRes.conducting ? 'animate-signal-flow' : ''}
                  />

                  {/* Diode Symbol (Forward: triangle points DOWN from + to GND; Reverse: triangle points UP) */}
                  {forwardBiased ? (
                    <g>
                      <polygon
                        points="350,92 390,92 370,132"
                        fill={
                          singleRes.conducting
                            ? kind === 'led'
                              ? '#fde047'
                              : '#d1fae5'
                            : '#f1f5f9'
                        }
                        stroke={singleRes.conducting ? '#059669' : '#334155'}
                        strokeWidth="2.2"
                      />
                      {/* Cathode bar at bottom */}
                      {kind === 'zener' ? (
                        <polyline points="346,125 352,132 388,132 394,139" fill="none" stroke="#0f172a" strokeWidth="2.4" />
                      ) : (
                        <line x1="350" y1="132" x2="390" y2="132" stroke="#0f172a" strokeWidth="2.6" />
                      )}
                      <text x="330" y="96" textAnchor="end" fontSize="11" fontWeight="700" fill="#dc2626">阳极 A(+)</text>
                      <text x="330" y="138" textAnchor="end" fontSize="11" fontWeight="700" fill="#334155">阴极 K(−)</text>
                    </g>
                  ) : (
                    <g>
                      {/* Reverse: Cathode bar at top, Triangle pointing UP */}
                      {kind === 'zener' ? (
                        <polyline points="346,85 352,92 388,92 394,99" fill="none" stroke="#0f172a" strokeWidth="2.4" />
                      ) : (
                        <line x1="350" y1="92" x2="390" y2="92" stroke="#0f172a" strokeWidth="2.6" />
                      )}
                      <polygon
                        points="370,92 350,132 390,132"
                        fill={singleRes.conducting ? '#dbeafe' : '#f1f5f9'}
                        stroke={singleRes.conducting ? '#2563eb' : '#334155'}
                        strokeWidth="2.2"
                      />
                      <text x="330" y="96" textAnchor="end" fontSize="11" fontWeight="700" fill="#334155">阴极 K(−)</text>
                      <text x="330" y="138" textAnchor="end" fontSize="11" fontWeight="700" fill="#dc2626">阳极 A(+)</text>
                    </g>
                  )}

                  {/* LED light rays when conducting */}
                  {kind === 'led' && singleRes.conducting && (
                    <g stroke="#d97706" strokeWidth="2" strokeLinecap="round">
                      <line x1="398" y1="102" x2="416" y2="90" />
                      <line x1="402" y1="116" x2="422" y2="106" />
                      <text x="428" y="106" fontSize="11" fontWeight="700" fill="#b45309">发光！</text>
                    </g>
                  )}

                  {/* Current readout next to diode */}
                  <text x="404" y="138" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill={singleRes.conducting ? '#059669' : '#64748b'}>
                    I = {singleRes.currentMa} mA
                  </text>

                  {/* Bottom return wire to GND */}
                  <line
                    x1="370"
                    y1="132"
                    x2="370"
                    y2="195"
                    stroke={singleRes.conducting ? '#059669' : '#334155'}
                    strokeWidth="2.4"
                    className={singleRes.conducting ? 'animate-signal-flow' : ''}
                  />
                  <line x1="70" y1="195" x2="370" y2="195" stroke="#334155" strokeWidth="2.4" />
                  <text x="220" y="214" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fill="#475569">
                    参考地 GND (0V)
                  </text>
                </svg>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">原理分析：</strong>
                {singleRes.explanation}
              </div>
            </>
          ) : (
            <>
              <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
                <svg viewBox="0 0 540 245" className="w-full h-56" role="img" aria-label="二极管线与钳位电路原理图">
                  {/* Top +6V rail */}
                  <line x1="160" y1="24" x2="420" y2="24" stroke="#dc2626" strokeWidth="2.5" />
                  <text x="290" y="16" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">
                    +6V (Vcc)
                  </text>

                  {/* Pull-up Resistor R */}
                  <line x1="290" y1="24" x2="290" y2="48" stroke="#dc2626" strokeWidth="2" />
                  <rect x="278" y="48" width="24" height="44" rx="3" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
                  <text x="312" y="74" fontSize="11" fontFamily="JetBrains Mono" fill="#475569">上拉电阻 R</text>
                  <line
                    x1="290"
                    y1="92"
                    x2="290"
                    y2="130"
                    stroke={clampRes.d1Conducting || clampRes.d2Conducting ? '#2563eb' : '#dc2626'}
                    strokeWidth="2.4"
                    className={clampRes.d1Conducting || clampRes.d2Conducting ? 'animate-signal-flow' : ''}
                  />

                  {/* Common Node P */}
                  <circle cx="290" cy="130" r="6" fill={clampRes.nodePV > 3 ? '#dc2626' : '#2563eb'} />
                  <line x1="290" y1="130" x2="425" y2="130" stroke={clampRes.nodePV > 3 ? '#dc2626' : '#2563eb'} strokeWidth="2.4" />
                  <rect
                    x="425"
                    y="108"
                    width="102"
                    height="44"
                    rx="6"
                    fill={clampRes.nodePV > 3 ? '#fef2f2' : '#eff6ff'}
                    stroke={clampRes.nodePV > 3 ? '#dc2626' : '#2563eb'}
                    strokeWidth="1.8"
                  />
                  <text x="476" y="126" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                    公共点 P：{clampRes.nodePV.toFixed(1)}V
                  </text>
                  <text
                    x="476"
                    y="143"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={clampRes.nodePV > 3 ? '#dc2626' : '#1d4ed8'}
                  >
                    {clampRes.logicLevel}
                  </text>

                  {/* Branch A: D1 pointing LEFT from P to InA */}
                  <line
                    x1="290"
                    y1="130"
                    x2="225"
                    y2="130"
                    stroke={clampRes.d1Conducting ? '#2563eb' : '#94a3b8'}
                    strokeWidth="2.2"
                  />
                  <line
                    x1="225"
                    y1="130"
                    x2="225"
                    y2="105"
                    stroke={clampRes.d1Conducting ? '#2563eb' : '#94a3b8'}
                    strokeWidth="2.2"
                  />
                  <line
                    x1="225"
                    y1="105"
                    x2="185"
                    y2="105"
                    stroke={clampRes.d1Conducting ? '#2563eb' : '#94a3b8'}
                    strokeWidth="2.2"
                    className={clampRes.d1Conducting ? 'animate-signal-flow' : ''}
                  />
                  {/* D1 symbol pointing left (Anode right, Cathode left) */}
                  <polygon
                    points="185,91 185,119 155,105"
                    fill={clampRes.d1Conducting ? '#bfdbfe' : '#f1f5f9'}
                    stroke={clampRes.d1Conducting ? '#2563eb' : '#475569'}
                    strokeWidth="2"
                  />
                  <line x1="155" y1="91" x2="155" y2="119" stroke="#0f172a" strokeWidth="2.5" />
                  <text x="170" y="84" textAnchor="middle" fontSize="10" fontWeight="700" fill={clampRes.d1Conducting ? '#1d4ed8' : '#64748b'}>
                    D1 ({clampRes.d1Conducting ? '导通' : '截止'})
                  </text>
                  <line
                    x1="155"
                    y1="105"
                    x2="102"
                    y2="105"
                    stroke={inA === 1 ? '#dc2626' : '#2563eb'}
                    strokeWidth="2.2"
                    className={clampRes.d1Conducting ? 'animate-signal-flow' : ''}
                  />
                  <rect x="20" y="88" width="82" height="34" rx="5" fill={inA === 1 ? '#fef2f2' : '#eff6ff'} stroke={inA === 1 ? '#dc2626' : '#2563eb'} strokeWidth="1.6" />
                  <text x="61" y="109" textAnchor="middle" fontSize="11" fontWeight="700" fill={inA === 1 ? '#dc2626' : '#1d4ed8'}>
                    A = {inA === 1 ? '6V (1)' : '0V (0)'}
                  </text>

                  {/* Branch B: D2 pointing LEFT from P to InB */}
                  <line
                    x1="225"
                    y1="130"
                    x2="225"
                    y2="175"
                    stroke={clampRes.d2Conducting ? '#2563eb' : '#94a3b8'}
                    strokeWidth="2.2"
                  />
                  <line
                    x1="225"
                    y1="175"
                    x2="185"
                    y2="175"
                    stroke={clampRes.d2Conducting ? '#2563eb' : '#94a3b8'}
                    strokeWidth="2.2"
                    className={clampRes.d2Conducting ? 'animate-signal-flow' : ''}
                  />
                  <polygon
                    points="185,161 185,189 155,175"
                    fill={clampRes.d2Conducting ? '#bfdbfe' : '#f1f5f9'}
                    stroke={clampRes.d2Conducting ? '#2563eb' : '#475569'}
                    strokeWidth="2"
                  />
                  <line x1="155" y1="161" x2="155" y2="189" stroke="#0f172a" strokeWidth="2.5" />
                  <text x="170" y="206" textAnchor="middle" fontSize="10" fontWeight="700" fill={clampRes.d2Conducting ? '#1d4ed8' : '#64748b'}>
                    D2 ({clampRes.d2Conducting ? '导通' : '截止'})
                  </text>
                  <line
                    x1="155"
                    y1="175"
                    x2="102"
                    y2="175"
                    stroke={inB === 1 ? '#dc2626' : '#2563eb'}
                    strokeWidth="2.2"
                    className={clampRes.d2Conducting ? 'animate-signal-flow' : ''}
                  />
                  <rect x="20" y="158" width="82" height="34" rx="5" fill={inB === 1 ? '#fef2f2' : '#eff6ff'} stroke={inB === 1 ? '#dc2626' : '#2563eb'} strokeWidth="1.6" />
                  <text x="61" y="179" textAnchor="middle" fontSize="11" fontWeight="700" fill={inB === 1 ? '#dc2626' : '#1d4ed8'}>
                    B = {inB === 1 ? '6V (1)' : '0V (0)'}
                  </text>
                </svg>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">钳位判电位规律：</strong>
                {clampRes.explanation}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right Control Deck */}
      <div className="lg:col-span-4 space-y-4">
        {subTab === 'single' ? (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">偏置与电压调节</h4>
              <span
                className={`px-2 py-0.5 text-xs font-bold rounded border ${
                  singleRes.conducting
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-slate-100 text-slate-700 border-slate-300'
                }`}
              >
                {singleRes.conducting ? '导通' : '截止'}
              </span>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">二极管接入方向</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForwardBiased(true)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors ${
                    forwardBiased
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  正向偏置 (A接+)
                </button>
                <button
                  type="button"
                  onClick={() => setForwardBiased(false)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors ${
                    !forwardBiased
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  反向偏置 (K接+)
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="diode-vin" className="font-medium text-slate-700">
                  直流电源电压 Vin
                </label>
                <span className="font-mono font-bold text-teal-700 tabular-nums">
                  {sourceV.toFixed(1)} V
                </span>
              </div>
              <input
                id="diode-vin"
                type="range"
                min={0}
                max={6}
                step={0.1}
                value={sourceV}
                onChange={(e) => setSourceV(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">工作状态</span>
                <span className="font-semibold text-slate-900">{singleRes.stateLabel}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">二极管两端压降 Ud</span>
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {singleRes.diodeDropV} V
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">回路电流 I</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {singleRes.currentMa} mA
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">切换输入端高低电平</h4>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setInA((v) => (v === 1 ? 0 : 1))}
                className={`w-full py-2.5 px-4 text-xs font-bold rounded-lg border flex items-center justify-between ${
                  inA === 1
                    ? 'bg-red-50 border-red-300 text-red-800'
                    : 'bg-blue-50 border-blue-300 text-blue-800'
                }`}
              >
                <span>输入端 A</span>
                <span className="font-mono">{inA === 1 ? '+6V · 高电平 (1)' : '0V · 低电平 (0)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setInB((v) => (v === 1 ? 0 : 1))}
                className={`w-full py-2.5 px-4 text-xs font-bold rounded-lg border flex items-center justify-between ${
                  inB === 1
                    ? 'bg-red-50 border-red-300 text-red-800'
                    : 'bg-blue-50 border-blue-300 text-blue-800'
                }`}
              >
                <span>输入端 B</span>
                <span className="font-mono">{inB === 1 ? '+6V · 高电平 (1)' : '0V · 低电平 (0)'}</span>
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <div className="font-semibold text-slate-900">浙江选考秒杀口诀：</div>
              <div>· 二极管箭头指向哪边，就是电流允许流向哪边。</div>
              <div>· 硅管导通后相当于一个 0.7V 的小电池，把节点电位“钉死（钳位）”在低电位 + 0.7V。</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
