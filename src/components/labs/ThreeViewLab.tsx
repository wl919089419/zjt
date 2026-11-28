import { useState, useMemo, useRef } from 'react';
import { Eye, EyeOff, RotateCw } from 'lucide-react';
import {
  SOLID_PRESETS,
  computeThreeViewProjection,
  projectSolid3DFaces,
  OrthoView2D,
} from '../../lib/gtSimulations';

export function ThreeViewLab() {
  // Default to circular arch lug or through-hole arch; allow quick switching across all 9 prism & circular solids
  const [presetId, setPresetId] = useState<string>('semicircle-lug-hole');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'circular' | 'prism'>('all');
  const [yaw, setYaw] = useState<number>(-36);
  const [pitch, setPitch] = useState<number>(28);
  const [showHidden, setShowHidden] = useState<boolean>(true);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const visiblePresets = useMemo(() => {
    if (categoryFilter === 'circular') {
      return SOLID_PRESETS.filter((p) => p.category === 'circular');
    }
    if (categoryFilter === 'prism') {
      return SOLID_PRESETS.filter((p) => p.category !== 'circular');
    }
    return SOLID_PRESETS;
  }, [categoryFilter]);

  const preset = useMemo(
    () => SOLID_PRESETS.find((p) => p.id === presetId) ?? SOLID_PRESETS[0],
    [presetId]
  );

  const projection = useMemo(() => computeThreeViewProjection(preset), [preset]);

  const sortedFaces = useMemo(
    () => projectSolid3DFaces(preset, yaw, pitch),
    [preset, yaw, pitch]
  );

  // Adaptive scale so 4x3x3, 5x4x4, and 6x4x4 solids all fit crisply inside the viewports
  const maxDim = Math.max(preset.bounds.x, preset.bounds.y, preset.bounds.z);
  const scale3d = maxDim >= 6 ? 23 : maxDim >= 5 ? 26 : 30;
  const totalGridW = projection.front.width + projection.left.width;
  const totalGridH = projection.front.height + projection.top.height;
  const cell = Math.min(23, Math.floor(178 / Math.max(totalGridW, totalGridH)));

  const frontOx = 26;
  const frontOy = 22;
  const frontW = projection.front.width * cell;
  const frontH = projection.front.height * cell;

  const gap = 28;
  const topOx = frontOx;
  const topOy = frontOy + frontH + gap;
  const topH = projection.top.height * cell;

  const leftOx = frontOx + frontW + gap;
  const leftOy = frontOy;
  const leftW = projection.left.width * cell;

  const countHidden = (v: OrthoView2D) =>
    v.lines.filter((l) => l.hidden).length +
    (v.circles?.filter((c) => c.hidden).length ?? 0) +
    (v.arcs?.filter((a) => a.hidden).length ?? 0);

  const hiddenCounts = {
    front: countHidden(projection.front),
    top: countHidden(projection.top),
    left: countHidden(projection.left),
  };

  const hasCircularFeatures =
    (projection.front.circles?.length ?? 0) +
      (projection.front.arcs?.length ?? 0) +
      (projection.top.circles?.length ?? 0) +
      (projection.left.circles?.length ?? 0) >
    0;

  const renderOrthoPrimitives = (
    view: OrthoView2D,
    ox: number,
    oy: number,
    viewH: number,
    keyPrefix: string
  ) => {
    const toX = (x: number) => ox + x * cell;
    const toY = (y: number) => oy + viewH - y * cell;

    return (
      <>
        {/* Fine Dash-Dot Centerlines (细点画线 / 对称轴) */}
        {(view.centerlines ?? []).map((cl, idx) => (
          <line
            key={`${keyPrefix}-cl-${idx}`}
            x1={toX(cl.x1)}
            y1={toY(cl.y1)}
            x2={toX(cl.x2)}
            y2={toY(cl.y2)}
            stroke="#0d9488"
            strokeWidth="1.05"
            strokeDasharray="8 2.5 1.8 2.5"
            strokeLinecap="round"
          />
        ))}

        {/* Straight Lines (粗实线 / 红虚线) */}
        {view.lines
          .filter((l) => showHidden || !l.hidden)
          .map((l, idx) => (
            <line
              key={`${keyPrefix}-l-${idx}`}
              x1={toX(l.x1)}
              y1={toY(l.y1)}
              x2={toX(l.x2)}
              y2={toY(l.y2)}
              stroke={l.hidden ? '#dc2626' : '#0f172a'}
              strokeWidth={l.hidden ? 1.45 : 2.1}
              strokeDasharray={l.hidden ? '4 2.5' : undefined}
              strokeLinecap="round"
            />
          ))}

        {/* Circles (圆柱/圆孔实线圆或虚线圆) */}
        {(view.circles ?? [])
          .filter((c) => showHidden || !c.hidden)
          .map((c, idx) => (
            <circle
              key={`${keyPrefix}-c-${idx}`}
              cx={toX(c.cx)}
              cy={toY(c.cy)}
              r={c.r * cell}
              fill="none"
              stroke={c.hidden ? '#dc2626' : '#0f172a'}
              strokeWidth={c.hidden ? 1.45 : 2.1}
              strokeDasharray={c.hidden ? '4 2.5' : undefined}
            />
          ))}

        {/* Circular Arcs (半圆弧/圆角轮廓) */}
        {(view.arcs ?? [])
          .filter((a) => showHidden || !a.hidden)
          .map((a, idx) => {
            const sRad = (a.startDeg * Math.PI) / 180;
            const eRad = (a.endDeg * Math.PI) / 180;
            const sx = toX(a.cx + a.r * Math.cos(sRad));
            const sy = toY(a.cy + a.r * Math.sin(sRad));
            const ex = toX(a.cx + a.r * Math.cos(eRad));
            const ey = toY(a.cy + a.r * Math.sin(eRad));
            const rPx = a.r * cell;
            const largeArc = Math.abs(a.endDeg - a.startDeg) > 180 ? 1 : 0;
            // Engineering CCW angle maps to SVG sweep=0 because SVG Y increases downward
            const sweep = a.endDeg >= a.startDeg ? 0 : 1;
            const d = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${rPx.toFixed(2)} ${rPx.toFixed(2)} 0 ${largeArc} ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
            return (
              <path
                key={`${keyPrefix}-a-${idx}`}
                d={d}
                fill="none"
                stroke={a.hidden ? '#dc2626' : '#0f172a'}
                strokeWidth={a.hidden ? 1.45 : 2.1}
                strokeDasharray={a.hidden ? '4 2.5' : undefined}
                strokeLinecap="round"
              />
            );
          })}

        {/* Φ / R Standard Dimension Labels */}
        {(view.dimLabels ?? []).map((dl, idx) => (
          <text
            key={`${keyPrefix}-d-${idx}`}
            x={toX(dl.x)}
            y={toY(dl.y)}
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fill="#0369a1"
          >
            {dl.text}
          </text>
        ))}
      </>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Dual Viewport: Interactive 3D Model + Linked Standard Three-View Drawing + Line Breakdown */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                3D 立体与正投影三视图联动台（方体切槽 + 圆与圆柱专题）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                涵盖基础方体、压轴通孔暗槽及圆柱/半圆拱/通圆孔零件，拖动左侧 3D 模型观察粗实线、红虚线与青色细点画线（中心线）
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  ['all', '全部 (9)'],
                  ['circular', '圆与圆柱 (3)'],
                  ['prism', '方体切槽 (6)'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    const nextList =
                      cat === 'circular'
                        ? SOLID_PRESETS.filter((p) => p.category === 'circular')
                        : cat === 'prism'
                          ? SOLID_PRESETS.filter((p) => p.category !== 'circular')
                          : SOLID_PRESETS;
                    if (!nextList.some((p) => p.id === presetId) && nextList[0]) {
                      setPresetId(nextList[0].id);
                    }
                  }}
                  className={`px-2 py-1 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
              <span
                className={`px-2 py-1 text-[11px] font-bold rounded border whitespace-nowrap ${
                  preset.difficulty === '选考压轴'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : preset.difficulty === '进阶'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-teal-50 text-teal-800 border-teal-200'
                }`}
              >
                {preset.difficulty}
              </span>
            </div>
          </div>

          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 max-w-full overflow-x-auto no-scrollbar pb-0.5">
            {visiblePresets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  presetId === p.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : p.category === 'circular'
                      ? 'bg-sky-50/70 text-sky-900 border-sky-200 hover:border-sky-400'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {p.category === 'circular' ? '◯ ' : ''}
                {p.name}
                <span
                  className={`ml-1 text-[10px] ${
                    presetId === p.id
                      ? 'text-teal-100'
                      : p.category === 'circular'
                        ? 'text-sky-600'
                        : 'text-slate-400'
                  }`}
                >
                  ({p.difficulty})
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5 sm:p-6 blueprint-grid space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
            {/* Interactive 3D Viewport */}
            <div className="bg-white/95 border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>可拖拽 3D 轴测模型（主视方向：正前方）</span>
                <span className="font-mono tabular-nums">
                  {yaw}° / {pitch}°
                </span>
              </div>

              <svg
                viewBox="-125 -112 250 224"
                className="w-full h-64 select-none cursor-grab active:cursor-grabbing touch-none"
                role="img"
                aria-label={`3D 模型：${preset.name}`}
                onPointerDown={(e) => {
                  dragRef.current = { active: true, x: e.clientX, y: e.clientY };
                  (e.target as Element).setPointerCapture?.(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current.active) return;
                  const dx = e.clientX - dragRef.current.x;
                  const dy = e.clientY - dragRef.current.y;
                  dragRef.current.x = e.clientX;
                  dragRef.current.y = e.clientY;
                  setYaw((prev) => Math.round(((prev + dx * 0.6 + 180) % 360) - 180));
                  setPitch((prev) => Math.max(-75, Math.min(90, Math.round(prev + dy * 0.5))));
                }}
                onPointerUp={() => {
                  dragRef.current.active = false;
                }}
              >
                {sortedFaces.map((face, i) => {
                  const scaled = face.pts.map((p) => ({
                    x: p.px * scale3d,
                    y: p.py * scale3d,
                  }));
                  const pointsAttr = scaled
                    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                    .join(' ');
                  return (
                    <g key={i}>
                      <polygon
                        points={pointsAttr}
                        fill={face.shade}
                        stroke={face.shade}
                        strokeWidth="0.8"
                        strokeLinejoin="round"
                      />
                      {face.edgeStrokes.map((edgeType, eIdx) => {
                        if (!edgeType) return null;
                        const a = scaled[eIdx];
                        const b = scaled[(eIdx + 1) % scaled.length];
                        const isInnerSil = edgeType === 'inner-silhouette';
                        return (
                          <line
                            key={eIdx}
                            x1={a.x.toFixed(1)}
                            y1={a.y.toFixed(1)}
                            x2={b.x.toFixed(1)}
                            y2={b.y.toFixed(1)}
                            stroke={isInnerSil ? '#334155' : '#1e3a8a'}
                            strokeWidth={isInnerSil ? '1.0' : '1.3'}
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </g>
                  );
                })}
              </svg>

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setYaw(-36);
                    setPitch(28);
                  }}
                  className="px-2.5 py-1 text-xs border border-slate-200 rounded-md hover:border-teal-600 hover:text-teal-700"
                >
                  轴测视角
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYaw(0);
                    setPitch(0);
                  }}
                  className="px-2.5 py-1 text-xs border border-slate-200 rounded-md hover:border-teal-600 hover:text-teal-700"
                >
                  正对主视
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYaw(0);
                    setPitch(90);
                  }}
                  className="px-2.5 py-1 text-xs border border-slate-200 rounded-md hover:border-teal-600 hover:text-teal-700"
                >
                  正对俯视
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYaw(90);
                    setPitch(0);
                  }}
                  className="px-2.5 py-1 text-xs border border-slate-200 rounded-md hover:border-teal-600 hover:text-teal-700"
                >
                  正对左视
                </button>
              </div>
            </div>

            {/* Standard Engineering Three-View Drawing */}
            <div className="bg-white/95 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>
                  国标正投影三视图（黑=粗实线 · 红=细虚线{hasCircularFeatures ? ' · 青=细点画线' : ''}）
                </span>
              </div>

              <svg viewBox="0 0 265 250" className="w-full h-64" role="img" aria-label="正投影三视图图纸">
                {showGuides && (
                  <g stroke="#ef4444" strokeWidth="0.85" strokeDasharray="3 3" opacity="0.55">
                    {/* 长对正 */}
                    <line x1={frontOx} y1={frontOy + frontH} x2={topOx} y2={topOy} />
                    <line x1={frontOx + frontW} y1={frontOy + frontH} x2={topOx + frontW} y2={topOy} />
                    {/* 高平齐 */}
                    <line x1={frontOx + frontW} y1={frontOy} x2={leftOx} y2={leftOy} />
                    <line
                      x1={frontOx + frontW}
                      y1={frontOy + frontH}
                      x2={leftOx}
                      y2={leftOy + frontH}
                    />
                    {/* 45° 宽相等辅助折线 */}
                    <line
                      x1={frontOx + frontW + gap / 2}
                      y1={frontOy + frontH + gap / 2}
                      x2={frontOx + frontW + gap / 2 + topH + 14}
                      y2={frontOy + frontH + gap / 2 + topH + 14}
                      stroke="#0f766e"
                      strokeDasharray="none"
                      strokeWidth="1"
                    />
                    <line x1={topOx + frontW} y1={topOy} x2={leftOx} y2={topOy} stroke="#0f766e" />
                    <line x1={leftOx} y1={topOy} x2={leftOx} y2={leftOy + frontH} stroke="#0f766e" />
                    <line
                      x1={topOx + frontW}
                      y1={topOy + topH}
                      x2={leftOx + leftW}
                      y2={topOy + topH}
                      stroke="#0f766e"
                    />
                    <line
                      x1={leftOx + leftW}
                      y1={topOy + topH}
                      x2={leftOx + leftW}
                      y2={leftOy + frontH}
                      stroke="#0f766e"
                    />
                  </g>
                )}

                {/* Front View (主视图) */}
                <g>
                  <text
                    x={frontOx + frontW / 2}
                    y={frontOy - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#0f172a"
                    fontWeight="600"
                  >
                    主视图
                  </text>
                  {renderOrthoPrimitives(projection.front, frontOx, frontOy, frontH, 'f')}
                </g>

                {/* Top View (俯视图) */}
                <g>
                  <text
                    x={topOx + frontW / 2}
                    y={topOy + topH + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#0f172a"
                    fontWeight="600"
                  >
                    俯视图
                  </text>
                  {renderOrthoPrimitives(projection.top, topOx, topOy, topH, 't')}
                </g>

                {/* Left View (左视图) */}
                <g>
                  <text
                    x={leftOx + leftW / 2}
                    y={leftOy - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#0f172a"
                    fontWeight="600"
                  >
                    左视图
                  </text>
                  {renderOrthoPrimitives(projection.left, leftOx, leftOy, frontH, 'l')}
                </g>
              </svg>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                <span>
                  虚线统计：主({hiddenCounts.front > 0 ? '有' : '无'}) · 俯({hiddenCounts.top > 0 ? '有' : '无'}) · 左(
                  {hiddenCounts.left > 0 ? '有' : '无'})
                </span>
                <span>{hasCircularFeatures ? '青色点画线：圆心/对称轴' : '45° 青线：宽相等折线'}</span>
              </div>
            </div>
          </div>

          {/* Detailed Feature-to-Line Breakdown */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-900">
                当前立体「图线成因」逐视图拆解（为什么这里画实线 / 虚线 / 点画线？）
              </div>
              <span className="text-[11px] text-slate-500">配合上方「隐藏虚线自测」练习补全漏线</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {preset.lineBreakdown.map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900">{item.view}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                        item.lineType === '细虚线'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : item.lineType === '细点画线'
                            ? 'bg-teal-50 text-teal-800 border-teal-200'
                            : 'bg-slate-200/70 text-slate-800 border-slate-300'
                      }`}
                    >
                      {item.lineType}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-teal-800">{item.feature}</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{item.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Control & Exam Notes Deck */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">视角与补线自测控制</h4>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="yaw-slider" className="font-medium text-slate-700">
                水平旋转角 (方位)
              </label>
              <span className="font-mono text-teal-700 tabular-nums">{yaw}°</span>
            </div>
            <input
              id="yaw-slider"
              type="range"
              min={-180}
              max={180}
              value={yaw}
              onChange={(e) => setYaw(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="pitch-slider" className="font-medium text-slate-700">
                垂直俯仰角
              </label>
              <span className="font-mono text-teal-700 tabular-nums">{pitch}°</span>
            </div>
            <input
              id="pitch-slider"
              type="range"
              min={-60}
              max={90}
              value={pitch}
              onChange={(e) => setPitch(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowHidden((v) => !v)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
                showHidden
                  ? 'bg-red-50 border-red-300 text-red-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {showHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {showHidden ? '显示虚线（标准答案）' : '已隐藏虚线（补线自测中）'}
              </span>
              <span>{showHidden ? '点击自测' : '点击核对'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
                showGuides
                  ? 'bg-teal-50 border-teal-300 text-teal-800'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <RotateCw className="w-3.5 h-3.5" />
                显示三等关系辅助线
              </span>
              <span>{showGuides ? '已开启' : '已隐藏'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h4 className="text-sm font-semibold text-slate-900">当前模型补线要点：{preset.name}</h4>
          <p className="text-xs text-slate-600 leading-relaxed">{preset.examNote}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
          <h4 className="text-sm font-semibold text-slate-900">浙江选考三视图补线与画圆 5 要点</h4>
          <div>
            1. <strong>先对轮廓</strong>：主俯「长对正」、主左「高平齐」、俯左经 45° 线「宽相等」。
          </div>
          <div>
            2. <strong>找切槽与通孔</strong>：凡是挖通的方孔、圆孔或背面暗槽，必在另外两视图产生对应交线。
          </div>
          <div>
            3. <strong>判实虚</strong>：面向视线无遮挡画<strong>粗实线</strong>；被遮挡画<strong>细虚线</strong>；实虚重合只画粗实线。
          </div>
          <div>
            4. <strong>圆与点画线</strong>：圆柱/圆孔在一视图呈圆并画<strong>十字细点画线</strong>，另两视图呈矩形且通圆孔画红虚线；整圆标 <strong>Φ</strong>，≤180° 圆弧标 <strong>R</strong>！
          </div>
          <div>
            5. <strong>查闭合与相切</strong>：直槽交线不可悬空，而半圆弧与直线<strong>平滑相切处不画交线</strong>！
          </div>
        </div>
      </div>
    </div>
  );
}
