import { useState } from 'react';
import {
  solveTransistorDetailed,
  TransistorPolarity,
} from '../../../lib/gtSimulations';

export function TransistorDeepPanel() {
  const [polarity, setPolarity] = useState<TransistorPolarity>('NPN');
  const [vinBaseV, setVinBaseV] = useState<number>(1.8);
  const [rcKOhm, setRcKOhm] = useState<number>(0.5);

  const st = solveTransistorDetailed({
    polarity,
    vcc: 6,
    vinBaseV,
    rcKOhm,
  });

  const handlePolaritySwitch = (next: TransistorPolarity) => {
    setPolarity(next);
    // Start in active region for immediate intuition when switching
    setVinBaseV(next === 'NPN' ? 1.8 : 4.2);
  };

  const regionBadge =
    st.region === '饱和导通'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
      : st.region === '放大'
        ? 'bg-amber-50 text-amber-800 border-amber-300'
        : 'bg-slate-100 text-slate-700 border-slate-300';

  // Map Q-point onto Output Characteristic Curve (Vce: 0..6V on X, Ic: 0..15mA on Y)
  const plotX = (vce: number) => 42 + (Math.max(0, Math.min(6, vce)) / 6) * 185;
  const plotY = (ic: number) => 136 - (Math.max(0, Math.min(15, ic)) / 15) * 106;

  const qx = plotX(st.vceOrVecV);
  const qy = plotY(st.icMa);
  const satY = plotY(st.icSatMa);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Dual View: NPN/PNP Detailed Circuit + Ic-Vce Characteristic Curve */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">NPN 与 PNP 三极管结构及三大工作状态剖析</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              切换 NPN/PNP 观察发射极箭头与电流方向，拖动基极驱动电压观察 Q 点在截止、放大、饱和区移动
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="三极管极性选择">
            <button
              type="button"
              role="tab"
              aria-selected={polarity === 'NPN'}
              onClick={() => handlePolaritySwitch('NPN')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                polarity === 'NPN'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              NPN 硅管（高导通）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={polarity === 'PNP'}
              onClick={() => handlePolaritySwitch('PNP')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                polarity === 'PNP'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PNP 硅管（低导通）
            </button>
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* Detailed Circuit Schematic */}
            <div className="md:col-span-7 bg-white/95 border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500 mb-1 flex items-center justify-between">
                <span>{polarity} 共发射极电路（注意箭头方向与 C/B/E 电位）</span>
                <span className="font-mono text-slate-700">Vcc = 6.0V</span>
              </div>

              <svg viewBox="0 0 320 245" className="w-full h-56" role="img" aria-label={`${polarity} 三极管工作状态电路图`}>
                {/* Top +6V rail */}
                <line x1="30" y1="22" x2="290" y2="22" stroke="#dc2626" strokeWidth="2.4" />
                <text x="34" y="15" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">+6V</text>
                {/* Bottom GND rail */}
                <line x1="30" y1="226" x2="290" y2="226" stroke="#334155" strokeWidth="2.4" />
                <text x="34" y="241" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">GND (0V)</text>

                {/* Base input drive -> Rb -> Base */}
                <rect x="14" y="108" width="52" height="32" rx="5" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.5" />
                <text x="40" y="121" textAnchor="middle" fontSize="9.5" fill="#1e40af">输入 Vin</text>
                <text x="40" y="134" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="#1d4ed8">
                  {vinBaseV.toFixed(1)}V
                </text>

                <line
                  x1="66"
                  y1="124"
                  x2="148"
                  y2="124"
                  stroke={st.ibMa > 0 ? '#dc2626' : '#64748b'}
                  strokeWidth="2.2"
                  className={st.ibMa > 0 ? 'animate-signal-flow' : ''}
                />
                <rect x="82" y="114" width="42" height="20" rx="2" fill="#ffffff" stroke="#334155" strokeWidth="1.4" />
                <text x="103" y="108" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">Rb 10k</text>
                <text x="103" y="148" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fontWeight="700" fill="#2563eb">
                  Vb={st.vbV}V
                </text>

                {/* Transistor Body Circle */}
                <circle
                  cx="176"
                  cy="124"
                  r="28"
                  fill={
                    st.region === '饱和导通'
                      ? '#ecfdf5'
                      : st.region === '放大'
                        ? '#fffbeb'
                        : '#f8fafc'
                  }
                  stroke={st.region === '饱和导通' ? '#059669' : '#1e293b'}
                  strokeWidth="2"
                />
                <line x1="162" y1="108" x2="162" y2="140" stroke="#0f172a" strokeWidth="3" />
                <line x1="148" y1="124" x2="162" y2="124" stroke="#0f172a" strokeWidth="2" />
                <text x="137" y="117" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">B</text>

                {polarity === 'NPN' ? (
                  <g>
                    {/* Top leg: Collector (C) */}
                    <line x1="162" y1="115" x2="192" y2="96" stroke="#0f172a" strokeWidth="2" />
                    <text x="200" y="96" fontSize="10.5" fontWeight="700" fill="#0f172a">C</text>
                    {/* Bottom leg: Emitter (E) with OUTWARD arrow */}
                    <line x1="162" y1="133" x2="192" y2="152" stroke="#0f172a" strokeWidth="2" />
                    <polygon points="191,152 180,151 185,142" fill="#dc2626" />
                    <text x="200" y="160" fontSize="10.5" fontWeight="700" fill="#dc2626">E (箭头朝外)</text>

                    {/* Upper Collector Load Rc */}
                    <line x1="192" y1="22" x2="192" y2="42" stroke="#334155" strokeWidth="2" />
                    <rect x="180" y="42" width="24" height="36" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.6" />
                    <text x="212" y="63" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">Rc={rcKOhm}kΩ</text>
                    <line
                      x1="192"
                      y1="78"
                      x2="192"
                      y2="96"
                      stroke={st.icMa > 0 ? '#059669' : '#334155'}
                      strokeWidth="2.2"
                      className={st.icMa > 0 ? 'animate-signal-flow' : ''}
                    />

                    {/* Output Probe at Collector C (y=86) */}
                    <circle cx="192" cy="86" r="4.5" fill="#2563eb" />
                    <line x1="192" y1="86" x2="236" y2="86" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 2" />
                    <text x="240" y="83" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#1d4ed8">
                      Vc={st.vcV}V
                    </text>
                    <text x="240" y="97" fontSize="10" fontWeight="700" fill={st.vcV > 3 ? '#dc2626' : '#059669'}>
                      {st.collectorLevel}
                    </text>

                    {/* Emitter directly to GND */}
                    <line
                      x1="192"
                      y1="152"
                      x2="192"
                      y2="226"
                      stroke={st.icMa > 0 ? '#059669' : '#334155'}
                      strokeWidth="2.2"
                      className={st.icMa > 0 ? 'animate-signal-flow' : ''}
                    />
                    <text x="202" y="206" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">Ve=0.0V</text>
                  </g>
                ) : (
                  <g>
                    {/* PNP: Top leg = Emitter (E) connected to +6V with INWARD arrow */}
                    <line x1="162" y1="115" x2="192" y2="96" stroke="#0f172a" strokeWidth="2" />
                    <polygon points="166,113 177,112 172,103" fill="#0f766e" />
                    <text x="200" y="96" fontSize="10.5" fontWeight="700" fill="#0f766e">E (箭头朝内)</text>
                    <line
                      x1="192"
                      y1="22"
                      x2="192"
                      y2="96"
                      stroke={st.icMa > 0 ? '#0f766e' : '#334155'}
                      strokeWidth="2.2"
                      className={st.icMa > 0 ? 'animate-signal-flow' : ''}
                    />
                    <text x="202" y="45" fontSize="10" fontFamily="JetBrains Mono" fill="#dc2626">Ve=6.0V</text>

                    {/* Bottom leg = Collector (C) through Rc to GND */}
                    <line x1="162" y1="133" x2="192" y2="152" stroke="#0f172a" strokeWidth="2" />
                    <text x="200" y="156" fontSize="10.5" fontWeight="700" fill="#0f172a">C</text>
                    <line
                      x1="192"
                      y1="152"
                      x2="192"
                      y2="174"
                      stroke={st.icMa > 0 ? '#0f766e' : '#334155'}
                      strokeWidth="2.2"
                      className={st.icMa > 0 ? 'animate-signal-flow' : ''}
                    />
                    <rect x="180" y="174" width="24" height="34" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.6" />
                    <text x="212" y="195" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">Rc={rcKOhm}kΩ</text>
                    <line x1="192" y1="208" x2="192" y2="226" stroke="#334155" strokeWidth="2" />

                    {/* Output Probe at Collector C (y=162) */}
                    <circle cx="192" cy="162" r="4.5" fill="#2563eb" />
                    <line x1="192" y1="162" x2="236" y2="162" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 2" />
                    <text x="240" y="159" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="700" fill="#1d4ed8">
                      Vc={st.vcV}V
                    </text>
                    <text x="240" y="173" fontSize="10" fontWeight="700" fill={st.vcV > 3 ? '#dc2626' : '#059669'}>
                      {st.collectorLevel}
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* Live Ic - Vce Output Characteristic & Load Line */}
            <div className="md:col-span-5 bg-white/95 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div className="text-xs font-medium text-slate-700 mb-1">
                输出特性曲线与工作点 Q ({polarity === 'NPN' ? 'Ic - Vce' : 'Ic - Vec'})
              </div>

              <svg viewBox="0 0 250 172" className="w-full h-44" role="img" aria-label="三极管三态输出特性曲线图">
                {/* Saturation zone shading */}
                <rect x="42" y="25" width="24" height="111" fill="#d1fae5" opacity="0.65" />
                <text x="54" y="38" textAnchor="middle" fontSize="8.5" fill="#065f46" fontWeight="700">饱和区</text>

                {/* Cutoff zone shading */}
                <rect x="42" y="124" width="188" height="12" fill="#e2e8f0" opacity="0.85" />
                <text x="155" y="133" textAnchor="middle" fontSize="8.5" fill="#475569" fontWeight="700">截止区 (Ic≈0)</text>

                {/* Active zone label */}
                <text x="145" y="68" textAnchor="middle" fontSize="9.5" fill="#b45309" fontWeight="700">放大区 (Ic = β·Ib)</text>

                {/* Axes */}
                <line x1="42" y1="136" x2="236" y2="136" stroke="#334155" strokeWidth="1.5" />
                <line x1="42" y1="22" x2="42" y2="136" stroke="#334155" strokeWidth="1.5" />
                <text x="16" y="28" fontSize="9" fontFamily="JetBrains Mono" fill="#475569">Ic</text>
                <text x="42" y="149" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fill="#64748b">0</text>
                <text x="227" y="149" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono" fill="#64748b">6V</text>
                <text x="138" y="164" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  {polarity === 'NPN' ? 'Vce (V)' : 'Vec (V)'}
                </text>

                {/* DC Load Line from (0, IcSat) to (6V, 0) */}
                <line
                  x1={plotX(0)}
                  y1={satY}
                  x2={plotX(6)}
                  y2={plotY(0)}
                  stroke="#2563eb"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />

                {/* Operating Point Q */}
                <circle cx={qx} cy={qy} r="6.5" fill="#dc2626" stroke="#ffffff" strokeWidth="2" />
                <text
                  x={qx > 150 ? qx - 10 : qx + 10}
                  y={Math.max(36, Math.min(118, qy - 8))}
                  textAnchor={qx > 150 ? 'end' : 'start'}
                  fontSize="10"
                  fontFamily="JetBrains Mono"
                  fontWeight="700"
                  fill="#dc2626"
                >
                  Q({st.vceOrVecV}V, {st.icMa}mA)
                </text>
              </svg>

              <div className="text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 tabular-nums">
                {st.formulaSummary}
              </div>
            </div>
          </div>

          {/* Three-State Comparison Summary Table */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4 overflow-x-auto">
            <div className="text-xs font-semibold text-slate-800 mb-2.5">
              三极管三大工作状态速查表（当前高亮：{st.region}）
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600">
                  <th className="border border-slate-200 py-2 px-3">工作状态</th>
                  <th className="border border-slate-200 py-2 px-3">发射结 / 集电结</th>
                  <th className="border border-slate-200 py-2 px-3">电流关系</th>
                  <th className="border border-slate-200 py-2 px-3">开关等效 & 集电极电平</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    region: '截止',
                    junc: '发射结反偏 · 集电结反偏',
                    curr: 'Ib = 0, Ic = 0',
                    equiv:
                      polarity === 'NPN'
                        ? '开关断开 · Vc ≈ 6.0V (高电平)'
                        : '开关断开 · Vc ≈ 0.0V (低电平)',
                  },
                  {
                    region: '放大',
                    junc: '发射结正偏 · 集电结反偏',
                    curr: 'Ic = β · Ib（线性放大）',
                    equiv: '受控可变电阻 · Vc 随 Ib 连续变化',
                  },
                  {
                    region: '饱和导通',
                    junc: '发射结正偏 · 集电结正偏',
                    curr: 'Ic 达上限（Ic < β · Ib）',
                    equiv:
                      polarity === 'NPN'
                        ? '开关闭合 · Vc ≈ 0.2V (低电平)'
                        : '开关闭合 · Vc ≈ 5.8V (高电平)',
                  },
                ].map((row) => (
                  <tr
                    key={row.region}
                    className={
                      st.region === row.region
                        ? 'bg-teal-50/80 text-teal-950 font-semibold'
                        : 'bg-white text-slate-600'
                    }
                  >
                    <td className="border border-slate-200 py-2 px-3 whitespace-nowrap">{row.region}</td>
                    <td className="border border-slate-200 py-2 px-3">{row.junc}</td>
                    <td className="border border-slate-200 py-2 px-3 font-mono">{row.curr}</td>
                    <td className="border border-slate-200 py-2 px-3">{row.equiv}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Control & NPN/PNP Comparison Deck */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">工作点实时控制</h4>
            <span className={`px-2.5 py-0.5 text-xs font-bold rounded border ${regionBadge}`}>
              {st.region}
            </span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="deep-vin" className="font-medium text-slate-700">
                基极驱动电压 Vin
              </label>
              <span className="font-mono font-bold text-blue-700 tabular-nums">
                {vinBaseV.toFixed(1)} V
              </span>
            </div>
            <input
              id="deep-vin"
              type="range"
              min={0}
              max={6}
              step={0.1}
              value={vinBaseV}
              onChange={(e) => setVinBaseV(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="flex gap-1.5 mt-2">
              {(polarity === 'NPN'
                ? [
                    { label: '截止 (0.2V)', v: 0.2 },
                    { label: '放大 (1.8V)', v: 1.8 },
                    { label: '饱和 (4.5V)', v: 4.5 },
                  ]
                : [
                    { label: '截止 (5.8V)', v: 5.8 },
                    { label: '放大 (4.2V)', v: 4.2 },
                    { label: '饱和 (1.2V)', v: 1.2 },
                  ]
              ).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setVinBaseV(preset.v)}
                  className="flex-1 py-1 text-[11px] font-medium border border-slate-200 rounded hover:border-teal-600 hover:text-teal-700 whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="deep-rc" className="font-medium text-slate-700">
                集电极负载电阻 Rc
              </label>
              <span className="font-mono font-bold text-teal-700 tabular-nums">
                {rcKOhm.toFixed(1)} kΩ
              </span>
            </div>
            <input
              id="deep-rc"
              type="range"
              min={0.3}
              max={2.0}
              step={0.1}
              value={rcKOhm}
              onChange={(e) => setRcKOhm(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">发射结 / 集电结状态</span>
              <span className="font-semibold text-slate-900">
                {st.emitterJunction} / {st.collectorJunction}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">三极电位 (Vb / Ve / Vc)</span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                {st.vbV}V / {st.veV}V / {st.vcV}V
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">开关等效模型</span>
              <span className="font-semibold text-slate-900">{st.switchEquiv}</span>
            </div>
          </div>

          <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
            {st.examRule}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
          <h4 className="text-sm font-semibold text-slate-900">一眼区分 NPN 与 PNP 口诀</h4>
          <div>· <strong>看箭头</strong>：箭头朝外是 <strong>NPN</strong>，箭头朝内是 <strong>PNP</strong>（箭头指向即为发射极 E 及导通电流方向）。</div>
          <div>· <strong>看触发</strong>：NPN「高电位导通、高入低出」；PNP「低电位导通、低入高出」。</div>
        </div>
      </div>
    </div>
  );
}
