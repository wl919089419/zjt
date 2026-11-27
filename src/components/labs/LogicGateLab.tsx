import { useState } from 'react';
import {
  evaluateLogicGate,
  evaluateHysteresisControl,
  LogicGateType,
} from '../../lib/gtSimulations';
import { Timer555DeepPanel } from './electronics/Timer555DeepPanel';

const GATE_INFO: Record<
  LogicGateType,
  { name: string; symbol: string; expr: string; rule: string }
> = {
  AND: { name: '与门', symbol: '&', expr: 'Y = A · B', rule: '全 1 出 1，有 0 出 0' },
  OR: { name: '或门', symbol: '≥1', expr: 'Y = A + B', rule: '有 1 出 1，全 0 出 0' },
  NOT: { name: '非门', symbol: '1', expr: 'Y = Ā', rule: '输入输出相反（取反）' },
  NAND: { name: '与非门', symbol: '&', expr: 'Y = (A·B)′', rule: '全 1 出 0，有 0 出 1（通用门）' },
  NOR: { name: '或非门', symbol: '≥1', expr: 'Y = (A+B)′', rule: '全 0 出 1，有 1 出 0' },
  XOR: { name: '异或门', symbol: '=1', expr: 'Y = A ⊕ B', rule: '相异出 1，相同出 0' },
};

export function LogicGateLab() {
  const [subMode, setSubMode] = useState<'555-anatomy' | 'gates' | 'hysteresis'>('555-anatomy');
  const [gate, setGate] = useState<LogicGateType>('NAND');
  const [inputA, setInputA] = useState<0 | 1>(1);
  const [inputB, setInputB] = useState<0 | 1>(0);

  // Hysteresis 555 window control state
  const [lowerLimit, setLowerLimit] = useState<number>(24);
  const [upperLimit, setUpperLimit] = useState<number>(30);
  const [tempVal, setTempVal] = useState<number>(27);
  const [hystOutput, setHystOutput] = useState<0 | 1>(0);
  const [hystLabel, setHystLabel] = useState<string>(
    '处于区间 (24~30℃)：保持原状态（继续待机，出力=0）'
  );

  const y = evaluateLogicGate(gate, inputA, inputB);
  const info = GATE_INFO[gate];
  const isUnary = gate === 'NOT';

  const truthRows: { a: 0 | 1; b: 0 | 1; out: 0 | 1 }[] = isUnary
    ? [
        { a: 0, b: 0, out: evaluateLogicGate('NOT', 0, 0) },
        { a: 1, b: 0, out: evaluateLogicGate('NOT', 1, 0) },
      ]
    : [
        { a: 0, b: 0, out: evaluateLogicGate(gate, 0, 0) },
        { a: 0, b: 1, out: evaluateLogicGate(gate, 0, 1) },
        { a: 1, b: 0, out: evaluateLogicGate(gate, 1, 0) },
        { a: 1, b: 1, out: evaluateLogicGate(gate, 1, 1) },
      ];

  const handleTempChange = (nextVal: number) => {
    setTempVal(nextVal);
    const res = evaluateHysteresisControl(nextVal, lowerLimit, upperLimit, hystOutput);
    setHystOutput(res.output);
    setHystLabel(res.stateLabel);
  };

  return (
    <div className="space-y-5">
      {/* Top 3-Stage Curriculum Sub-Tab Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="数字电路与555实验子专题">
          {(
            [
              ['555-anatomy', '1. 555 芯片零基础解剖'],
              ['hysteresis', '2. 555 上下限区间控制实战'],
              ['gates', '3. 基本与复合逻辑门'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subMode === id}
              onClick={() => setSubMode(id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                subMode === id
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          零基础推荐先学「1. 555 芯片解剖」再练「2. 上下限区间控制」
        </span>
      </div>

      {subMode === '555-anatomy' ? (
        <Timer555DeepPanel />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Interactive Stage */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                {subMode === 'gates' ? '基本与复合逻辑门真值表实验台' : '555 双阈值迟滞（上下限区间保持）实战台'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {subMode === 'gates'
                  ? '点击输入开关切换高低电平，实时联动国标矩形逻辑符号与真值表'
                  : '来回拖动环境温度滑块，观察 555 如何利用 1/3~2/3 Vcc 记忆区间防止设备频繁启停'}
              </p>
            </div>

            <div className="p-6 blueprint-grid min-h-[380px]">
              {subMode === 'gates' ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(GATE_INFO) as LogicGateType[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGate(g)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          gate === g
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {GATE_INFO[g].name} ({g})
                      </button>
                    ))}
                  </div>

                  <div className="bg-white/95 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="flex sm:flex-col gap-4">
                      <button
                        type="button"
                        onClick={() => setInputA((v) => (v === 1 ? 0 : 1))}
                        className={`px-4 py-3 rounded-lg border font-mono text-sm font-bold transition-colors whitespace-nowrap ${
                          inputA === 1
                            ? 'bg-red-600 text-white border-red-700'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        输入 A = {inputA} ({inputA === 1 ? '高电平' : '低电平'})
                      </button>
                      {!isUnary && (
                        <button
                          type="button"
                          onClick={() => setInputB((v) => (v === 1 ? 0 : 1))}
                          className={`px-4 py-3 rounded-lg border font-mono text-sm font-bold transition-colors whitespace-nowrap ${
                            inputB === 1
                              ? 'bg-red-600 text-white border-red-700'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          输入 B = {inputB} ({inputB === 1 ? '高电平' : '低电平'})
                        </button>
                      )}
                    </div>

                    <svg viewBox="0 0 240 130" className="w-60 h-32 shrink-0" role="img" aria-label={`${info.name}逻辑符号`}>
                      <line
                        x1="10"
                        y1={isUnary ? 65 : 42}
                        x2="74"
                        y2={isUnary ? 65 : 42}
                        stroke={inputA === 1 ? '#dc2626' : '#64748b'}
                        strokeWidth="3"
                      />
                      {!isUnary && (
                        <line
                          x1="10"
                          y1="88"
                          x2="74"
                          y2="88"
                          stroke={inputB === 1 ? '#dc2626' : '#64748b'}
                          strokeWidth="3"
                        />
                      )}
                      <rect x="74" y="22" width="76" height="86" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
                      <text x="112" y="72" textAnchor="middle" fontSize="24" fontFamily="JetBrains Mono" fontWeight="700" fill="#0f172a">
                        {info.symbol}
                      </text>
                      {(gate === 'NOT' || gate === 'NAND' || gate === 'NOR') && (
                        <circle cx="157" cy="65" r="7" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
                      )}
                      <line
                        x1={gate === 'NOT' || gate === 'NAND' || gate === 'NOR' ? 164 : 150}
                        y1="65"
                        x2="230"
                        y2="65"
                        stroke={y === 1 ? '#dc2626' : '#64748b'}
                        strokeWidth="3.5"
                      />
                    </svg>

                    <div
                      className={`px-5 py-4 rounded-xl border text-center min-w-[128px] ${
                        y === 1
                          ? 'bg-red-50 border-red-300 text-red-800'
                          : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-medium">输出端 Y</div>
                      <div className="text-3xl font-mono font-bold mt-1">{y}</div>
                      <div className="text-xs font-semibold mt-0.5">{y === 1 ? '高电平 (亮)' : '低电平 (灭)'}</div>
                    </div>
                  </div>

                  <div className="bg-white/95 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-teal-700">{info.expr}</span>
                    <span className="text-slate-600">口诀：{info.rule}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="bg-white/95 border border-slate-200 rounded-xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                      <span className="text-slate-600">555 芯片 / 迟滞比较器双阈值特性曲线（回差防抖动）</span>
                      <span
                        className={`font-bold px-2.5 py-0.5 rounded ${
                          hystOutput === 1 ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        当前输出：{hystOutput === 1 ? '1 (降温风机运行)' : '0 (风机待机停止)'}
                      </span>
                    </div>

                    <svg viewBox="0 0 520 185" className="w-full h-44" role="img" aria-label="双阈值迟滞回差控制曲线">
                      <line x1="45" y1="150" x2="490" y2="150" stroke="#94a3b8" strokeWidth="1.5" />
                      <line x1="45" y1="22" x2="45" y2="150" stroke="#94a3b8" strokeWidth="1.5" />

                      {(() => {
                        const mapX = (t: number) => 55 + ((t - 15) / 25) * 420;
                        const xLow = mapX(Math.min(lowerLimit, upperLimit));
                        const xHigh = mapX(Math.max(lowerLimit, upperLimit));
                        const xCurr = mapX(tempVal);
                        const yOut = hystOutput === 1 ? 45 : 132;
                        return (
                          <>
                            <rect x={xLow} y="30" width={Math.max(4, xHigh - xLow)} height="120" fill="#fef3c7" opacity="0.55" />
                            <text x={(xLow + xHigh) / 2} y="92" textAnchor="middle" fontSize="11" fontWeight="600" fill="#b45309">
                              保持原状态区间
                            </text>

                            <line x1="55" y1="132" x2={xHigh} y2="132" stroke="#475569" strokeWidth="2.5" />
                            <line x1={xLow} y1="45" x2="475" y2="45" stroke="#dc2626" strokeWidth="2.5" />

                            <line x1={xHigh} y1="132" x2={xHigh} y2="45" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
                            <line x1={xLow} y1="45" x2={xLow} y2="132" stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" />

                            <text x={xLow} y="168" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fill="#2563eb" fontWeight="700">
                              下限 {lowerLimit}℃
                            </text>
                            <text x={xHigh} y="168" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fill="#dc2626" fontWeight="700">
                              上限 {upperLimit}℃
                            </text>

                            <circle cx={xCurr} cy={yOut} r="8" fill={hystOutput === 1 ? '#dc2626' : '#0f172a'} stroke="#ffffff" strokeWidth="2.5" />
                            <text x={xCurr} y={yOut - 13} textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="#0f172a">
                              {tempVal}℃
                            </text>
                          </>
                        );
                      })()}
                      <text x="14" y="49" fontSize="11" fontFamily="JetBrains Mono" fill="#dc2626" fontWeight="700">
                        1
                      </text>
                      <text x="14" y="136" fontSize="11" fontFamily="JetBrains Mono" fill="#475569" fontWeight="700">
                        0
                      </text>
                    </svg>

                    <div className="mt-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                      {hystLabel}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="hyst-temp" className="font-medium text-slate-700">
                        来回拖动当前环境温度，观察进入区间时如何「记忆并保持」原状态
                      </label>
                      <span className="font-mono font-bold text-teal-700 tabular-nums">{tempVal} ℃</span>
                    </div>
                    <input
                      id="hyst-temp"
                      type="range"
                      min={16}
                      max={38}
                      value={tempVal}
                      onChange={(e) => handleTempChange(Number(e.target.value))}
                      className="w-full accent-teal-700"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Truth Table / Threshold Controls */}
          <div className="lg:col-span-4 space-y-4">
            {subMode === 'gates' ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">{info.name} 实时真值表</h4>
                <table className="w-full text-center text-xs font-mono border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600">
                      <th className="border border-slate-200 py-2">输入 A</th>
                      {!isUnary && <th className="border border-slate-200 py-2">输入 B</th>}
                      <th className="border border-slate-200 py-2">输出 Y</th>
                    </tr>
                  </thead>
                  <tbody>
                    {truthRows.map((row, idx) => {
                      const isCurrentRow = isUnary
                        ? row.a === inputA
                        : row.a === inputA && row.b === inputB;
                      return (
                        <tr
                          key={idx}
                          className={
                            isCurrentRow
                              ? 'bg-teal-50 text-teal-900 font-bold'
                              : 'bg-white text-slate-700'
                          }
                        >
                          <td className="border border-slate-200 py-2.5">{row.a}</td>
                          {!isUnary && <td className="border border-slate-200 py-2.5">{row.b}</td>}
                          <td className="border border-slate-200 py-2.5">{row.out}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-xs text-slate-600 leading-relaxed">
                  浙江选考画图常考「用与非门替代非门」：将与非门两个输入端短接（A=B），观察上表 A=B=0 输出 1、A=B=1 输出 0，即等效为非门。
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">上下限阈值设定</h4>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="hyst-low" className="text-slate-700 font-medium">
                      下限阈值 (停止点)
                    </label>
                    <span className="font-mono font-bold text-blue-700 tabular-nums">{lowerLimit} ℃</span>
                  </div>
                  <input
                    id="hyst-low"
                    type="range"
                    min={18}
                    max={28}
                    value={lowerLimit}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLowerLimit(v);
                      if (v >= upperLimit) setUpperLimit(v + 2);
                    }}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="hyst-high" className="text-slate-700 font-medium">
                      上限阈值 (启动点)
                    </label>
                    <span className="font-mono font-bold text-red-700 tabular-nums">{upperLimit} ℃</span>
                  </div>
                  <input
                    id="hyst-high"
                    type="range"
                    min={24}
                    max={36}
                    value={upperLimit}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setUpperLimit(v);
                      if (v <= lowerLimit) setLowerLimit(v - 2);
                    }}
                    className="w-full accent-red-600"
                  />
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-1.5 leading-relaxed">
                  <div className="font-semibold text-slate-800">555 芯片选考速记：</div>
                  <div>· 2脚 &lt; 1/3 Vcc，6脚 &lt; 2/3 Vcc → 3脚出 1</div>
                  <div>· 2脚 &gt; 1/3 Vcc，6脚 &gt; 2/3 Vcc → 3脚出 0</div>
                  <div>· 介于 1/3 ~ 2/3 Vcc 之间 → 3脚保持原态</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
