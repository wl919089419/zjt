import { useState } from 'react';
import {
  solveComplexLevelChain,
  ComplexCircuitPresetId,
  ProbeNodeInfo,
} from '../../../lib/gtSimulations';

export function ComplexLevelProbePanel() {
  const [presetId, setPresetId] = useState<ComplexCircuitPresetId>('cascade-npn-pnp');
  const [sensorHigh, setSensorHigh] = useState<boolean>(true);
  const [secondInputHigh, setSecondInputHigh] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('B');
  const [showCurrentFlow, setShowCurrentFlow] = useState<boolean>(true);

  const analysis = solveComplexLevelChain({
    presetId,
    sensorHigh,
    secondInputHigh,
  });

  const activeNode: ProbeNodeInfo =
    analysis.nodes.find((n) => n.id === selectedNodeId) ?? analysis.nodes[0];

  const isPathActive = (id: string) =>
    analysis.currentPaths.some((p) => p.id === id && p.active);

  const nodeColor = (id: 'A' | 'B' | 'C' | 'D' | 'E') => {
    const n = analysis.nodes.find((item) => item.id === id);
    return n?.level === '高电平 (1)' ? '#dc2626' : '#2563eb';
  };

  const nodeText = (id: 'A' | 'B' | 'C' | 'D' | 'E') => {
    const n = analysis.nodes.find((item) => item.id === id);
    if (!n) return '';
    return `${n.voltageV.toFixed(1)}V (${n.level === '高电平 (1)' ? '高' : '低'})`;
  };

  // Directional current arrow indicator placed directly on conducting branches
  const renderFlowArrow = (
    x: number,
    y: number,
    dir: 'right' | 'left' | 'down' | 'up',
    label: string,
    labelDx = 0,
    labelDy = -9,
    color = '#059669'
  ) => {
    if (!showCurrentFlow) return null;
    const pts =
      dir === 'right'
        ? `${x + 6},${y} ${x - 4},${y - 4.5} ${x - 4},${y + 4.5}`
        : dir === 'left'
          ? `${x - 6},${y} ${x + 4},${y - 4.5} ${x + 4},${y + 4.5}`
          : dir === 'down'
            ? `${x},${y + 6} ${x - 4.5},${y - 4} ${x + 4.5},${y - 4}`
            : `${x},${y - 6} ${x - 4.5},${y + 4} ${x + 4.5},${y + 4}`;
    return (
      <g>
        <polygon points={pts} fill={color} />
        {label && (
          <text
            x={x + labelDx}
            y={y + labelDy}
            textAnchor="middle"
            fontSize="8.5"
            fontFamily="JetBrains Mono"
            fontWeight="700"
            fill={color}
          >
            {label}
          </text>
        )}
      </g>
    );
  };

  const renderProbeDot = (
    id: 'A' | 'B' | 'C' | 'D' | 'E',
    cx: number,
    cy: number,
    labelOffsetY = -14
  ) => {
    const isSel = selectedNodeId === id;
    const col = nodeColor(id);
    return (
      <g
        key={id}
        onClick={() => setSelectedNodeId(id)}
        role="button"
        tabIndex={0}
        aria-label={`测量测试点 ${id}：${nodeText(id)}`}
        className="cursor-pointer"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedNodeId(id);
          }
        }}
      >
        {isSel && <circle cx={cx} cy={cy} r="13" fill={col} opacity="0.18" />}
        <circle
          cx={cx}
          cy={cy}
          r="8.5"
          fill={isSel ? col : '#ffffff'}
          stroke={col}
          strokeWidth="2.4"
        />
        <text
          x={cx}
          y={cy + 3.5}
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill={isSel ? '#ffffff' : col}
        >
          {id}
        </text>
        <text
          x={cx}
          y={cy + labelOffsetY}
          textAnchor="middle"
          fontSize="9.5"
          fontFamily="JetBrains Mono"
          fontWeight="700"
          fill={col}
        >
          {nodeText(id)}
        </text>
      </g>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Multi-Stage Circuit with Clickable A-E Probes & Current Flow Arrows */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              复杂多级电路「高低电平探针 + 电流走向」推理台
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              点击测试点 A~E 测电位，同时观察绿色箭头标注的真实电流流向（+6V → 器件 → GND）
            </p>
          </div>
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="复杂电路模板"
          >
            <button
              type="button"
              role="tab"
              aria-selected={presetId === 'cascade-npn-pnp'}
              onClick={() => setPresetId('cascade-npn-pnp')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                presetId === 'cascade-npn-pnp'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              NPN+PNP 级联电路
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={presetId === 'diode-clamp-npn'}
              onClick={() => setPresetId('diode-clamp-npn')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                presetId === 'diode-clamp-npn'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              二极管线与+NPN高边负载
            </button>
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          {/* Interactive Multi-Stage SVG Schematic */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
              <span>红=高电平 · 蓝=低电平 · 绿箭头=当前实际导通电流方向</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCurrentFlow((v) => !v)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors ${
                    showCurrentFlow
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {showCurrentFlow ? '电流箭头：已显示' : '电流箭头：已隐藏'}
                </button>
                <span className="font-semibold text-slate-800">
                  {analysis.v1State} · {analysis.v2State}
                </span>
              </div>
            </div>

            {presetId === 'cascade-npn-pnp' ? (
              <svg
                viewBox="0 0 580 268"
                className="w-full h-64"
                role="img"
                aria-label="NPN与PNP两级级联复合电路图（含电流走向）"
              >
                {/* +6V & GND Rails */}
                <line x1="25" y1="24" x2="555" y2="24" stroke="#dc2626" strokeWidth="2.4" />
                <text x="28" y="16" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">
                  +6V (Vcc)
                </text>
                <line x1="25" y1="242" x2="555" y2="242" stroke="#334155" strokeWidth="2.4" />
                <text x="28" y="257" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">
                  GND (0V)
                </text>

                {/* Stage 1: NTC Divider -> Node A */}
                <line
                  x1="72"
                  y1="24"
                  x2="72"
                  y2="54"
                  stroke="#059669"
                  strokeWidth="2.2"
                  className={showCurrentFlow ? 'animate-signal-flow' : ''}
                />
                <rect x="60" y="54" width="24" height="44" rx="3" fill="#dbeafe" stroke="#1e293b" strokeWidth="1.6" />
                <text x="48" y="80" textAnchor="end" fontSize="10" fontWeight="600" fill="#0f172a">
                  Rt
                </text>
                <line
                  x1="72"
                  y1="98"
                  x2="72"
                  y2="162"
                  stroke="#059669"
                  strokeWidth="2.2"
                  className={showCurrentFlow ? 'animate-signal-flow' : ''}
                />
                <rect x="60" y="162" width="24" height="44" rx="3" fill="#f1f5f9" stroke="#1e293b" strokeWidth="1.6" />
                <text x="48" y="188" textAnchor="end" fontSize="10" fontWeight="600" fill="#0f172a">
                  Rp
                </text>
                <line
                  x1="72"
                  y1="206"
                  x2="72"
                  y2="242"
                  stroke="#059669"
                  strokeWidth="2.2"
                  className={showCurrentFlow ? 'animate-signal-flow' : ''}
                />
                {renderFlowArrow(72, 41, 'down', 'I分', -16, 3)}
                {renderFlowArrow(72, 224, 'down', '', 0, 0)}

                {/* Wire A -> V1 NPN Base (Ib1 flows right into Base!) */}
                <line
                  x1="72"
                  y1="130"
                  x2="178"
                  y2="130"
                  stroke={isPathActive('ib1') ? '#059669' : nodeColor('A')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('ib1') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('ib1') && renderFlowArrow(152, 130, 'right', 'Ib1', 0, -10)}

                {/* Stage 2: V1 (NPN) */}
                <line
                  x1="204"
                  y1="24"
                  x2="204"
                  y2="50"
                  stroke={isPathActive('ic1') || isPathActive('id1') ? '#059669' : '#94a3b8'}
                  strokeWidth="2.2"
                  className={
                    showCurrentFlow && (isPathActive('ic1') || isPathActive('id1')) ? 'animate-signal-flow' : ''
                  }
                />
                <rect x="194" y="50" width="20" height="34" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
                <text x="220" y="70" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  Rc1
                </text>
                <line
                  x1="204"
                  y1="84"
                  x2="204"
                  y2="108"
                  stroke={isPathActive('ic1') ? '#059669' : nodeColor('B')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('ic1') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('ic1') && renderFlowArrow(204, 39, 'down', 'Ic1', -17, 3)}

                <circle cx="195" cy="130" r="22" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="184" y1="118" x2="184" y2="142" stroke="#0f172a" strokeWidth="2.6" />
                <line x1="173" y1="130" x2="184" y2="130" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="184" y1="123" x2="204" y2="108" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="184" y1="137" x2="204" y2="152" stroke="#0f172a" strokeWidth="1.8" />
                <polygon points="203,152 194,151 198,144" fill="#dc2626" />
                <line
                  x1="204"
                  y1="152"
                  x2="204"
                  y2="242"
                  stroke={isPathActive('ic1') ? '#059669' : '#64748b'}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('ic1') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('ic1') && renderFlowArrow(204, 198, 'down', 'Ie1', 16, 3)}
                <text x="155" y="168" fontSize="10" fontWeight="700" fill="#0f172a">
                  V1(NPN)
                </text>

                {/* Wire B -> C -> V2 PNP Base (NOTE: Ib2 flows LEFT out of PNP Base towards V1 or D1!) */}
                <line
                  x1="204"
                  y1="96"
                  x2="365"
                  y2="96"
                  stroke={isPathActive('ib2') ? '#0f766e' : nodeColor('C')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('ib2') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('ib2') && renderFlowArrow(282, 96, 'left', 'Ib2流出', 0, -10, '#0f766e')}

                {/* Manual Test Diode D1 Branch under C */}
                <line
                  x1="306"
                  y1="96"
                  x2="306"
                  y2="142"
                  stroke={isPathActive('id1') ? '#2563eb' : '#94a3b8'}
                  strokeWidth="2"
                  className={showCurrentFlow && isPathActive('id1') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('id1') && renderFlowArrow(306, 124, 'down', 'ID1', 16, 3, '#2563eb')}
                <polygon
                  points="296,142 316,142 306,164"
                  fill={!secondInputHigh ? '#bfdbfe' : '#f1f5f9'}
                  stroke={!secondInputHigh ? '#2563eb' : '#64748b'}
                  strokeWidth="1.6"
                />
                <line x1="296" y1="164" x2="316" y2="164" stroke="#0f172a" strokeWidth="2" />
                <text x="322" y="156" fontSize="9.5" fill="#475569">
                  D1
                </text>
                <line
                  x1="306"
                  y1="164"
                  x2="306"
                  y2="195"
                  stroke={isPathActive('id1') ? '#2563eb' : '#64748b'}
                  strokeWidth="1.8"
                />
                <rect
                  x="262"
                  y="195"
                  width="88"
                  height="26"
                  rx="4"
                  fill={!secondInputHigh ? '#eff6ff' : '#f8fafc'}
                  stroke={!secondInputHigh ? '#2563eb' : '#94a3b8'}
                  strokeWidth="1.4"
                />
                <text
                  x="306"
                  y="212"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={!secondInputHigh ? '#1d4ed8' : '#64748b'}
                >
                  测试键：{!secondInputHigh ? '接地(0V)' : '悬空断开'}
                </text>

                {/* Stage 4: V2 (PNP) Emitter at +6V */}
                <line
                  x1="395"
                  y1="24"
                  x2="395"
                  y2="74"
                  stroke={isPathActive('ic2') ? '#059669' : '#94a3b8'}
                  strokeWidth="2.4"
                  className={showCurrentFlow && isPathActive('ic2') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('ic2') && renderFlowArrow(395, 50, 'down', 'Ie2', 17, 3)}
                <circle cx="386" cy="96" r="22" fill="#f8fafc" stroke="#0f766e" strokeWidth="1.8" />
                <line x1="375" y1="84" x2="375" y2="108" stroke="#0f172a" strokeWidth="2.6" />
                <line x1="364" y1="96" x2="375" y2="96" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="375" y1="89" x2="395" y2="74" stroke="#0f172a" strokeWidth="1.8" />
                <polygon points="379,86 388,85 384,78" fill="#0f766e" />
                <line x1="375" y1="103" x2="395" y2="118" stroke="#0f172a" strokeWidth="1.8" />
                <text x="416" y="100" textAnchor="start" fontSize="10" fontWeight="700" fill="#0f766e">
                  V2(PNP)
                </text>

                {/* Collector D -> Load E -> GND */}
                <line
                  x1="395"
                  y1="118"
                  x2="395"
                  y2="178"
                  stroke={isPathActive('ic2') ? '#059669' : nodeColor('D')}
                  strokeWidth="2.4"
                  className={showCurrentFlow && isPathActive('ic2') ? 'animate-signal-flow' : ''}
                />
                <line
                  x1="395"
                  y1="178"
                  x2="500"
                  y2="178"
                  stroke={isPathActive('ic2') ? '#059669' : nodeColor('D')}
                  strokeWidth="2.4"
                  className={showCurrentFlow && isPathActive('ic2') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('ic2') && renderFlowArrow(395, 146, 'down', 'Ic2', -18, 3)}
                {isPathActive('ic2') && renderFlowArrow(476, 178, 'right', '', 0, 0)}

                <rect x="424" y="168" width="38" height="20" rx="2" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                <text x="443" y="162" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  R限
                </text>

                {/* LED Load E */}
                <circle
                  cx="500"
                  cy="206"
                  r="19"
                  fill={analysis.loadOn ? '#fef08a' : '#f1f5f9'}
                  stroke={analysis.loadOn ? '#d97706' : '#64748b'}
                  strokeWidth="2"
                />
                <text
                  x="500"
                  y="210"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={analysis.loadOn ? '#92400e' : '#64748b'}
                >
                  {analysis.loadOn ? '灯亮' : '熄灭'}
                </text>
                <line
                  x1="500"
                  y1="225"
                  x2="500"
                  y2="242"
                  stroke={isPathActive('ic2') ? '#059669' : '#334155'}
                  strokeWidth="2.2"
                />

                {/* 5 Clickable Probe Nodes A, B, C, D, E */}
                {renderProbeDot('A', 112, 130, -15)}
                {renderProbeDot('B', 240, 96, -15)}
                {renderProbeDot('C', 324, 96, -15)}
                {renderProbeDot('D', 395, 178, 22)}
                {renderProbeDot('E', 500, 178, -15)}
              </svg>
            ) : (
              <svg
                viewBox="0 0 580 268"
                className="w-full h-64"
                role="img"
                aria-label="二极管线与钳位与NPN高边负载电路图（含电流走向）"
              >
                {/* +6V & GND Rails */}
                <line x1="25" y1="24" x2="555" y2="24" stroke="#dc2626" strokeWidth="2.4" />
                <text x="28" y="16" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="#dc2626">
                  +6V (Vcc)
                </text>
                <line x1="25" y1="242" x2="555" y2="242" stroke="#334155" strokeWidth="2.4" />
                <text x="28" y="257" fontSize="10" fontFamily="JetBrains Mono" fill="#475569">
                  GND (0V)
                </text>

                {/* Inputs A and B -> D1, D2 -> Node C */}
                <line
                  x1="82"
                  y1="95"
                  x2="132"
                  y2="95"
                  stroke={isPathActive('clamp-d1') ? '#2563eb' : nodeColor('A')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('clamp-d1') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('clamp-d1') && renderFlowArrow(110, 95, 'left', 'ID1', 0, -10, '#2563eb')}
                <line x1="132" y1="83" x2="132" y2="107" stroke="#0f172a" strokeWidth="2.2" />
                <polygon
                  points="158,83 158,107 132,95"
                  fill={!sensorHigh ? '#bfdbfe' : '#f1f5f9'}
                  stroke="#334155"
                  strokeWidth="1.6"
                />
                <text x="145" y="76" textAnchor="middle" fontSize="9.5" fill="#475569">
                  D1
                </text>
                <line
                  x1="158"
                  y1="95"
                  x2="210"
                  y2="95"
                  stroke={isPathActive('clamp-d1') ? '#2563eb' : nodeColor('C')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('clamp-d1') ? 'animate-signal-flow' : ''}
                />

                <line
                  x1="82"
                  y1="168"
                  x2="132"
                  y2="168"
                  stroke={isPathActive('clamp-d2') ? '#2563eb' : nodeColor('B')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('clamp-d2') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('clamp-d2') && renderFlowArrow(110, 168, 'left', 'ID2', 0, -10, '#2563eb')}
                <line x1="132" y1="156" x2="132" y2="180" stroke="#0f172a" strokeWidth="2.2" />
                <polygon
                  points="158,156 158,180 132,168"
                  fill={!secondInputHigh ? '#bfdbfe' : '#f1f5f9'}
                  stroke="#334155"
                  strokeWidth="1.6"
                />
                <text x="145" y="196" textAnchor="middle" fontSize="9.5" fill="#475569">
                  D2
                </text>
                <line
                  x1="158"
                  y1="168"
                  x2="210"
                  y2="168"
                  stroke={isPathActive('clamp-d2') ? '#2563eb' : nodeColor('C')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('clamp-d2') ? 'animate-signal-flow' : ''}
                />

                {/* Pull-up Resistor at C (always conducts down from +6V either into D1/D2 or into V1 Base) */}
                <line
                  x1="210"
                  y1="24"
                  x2="210"
                  y2="48"
                  stroke="#059669"
                  strokeWidth="2.2"
                  className={showCurrentFlow ? 'animate-signal-flow' : ''}
                />
                {renderFlowArrow(210, 38, 'down', 'I上拉', 20, 3)}
                <rect x="200" y="48" width="20" height="32" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
                <text x="226" y="68" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  R1
                </text>
                <line x1="210" y1="80" x2="210" y2="168" stroke={nodeColor('C')} strokeWidth="2.2" />

                {/* C -> V1 NPN Base */}
                <line
                  x1="210"
                  y1="132"
                  x2="345"
                  y2="132"
                  stroke={isPathActive('npn-ib') ? '#059669' : nodeColor('C')}
                  strokeWidth="2.2"
                  className={showCurrentFlow && isPathActive('npn-ib') ? 'animate-signal-flow' : ''}
                />
                <rect x="275" y="122" width="42" height="20" rx="2" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                <text x="296" y="116" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  Rb
                </text>
                {isPathActive('npn-ib') && renderFlowArrow(330, 132, 'right', 'Ib', 0, -10)}

                {/* V1 NPN */}
                <circle cx="366" cy="132" r="24" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="354" y1="118" x2="354" y2="146" stroke="#0f172a" strokeWidth="2.6" />
                <line x1="342" y1="132" x2="354" y2="132" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="354" y1="124" x2="378" y2="108" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="354" y1="140" x2="378" y2="156" stroke="#0f172a" strokeWidth="1.8" />
                <polygon points="377,156 368,155 372,148" fill="#dc2626" />
                <line
                  x1="378"
                  y1="156"
                  x2="378"
                  y2="242"
                  stroke={isPathActive('npn-led') ? '#059669' : '#334155'}
                  strokeWidth="2.4"
                  className={showCurrentFlow && isPathActive('npn-led') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('npn-led') && renderFlowArrow(378, 202, 'down', 'Ie入地', 24, 3)}
                <text x="368" y="176" textAnchor="end" fontSize="10" fontWeight="700" fill="#0f172a">
                  V1(NPN)
                </text>

                {/* Collector pull-up Rc */}
                <line x1="378" y1="24" x2="378" y2="42" stroke="#dc2626" strokeWidth="2" />
                <rect x="368" y="42" width="20" height="28" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
                <text x="362" y="60" textAnchor="end" fontSize="9.5" fontFamily="JetBrains Mono" fill="#475569">
                  Rc
                </text>
                <line x1="378" y1="70" x2="378" y2="108" stroke={nodeColor('D')} strokeWidth="2.2" />

                {/* Branch to High-side LED E (from +6V DOWN through LED, LEFT into V1 Collector!) */}
                <line
                  x1="490"
                  y1="24"
                  x2="490"
                  y2="52"
                  stroke={isPathActive('npn-led') ? '#059669' : '#dc2626'}
                  strokeWidth="2.4"
                  className={showCurrentFlow && isPathActive('npn-led') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('npn-led') && renderFlowArrow(490, 41, 'down', 'I_LED', 24, 3)}
                <circle
                  cx="490"
                  cy="76"
                  r="22"
                  fill={analysis.loadOn ? '#fef08a' : '#f1f5f9'}
                  stroke={analysis.loadOn ? '#d97706' : '#64748b'}
                  strokeWidth="2"
                />
                <text
                  x="490"
                  y="74"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={analysis.loadOn ? '#92400e' : '#64748b'}
                >
                  LED
                </text>
                <text
                  x="490"
                  y="87"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={analysis.loadOn ? '#92400e' : '#64748b'}
                >
                  {analysis.loadOn ? '亮(低导)' : '灭'}
                </text>
                <line
                  x1="490"
                  y1="98"
                  x2="490"
                  y2="112"
                  stroke={isPathActive('npn-led') ? '#059669' : nodeColor('E')}
                  strokeWidth="2.4"
                />
                <line
                  x1="378"
                  y1="112"
                  x2="490"
                  y2="112"
                  stroke={isPathActive('npn-led') ? '#059669' : nodeColor('D')}
                  strokeWidth="2.4"
                  className={showCurrentFlow && isPathActive('npn-led') ? 'animate-signal-flow' : ''}
                />
                {isPathActive('npn-led') && renderFlowArrow(456, 112, 'left', '', 0, 0)}

                {/* 5 Clickable Probe Nodes */}
                {renderProbeDot('A', 74, 95, -15)}
                {renderProbeDot('B', 74, 168, 22)}
                {renderProbeDot('C', 238, 132, -15)}
                {renderProbeDot('D', 422, 112, -15)}
                {renderProbeDot('E', 490, 112, 22)}
              </svg>
            )}
          </div>

          {/* Step-by-step full chain bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-800">
              从左到右逐级高低电平推理链（点击任一节点查看详解）
            </div>
            <div className="grid grid-cols-5 gap-2">
              {analysis.nodes.map((node) => {
                const isHigh = node.level === '高电平 (1)';
                const isSelected = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`p-2.5 rounded-lg border text-center transition-all ${
                      isSelected
                        ? isHigh
                          ? 'bg-red-600 text-white border-red-700'
                          : 'bg-blue-600 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{node.id} 点</div>
                    <div className="text-xs font-mono font-semibold mt-0.5 tabular-nums">
                      {node.voltageV.toFixed(1)}V
                    </div>
                    <div
                      className={`text-[10px] font-semibold mt-0.5 ${
                        isSelected ? 'text-white/90' : isHigh ? 'text-red-700' : 'text-blue-700'
                      }`}
                    >
                      {isHigh ? '高电平 (1)' : '低电平 (0)'}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{analysis.summary}</p>
          </div>

          {/* Detailed Branch-by-Branch Current Path Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-900">
                全电路「电流走向」逐支路拆解（永远记住：电流从高电位 +6V 流向低电位 GND）
              </div>
              <span className="text-[11px] font-mono text-emerald-700">
                当前导通支路：{analysis.currentPaths.filter((p) => p.active).length} / {analysis.currentPaths.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analysis.currentPaths.map((path) => (
                <div
                  key={path.id}
                  className={`p-3 rounded-lg border text-xs space-y-1 ${
                    path.active
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{path.label}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded border whitespace-nowrap ${
                        path.active
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-white text-slate-500 border-slate-300'
                      }`}
                    >
                      {path.active ? '导通有电流' : '截止 I=0'}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-blue-800 bg-white/80 px-2 py-1 rounded border border-slate-200/70">
                    {path.route}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{path.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Input Controls & Virtual Multimeter Probe Readout */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">拨动前端输入信号</h4>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setSensorHigh((v) => !v)}
              className={`w-full py-2.5 px-3.5 text-xs font-bold rounded-lg border flex items-center justify-between ${
                sensorHigh
                  ? 'bg-red-50 border-red-300 text-red-800'
                  : 'bg-blue-50 border-blue-300 text-blue-800'
              }`}
            >
              <span>{presetId === 'cascade-npn-pnp' ? '温度传感器环境' : '光控输入 S1 (A点)'}</span>
              <span className="font-mono">
                {presetId === 'cascade-npn-pnp'
                  ? sensorHigh
                    ? '高温 (A=高)'
                    : '低温 (A=低)'
                  : sensorHigh
                    ? '+6V 高电平 (1)'
                    : '0V 低电平 (0)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSecondInputHigh((v) => !v)}
              className={`w-full py-2.5 px-3.5 text-xs font-bold rounded-lg border flex items-center justify-between ${
                secondInputHigh
                  ? 'bg-slate-50 border-slate-300 text-slate-800'
                  : 'bg-blue-50 border-blue-300 text-blue-800'
              }`}
            >
              <span>
                {presetId === 'cascade-npn-pnp' ? '手动测试开关 (经D1)' : '温控输入 S2 (B点)'}
              </span>
              <span className="font-mono">
                {presetId === 'cascade-npn-pnp'
                  ? secondInputHigh
                    ? '断开 (正常)'
                    : '按下接地 (强行拉低)'
                  : secondInputHigh
                    ? '+6V 高电平 (1)'
                    : '0V 低电平 (0)'}
              </span>
            </button>
          </div>
        </div>

        {/* Virtual Probe Explanation Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">虚拟电压探针读数</h4>
            <span
              className={`px-2 py-0.5 text-xs font-bold rounded border ${
                activeNode.level === '高电平 (1)'
                  ? 'bg-red-50 text-red-700 border-red-300'
                  : 'bg-blue-50 text-blue-700 border-blue-300'
              }`}
            >
              {activeNode.id} 点 · {activeNode.level}
            </span>
          </div>
          <div className="text-xs font-semibold text-slate-800">
            {activeNode.name}（对地电位：<span className="font-mono text-blue-700">{activeNode.voltageV.toFixed(1)}V</span>）
          </div>
          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3">
            {activeNode.reason}
          </p>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1.5 leading-relaxed">
            <div className="font-semibold text-slate-900">判断电流走向的 3 条铁律：</div>
            <div>
              1. <strong>水往低处流</strong>：常规电流永远从高电位（+6V）流向低电位（0V/GND），两点等电位则电流为 0。
            </div>
            <div>
              2. <strong>顺箭头才通</strong>：二极管和三极管发射极箭头方向就是电流允许流动的方向！NPN 电流<strong>流入 B、流出 E</strong>；PNP 电流<strong>流入 E、流出 B 和 C</strong>。
            </div>
            <div>
              3. <strong>先找接地通路</strong>：判断 LED 或继电器亮不亮，就看它能不能凑齐一条完整的「+Vcc → 负载 → 导通开关 → GND」闭合回路！
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
