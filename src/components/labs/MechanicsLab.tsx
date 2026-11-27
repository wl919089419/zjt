import { useState } from 'react';
import { evaluateMechanismForces, ForceType } from '../../lib/gtSimulations';

type MechanismId = 'clamp' | 'cantilever' | 'pin-joint' | 'torsion-shaft';

const MECHANISMS: { id: MechanismId; name: string; forceLabel: string }[] = [
  { id: 'clamp', name: '连杆夹紧机构', forceLabel: '手柄施力方向与大小 (N)' },
  { id: 'cantilever', name: '悬臂斜拉吊架', forceLabel: '悬挂载荷方向与大小 (N)' },
  { id: 'pin-joint', name: '双板销轴铰接', forceLabel: '横向拉/压力 (N)' },
  { id: 'torsion-shaft', name: '手轮传动轴', forceLabel: '施加扭矩力度 (N·m)' },
];

const FORCE_COLOR_MAP: Record<ForceType, { stroke: string; text: string; bg: string }> = {
  受拉: { stroke: '#2563eb', text: 'text-blue-700', bg: 'bg-blue-50' },
  受压: { stroke: '#dc2626', text: 'text-red-700', bg: 'bg-red-50' },
  受弯曲: { stroke: '#d97706', text: 'text-amber-700', bg: 'bg-amber-50' },
  受剪切: { stroke: '#7c3aed', text: 'text-violet-700', bg: 'bg-violet-50' },
  受扭转: { stroke: '#0f766e', text: 'text-teal-700', bg: 'bg-teal-50' },
};

export function MechanicsLab() {
  const [mech, setMech] = useState<MechanismId>('clamp');
  const [forceN, setForceN] = useState<number>(75);

  const results = evaluateMechanismForces(mech, forceN);
  const deform = (forceN / 100) * 14; // exaggerated elastic visual bend
  const activeMech = MECHANISMS.find((m) => m.id === mech)!;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Mechanical Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">机械构件受力与变形仿真台</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              正反向拖动外力滑块，观察构件夸大弹性形变与五种基本受力形式实时转换
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MECHANISMS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMech(m.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  mech === m.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
            <svg viewBox="0 0 540 270" className="w-full h-64" role="img" aria-label={`${activeMech.name}受力分析图`}>
              <defs>
                <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                </marker>
                <marker id="arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
                </marker>
              </defs>

              {mech === 'clamp' && (
                <g>
                  {/* Base Workbench */}
                  <rect x="40" y="210" width="460" height="24" rx="4" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
                  <text x="270" y="226" textAnchor="middle" fontSize="11" fill="#475569">固定底座</text>

                  {/* Workpiece */}
                  <rect x="330" y="162" width="110" height="48" rx="3" fill="#f1f5f9" stroke="#475569" strokeWidth="1.5" />
                  <text x="385" y="190" textAnchor="middle" fontSize="11" fill="#334155">被夹紧工件</text>

                  {/* Pivot Post */}
                  <rect x="118" y="130" width="24" height="80" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />

                  {/* Bending Handle */}
                  <path
                    d={`M 130 140 Q 210 ${125 + deform * 0.7} 290 ${105 + deform}`}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <text x="225" y="92" fontSize="12" fontWeight="600" fill="#b45309">手柄杆（受弯曲）</text>

                  {/* Two-force Link */}
                  <line
                    x1="215"
                    y1={122 + deform * 0.4}
                    x2="375"
                    y2={156 + deform * 0.25}
                    stroke={forceN >= 0 ? '#dc2626' : '#2563eb'}
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <text
                    x="305"
                    y="124"
                    fontSize="12"
                    fontWeight="600"
                    fill={forceN >= 0 ? '#dc2626' : '#2563eb'}
                  >
                    中间连杆（{forceN >= 0 ? '受压' : '受拉'}）
                  </text>

                  {/* Shear Pin Joints */}
                  {[
                    [130, 140],
                    [215, 122 + deform * 0.4],
                    [375, 156 + deform * 0.25],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="7" fill="#7c3aed" stroke="#ffffff" strokeWidth="2" />
                  ))}
                  <text x="82" y="122" fontSize="11" fontWeight="600" fill="#6d28d9">销轴（受剪切）</text>

                  {/* Applied Force Vector */}
                  {Math.abs(forceN) > 3 && (
                    <g>
                      <line
                        x1="290"
                        y1={forceN >= 0 ? 45 : 170}
                        x2="290"
                        y2={forceN >= 0 ? 96 + deform : 118 + deform}
                        stroke={forceN >= 0 ? '#dc2626' : '#2563eb'}
                        strokeWidth="3"
                        markerEnd={forceN >= 0 ? 'url(#arrow-red)' : 'url(#arrow-blue)'}
                      />
                      <text x="302" y={forceN >= 0 ? 64 : 165} fontSize="12" fontWeight="700" fill={forceN >= 0 ? '#dc2626' : '#2563eb'}>
                        外力 F = {Math.abs(forceN)} N
                      </text>
                    </g>
                  )}
                </g>
              )}

              {mech === 'cantilever' && (
                <g>
                  {/* Wall */}
                  <rect x="50" y="30" width="32" height="210" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
                  <text x="66" y="138" textAnchor="middle" fontSize="11" fill="#334155" writingMode="tb">固定墙体</text>

                  {/* Horizontal Beam bending */}
                  <path
                    d={`M 82 165 Q 250 ${165 + deform * 0.5} 415 ${165 + deform * 1.1}`}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <text x="240" y="196" fontSize="12" fontWeight="600" fill="#b45309">水平横梁（受弯曲）</text>

                  {/* Upper Tie Rod (tension when weight downward) */}
                  <line
                    x1="82"
                    y1="65"
                    x2="375"
                    y2={165 + deform * 0.9}
                    stroke={forceN >= 0 ? '#2563eb' : '#dc2626'}
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  <text
                    x="220"
                    y="92"
                    fontSize="12"
                    fontWeight="600"
                    fill={forceN >= 0 ? '#2563eb' : '#dc2626'}
                  >
                    上部斜拉杆（{forceN >= 0 ? '受拉' : '受压'}）
                  </text>

                  {/* Wall Bolts */}
                  <circle cx="82" cy="65" r="7" fill="#7c3aed" stroke="#fff" strokeWidth="2" />
                  <circle cx="82" cy="165" r="7" fill="#7c3aed" stroke="#fff" strokeWidth="2" />
                  <text x="96" y="60" fontSize="11" fontWeight="600" fill="#6d28d9">膨胀螺栓（受剪切）</text>

                  {/* Load Weight */}
                  {Math.abs(forceN) > 3 && (
                    <g>
                      <line
                        x1="415"
                        y1={165 + deform * 1.1}
                        x2="415"
                        y2={165 + deform * 1.1 + (forceN >= 0 ? 55 : -55)}
                        stroke={forceN >= 0 ? '#dc2626' : '#2563eb'}
                        strokeWidth="3"
                        markerEnd={forceN >= 0 ? 'url(#arrow-red)' : 'url(#arrow-blue)'}
                      />
                      <text
                        x="426"
                        y={forceN >= 0 ? 215 : 122}
                        fontSize="12"
                        fontWeight="700"
                        fill={forceN >= 0 ? '#dc2626' : '#2563eb'}
                      >
                        载荷 {Math.abs(forceN)} N
                      </text>
                    </g>
                  )}
                </g>
              )}

              {mech === 'pin-joint' && (
                <g>
                  {/* Left Plate */}
                  <rect
                    x={95 - deform * 0.4}
                    y="108"
                    width="190"
                    height="26"
                    rx="4"
                    fill={forceN >= 0 ? '#dbeafe' : '#fee2e2'}
                    stroke={forceN >= 0 ? '#2563eb' : '#dc2626'}
                    strokeWidth="2"
                  />
                  {/* Right Plate */}
                  <rect
                    x={255 + deform * 0.4}
                    y="136"
                    width="190"
                    height="26"
                    rx="4"
                    fill={forceN >= 0 ? '#dbeafe' : '#fee2e2'}
                    stroke={forceN >= 0 ? '#2563eb' : '#dc2626'}
                    strokeWidth="2"
                  />
                  {/* Shear Pin across both plates */}
                  <rect x="263" y="96" width="14" height="78" rx="4" fill="#7c3aed" stroke="#4c1d95" strokeWidth="1.5" />
                  <line x1="252" y1="135" x2="288" y2="135" stroke="#ffffff" strokeWidth="2" strokeDasharray="3 2" />

                  <text x="150" y="96" fontSize="12" fontWeight="600" fill={forceN >= 0 ? '#2563eb' : '#dc2626'}>
                    拉板（{forceN >= 0 ? '受拉' : '受压'}）
                  </text>
                  <text x="270" y="200" textAnchor="middle" fontSize="12" fontWeight="600" fill="#6d28d9">
                    中央销轴截面（典型受剪切）
                  </text>

                  {/* Left & Right Force Arrows */}
                  {Math.abs(forceN) > 3 && (
                    <>
                      <line
                        x1={forceN >= 0 ? 85 : 35}
                        y1="121"
                        x2={forceN >= 0 ? 35 : 85}
                        y2="121"
                        stroke={forceN >= 0 ? '#2563eb' : '#dc2626'}
                        strokeWidth="3"
                        markerEnd={forceN >= 0 ? 'url(#arrow-blue)' : 'url(#arrow-red)'}
                      />
                      <line
                        x1={forceN >= 0 ? 455 : 505}
                        y1="149"
                        x2={forceN >= 0 ? 505 : 455}
                        y2="149"
                        stroke={forceN >= 0 ? '#2563eb' : '#dc2626'}
                        strokeWidth="3"
                        markerEnd={forceN >= 0 ? 'url(#arrow-blue)' : 'url(#arrow-red)'}
                      />
                    </>
                  )}
                </g>
              )}

              {mech === 'torsion-shaft' && (
                <g>
                  {/* Fixed load block on right */}
                  <rect x="410" y="75" width="54" height="120" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                  <text x="437" y="139" textAnchor="middle" fontSize="11" fill="#334155">固定端</text>

                  {/* Main Torsion Shaft with helical twist stripes */}
                  <rect x="160" y="121" width="250" height="28" fill="#ccfbf1" stroke="#0f766e" strokeWidth="2" />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <line
                      key={i}
                      x1={185 + i * 48}
                      y1="121"
                      x2={185 + i * 48 + deform * 1.4}
                      y2="149"
                      stroke="#0f766e"
                      strokeWidth="2"
                    />
                  ))}
                  <text x="285" y="106" textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f766e">
                    传动主轴（受扭转，扭角随力矩增大）
                  </text>

                  {/* Handwheel on left */}
                  <g transform={`rotate(${deform * 2.5}, 145, 135)`}>
                    <ellipse cx="145" cy="135" rx="22" ry="62" fill="#fef3c7" stroke="#d97706" strokeWidth="5" />
                    <line x1="145" y1="73" x2="145" y2="197" stroke="#d97706" strokeWidth="5" />
                    <circle cx="145" cy="135" r="10" fill="#0f766e" />
                  </g>
                  <text x="145" y="220" textAnchor="middle" fontSize="12" fontWeight="600" fill="#b45309">
                    手轮轮辐（受弯曲）
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Force Slider Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="mech-force" className="font-medium text-slate-700">
                {activeMech.forceLabel}
              </label>
              <span className="font-mono font-bold text-teal-700 tabular-nums">
                {forceN >= 0 ? `正向 +${forceN}` : `反向 ${forceN}`}
              </span>
            </div>
            <input
              id="mech-force"
              type="range"
              min={-100}
              max={100}
              step={5}
              value={forceN}
              onChange={(e) => setForceN(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>反向最大 (-100)</span>
              <span>零载荷 (0)</span>
              <span>正向最大 (+100)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Member-by-Member Force Analysis Deck */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">构件受力判定结果</h4>
          <div className="space-y-3">
            {results.map((item) => {
              const style = FORCE_COLOR_MAP[item.forceType];
              return (
                <div key={item.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{item.label}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${style.bg} ${style.text}`}>
                      {item.forceType}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
