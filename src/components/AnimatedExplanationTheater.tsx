import { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Terminal,
  Code2,
  Layers,
} from 'lucide-react';
import type {
  ExplanationVisualSequence,
  VisualPayload,
  VisualTone,
} from '../lib/explanationVisualizer';

interface AnimatedExplanationTheaterProps {
  sequence: ExplanationVisualSequence;
  altSequence?: ExplanationVisualSequence;
  primaryLabel?: string;
  altLabel?: string;
  accent?: 'blue' | 'teal';
  fullText?: string;
  compact?: boolean;
}

const TONE_BADGE: Record<VisualTone, string> = {
  blue: 'bg-blue-600 text-white',
  amber: 'bg-amber-500 text-white',
  emerald: 'bg-emerald-600 text-white',
  red: 'bg-red-600 text-white',
};

const TONE_SOFT: Record<VisualTone, string> = {
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  amber: 'bg-amber-50 text-amber-900 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  red: 'bg-red-50 text-red-800 border-red-200',
};

function PythonExecStage({
  visual,
}: {
  visual: Extract<VisualPayload, { kind: 'python_exec' }>;
}) {
  const codeBoxRef = useRef<HTMLDivElement | null>(null);
  const filledSet = new Set(visual.filledLines ?? []);

  // Keep active code line visible inside the code box WITHOUT scrolling the outer page
  useEffect(() => {
    const box = codeBoxRef.current;
    if (!box || visual.activeLine < 0) return;
    const lineEl = box.querySelector<HTMLElement>(`[data-py-line="${visual.activeLine}"]`);
    if (!lineEl) return;
    const top = lineEl.offsetTop;
    const bottom = top + lineEl.offsetHeight;
    const viewTop = box.scrollTop;
    const viewBottom = viewTop + box.clientHeight;
    if (top < viewTop + 20 || bottom > viewBottom - 20) {
      box.scrollTo({
        top: Math.max(0, top - box.clientHeight / 2 + lineEl.offsetHeight / 2),
        behavior: 'smooth',
      });
    }
  }, [visual.activeLine]);

  const branchTone =
    visual.branchEval && /=>\s*True\b/i.test(visual.branchEval)
      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
      : visual.branchEval && /=>\s*False\b/i.test(visual.branchEval)
        ? 'bg-amber-50 border-amber-300 text-amber-950'
        : 'bg-blue-50 border-blue-200 text-blue-900';

  const actionTone =
    visual.actionTag.includes('输出') || visual.actionTag.includes('完成') || visual.actionTag.includes('结束')
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : visual.actionTag.includes('判断') || visual.actionTag.includes('循环')
        ? 'bg-amber-100 text-amber-950 border-amber-300'
        : visual.actionTag.includes('调用') || visual.actionTag.includes('返回')
          ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
          : 'bg-blue-100 text-blue-900 border-blue-300';

  return (
    <div className="space-y-3">
      {/* Top Status Strip: Action Tag + Live Branch Expression Evaluation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${actionTone}`}
          >
            <Code2 className="w-3 h-3" />
            {visual.actionTag}
          </span>
          {visual.activeLine >= 0 && (
            <span className="text-[11px] font-mono text-slate-500">
              正在执行第 {visual.activeLine + 1} 行
            </span>
          )}
        </div>

        {visual.branchEval && (
          <div
            className={`px-2.5 py-0.5 rounded-md border text-[11px] font-mono font-semibold ${branchTone}`}
            style={{ fontVariantLigatures: 'none' }}
          >
            条件求值：{visual.branchEval}
          </div>
        )}
      </div>

      {/* Main Debugger Split: Python Code (Left) + Variables & Console (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Left: Synchronized Python Source Panel */}
        <div className="lg:col-span-7 bg-slate-900 rounded-lg border border-slate-800 overflow-hidden flex flex-col">
          <div className="px-3 py-1.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-mono font-semibold text-slate-300">Python 代码单步追踪</span>
            {filledSet.size > 0 && (
              <span className="text-[10px] text-emerald-300 font-medium">
                已自动代入参考答案以演示完整运行
              </span>
            )}
          </div>
          <div
            ref={codeBoxRef}
            className="relative p-1.5 sm:p-2 max-h-[248px] sm:max-h-[272px] overflow-y-auto font-mono text-[11px] sm:text-[12px] leading-relaxed space-y-0.5"
            style={{ fontVariantLigatures: 'none' }}
          >
            {visual.codeLines.map((line, idx) => {
              const isActive = idx === visual.activeLine;
              const isFilled = filledSet.has(idx);
              return (
                <div
                  key={idx}
                  data-py-line={idx}
                  className={`flex items-start gap-2 px-2 py-1 rounded transition-colors ${
                    isActive
                      ? 'bg-blue-600/40 text-white font-semibold border-l-2 border-sky-400'
                      : 'text-slate-300 border-l-2 border-transparent'
                  }`}
                >
                  <span
                    className={`w-3 shrink-0 select-none text-center ${
                      isActive ? 'text-sky-300' : 'text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    ▶
                  </span>
                  <span className="w-5 shrink-0 text-right text-slate-500 select-none tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre flex-1 overflow-x-auto">{line || ' '}</span>
                  {isFilled && (
                    <span className="shrink-0 px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-sans text-emerald-300">
                      答案代入
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Live Variables + Call Stack + Console Output */}
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          {/* Live Variable Watch */}
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex-1 flex flex-col">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mb-2">
              <span>实时变量监视</span>
              <span className="font-mono text-slate-400 tabular-nums">
                {visual.variables.length} 个变量
              </span>
            </div>
            {visual.variables.length === 0 ? (
              <div className="text-[11px] text-slate-400 my-auto py-3 text-center">
                （当前尚无局部/全局变量，点击下一步开始执行）
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[168px] overflow-y-auto pr-0.5">
                {visual.variables.map((v) => (
                  <div
                    key={v.name}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs transition-colors ${
                      v.changed
                        ? 'bg-amber-50 border-amber-400 text-amber-950'
                        : 'bg-slate-50/80 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="font-mono font-bold text-slate-900 shrink-0"
                        style={{ fontVariantLigatures: 'none' }}
                      >
                        {v.name}
                      </span>
                      <span className="px-1 py-0.2 rounded bg-slate-200/80 text-[10px] font-mono text-slate-600 shrink-0">
                        {v.typeTag}
                      </span>
                      {v.changed && (
                        <span className="px-1 py-0.2 rounded bg-amber-500 text-white text-[9px] font-semibold shrink-0">
                          更新
                        </span>
                      )}
                    </div>
                    <span
                      className="font-mono font-semibold text-right break-all text-[11px] text-blue-900"
                      style={{ fontVariantLigatures: 'none' }}
                    >
                      {v.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Call Stack (only when inside function calls) */}
          {visual.callStack && visual.callStack.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-lg p-2.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 mb-1.5">
                <Layers className="w-3 h-3 text-indigo-600" />
                <span>函数调用栈</span>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                {visual.callStack.map((frame, fIdx) => (
                  <span key={fIdx} className="inline-flex items-center gap-1">
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        fIdx === visual.callStack!.length - 1
                          ? 'bg-indigo-600 text-white border-indigo-700 font-semibold'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {frame}
                    </span>
                    {fIdx < visual.callStack!.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Live Console Output */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-slate-400 mb-1">
              <Terminal className="w-3 h-3 text-emerald-400" />
              <span>控制台输出 (stdout)</span>
            </div>
            <div
              className="font-mono text-[11px] min-h-[26px] max-h-[64px] overflow-y-auto space-y-0.5"
              style={{ fontVariantLigatures: 'none' }}
            >
              {visual.stdout.length === 0 ? (
                <span className="text-slate-500">（暂无 print 输出）</span>
              ) : (
                visual.stdout.map((outLine, oIdx) => (
                  <div key={oIdx} className="text-emerald-300 font-semibold">
                    &gt; {outLine}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Live 1D Array / List Cell Strip with Floating Index Pointers */}
      {visual.arrayPreview && visual.arrayPreview.items.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-700">
              数组 / 列表实时状态：
              <code className="ml-1 px-1.5 py-0.5 rounded bg-slate-100 font-mono text-blue-800">
                {visual.arrayPreview.name}
              </code>
            </span>
            {visual.arrayPreview.pointers && visual.arrayPreview.pointers.length > 0 && (
              <span className="text-[10px] text-slate-500">上方标签为当前索引变量指向位置</span>
            )}
          </div>
          <div className="flex items-end gap-1.5 overflow-x-auto pb-1 pt-6">
            {visual.arrayPreview.items.map((item) => {
              const ptrs = (visual.arrayPreview?.pointers ?? []).filter((p) => p.idx === item.idx);
              const cellCls =
                item.state === 'changed'
                  ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold ring-2 ring-amber-200'
                  : item.state === 'active' || ptrs.length > 0
                    ? 'bg-blue-50 border-blue-500 text-blue-950 font-bold'
                    : 'bg-slate-50 border-slate-300 text-slate-800';
              return (
                <div
                  key={item.idx}
                  className="relative flex flex-col items-center shrink-0 min-w-[46px]"
                >
                  {ptrs.length > 0 && (
                    <div className="absolute -top-6 flex items-center gap-1 whitespace-nowrap">
                      {ptrs.map((p, pIdx) => (
                        <span
                          key={pIdx}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${TONE_BADGE[p.tone]}`}
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className={`w-full px-2 py-1.5 rounded-md border text-center text-xs font-mono transition-all duration-200 ${cellCls}`}
                    style={{ fontVariantLigatures: 'none' }}
                  >
                    {item.val}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 mt-0.5 tabular-nums">
                    [{item.idx}]
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function VisualStage({ visual, accent }: { visual: VisualPayload; accent: 'blue' | 'teal' }) {
  if (visual.kind === 'python_exec') {
    return <PythonExecStage visual={visual} />;
  }

  if (visual.kind === 'linked_list') {
    return (
      <div className="space-y-3">
        <div className="flex items-end gap-2 overflow-x-auto pb-2 pt-5">
          {visual.nodes.map((node, i) => {
            const ptrs = visual.pointers.filter((p) => p.idx === node.idx);
            const cardStyle =
              node.state === 'deleted'
                ? 'bg-red-50 border-red-300 text-red-700 opacity-60 line-through'
                : node.state === 'merged'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : node.state === 'active'
                    ? 'bg-blue-50 border-blue-500 text-blue-950 ring-2 ring-blue-100'
                    : node.state === 'new'
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : 'bg-white border-slate-300 text-slate-800';

            return (
              <div key={`${node.idx}-${i}`} className="flex items-center gap-1.5 shrink-0">
                <div className="relative flex flex-col items-center">
                  {ptrs.length > 0 && (
                    <div className="absolute -top-6 flex items-center gap-1 whitespace-nowrap">
                      {ptrs.map((p, pIdx) => (
                        <span
                          key={pIdx}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shadow-xs ${TONE_BADGE[p.tone]}`}
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className={`rounded-lg border px-2.5 py-1.5 transition-all duration-300 min-w-[78px] ${cardStyle}`}
                  >
                    <div className="text-[10px] font-mono text-slate-400 flex justify-between gap-2">
                      <span>[{node.idx}]</span>
                      <span>next:{node.next}</span>
                    </div>
                    <div
                      className="text-xs font-mono font-bold text-center mt-0.5"
                      style={{ fontVariantLigatures: 'none' }}
                    >
                      {node.val}
                    </div>
                  </div>
                </div>
                {i < visual.nodes.length - 1 && (
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 ${
                      node.state === 'deleted' ? 'text-red-300' : 'text-slate-400'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {visual.chainOutput && visual.chainOutput.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-mono">
            <span className="font-sans font-semibold text-slate-500">当前链遍历序列：</span>
            {visual.chainOutput.map((val, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800 font-semibold"
              >
                {val}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (visual.kind === 'stack_queue') {
    const isStack = visual.mode === 'stack';
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-slate-700">
            {isStack ? 'LIFO 栈容器（顶进顶出）' : 'FIFO 缓冲队列（队尾入队 · 队首出队）'}
          </span>
          <div className="flex items-center gap-2">
            {visual.maxDepth !== undefined && (
              <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 font-mono text-blue-800 font-semibold">
                峰值深度：{visual.maxDepth}
              </span>
            )}
            {visual.actionBadge && (
              <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                {visual.actionBadge}
              </span>
            )}
          </div>
        </div>

        {isStack ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
              <div className="text-[11px] text-slate-500 mb-1.5">待入栈序列</div>
              <div className="flex flex-wrap gap-1 min-h-[28px]">
                {visual.incoming && visual.incoming.length > 0 ? (
                  visual.incoming.map((x, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px]"
                    >
                      {x}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-400">（已全部入栈）</span>
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-1.5 p-2.5 min-h-[112px] rounded-b-xl border-x-2 border-b-2 border-slate-400 bg-white/90">
              {visual.items.length === 0 ? (
                <div className="text-center text-[11px] text-slate-400 my-auto">（空栈）</div>
              ) : (
                visual.items.map((item, i) => (
                  <div
                    key={i}
                    className={`px-3 py-1.5 rounded-md border text-center text-xs font-mono font-bold transition-all duration-300 ${
                      item.state === 'active'
                        ? 'bg-blue-600 text-white border-blue-700'
                        : item.state === 'highlight'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                          : 'bg-slate-100 text-slate-800 border-slate-300'
                    }`}
                  >
                    {item.label}
                  </div>
                ))
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
              <div className="text-[11px] text-slate-500 mb-1.5">已出栈 / 计算轨迹</div>
              <div className="flex flex-wrap gap-1 min-h-[28px]">
                {visual.output && visual.output.length > 0 ? (
                  visual.output.map((x, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-mono text-[11px] font-semibold"
                    >
                      {x}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-400">（暂无出栈）</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto py-2 px-3 rounded-lg border-y-2 border-dashed border-slate-300 bg-white">
              <span className="text-[10px] font-mono font-bold text-blue-700 shrink-0">
                ← 队首 Head
              </span>
              {visual.items.length === 0 ? (
                <span className="text-xs text-slate-400 mx-auto">（队列为空 buf = []）</span>
              ) : (
                visual.items.map((item, i) => (
                  <div
                    key={i}
                    className={`px-3 py-1.5 rounded-md border text-xs font-mono font-bold shrink-0 transition-all duration-300 ${
                      item.state === 'highlight'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : item.state === 'active'
                          ? 'bg-blue-600 border-blue-700 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-800'
                    }`}
                  >
                    {item.label}
                  </div>
                ))
              )}
              <span className="text-[10px] font-mono font-bold text-amber-700 shrink-0 ml-auto">
                队尾 Tail ←
              </span>
            </div>
            {visual.output && visual.output.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <span className="font-sans font-semibold text-slate-500">已出队上传：</span>
                {visual.output.map((x, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold"
                  >
                    {x}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (visual.kind === 'binary_tree') {
    const nodeMap = new Map(visual.nodes.map((n) => [n.id, n]));
    return (
      <div className="space-y-2.5">
        <div className="bg-white border border-slate-200 rounded-lg p-2 flex justify-center overflow-x-auto">
          <svg viewBox="0 0 360 192" className="w-full max-w-[400px] h-44">
            {visual.edges.map((e, i) => {
              const a = nodeMap.get(e.from);
              const b = nodeMap.get(e.to);
              if (!a || !b) return null;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={e.highlight ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={e.highlight ? 2.5 : 1.8}
                />
              );
            })}
            {visual.nodes.map((n) => {
              const fill =
                n.state === 'highlight'
                  ? '#10b981'
                  : n.state === 'active'
                    ? '#2563eb'
                    : n.state === 'root'
                      ? '#f59e0b'
                      : n.state === 'visited'
                        ? '#dbeafe'
                        : '#ffffff';
              const stroke =
                n.state === 'highlight'
                  ? '#047857'
                  : n.state === 'active'
                    ? '#1d4ed8'
                    : n.state === 'root'
                      ? '#b45309'
                      : '#94a3b8';
              const textFill =
                n.state === 'highlight' || n.state === 'active' || n.state === 'root'
                  ? '#ffffff'
                  : '#0f172a';
              return (
                <g key={n.id}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={18}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={2}
                  />
                  <text
                    x={n.x}
                    y={n.y + 4}
                    textAnchor="middle"
                    fill={textFill}
                    fontSize={n.label.length > 3 ? 9.5 : 12}
                    fontWeight="700"
                    fontFamily="ui-monospace, monospace"
                  >
                    {n.label}
                  </text>
                  {n.sub && (
                    <text
                      x={n.x}
                      y={n.y + 30}
                      textAnchor="middle"
                      fill="#475569"
                      fontSize={9.5}
                      fontFamily="ui-monospace, monospace"
                    >
                      {n.sub}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {visual.sequence && visual.sequence.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
            {visual.seqTitle && (
              <span className="font-sans font-semibold text-slate-600">{visual.seqTitle}：</span>
            )}
            {visual.sequence.map((s, i) => (
              <span
                key={i}
                className={`px-2 py-0.5 rounded border font-semibold ${
                  s.accent
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : s.active
                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                      : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (visual.kind === 'array_pointers') {
    return (
      <div className="space-y-3">
        <div className="flex items-end gap-1.5 overflow-x-auto pb-1 pt-6">
          {visual.cells.map((cell, i) => {
            const ptrs = (visual.pointers ?? []).filter((p) => p.idx === i);
            const cls =
              cell.state === 'match'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                : cell.state === 'active'
                  ? 'bg-blue-600 border-blue-700 text-white font-bold shadow-xs'
                  : cell.state === 'window'
                    ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                    : cell.state === 'error'
                      ? 'bg-red-50 border-red-400 text-red-800 font-bold'
                      : cell.state === 'dim'
                        ? 'bg-slate-100 border-slate-200 text-slate-400'
                        : 'bg-white border-slate-300 text-slate-800';
            return (
              <div key={i} className="relative flex flex-col items-center shrink-0 min-w-[52px]">
                {ptrs.length > 0 && (
                  <div className="absolute -top-6 flex items-center gap-1 whitespace-nowrap">
                    {ptrs.map((p, idx) => (
                      <span
                        key={idx}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${TONE_BADGE[p.tone]}`}
                      >
                        {p.name}
                      </span>
                    ))}
                  </div>
                )}
                <div
                  className={`w-full px-2 py-2 rounded-lg border text-center text-xs font-mono transition-all duration-300 ${cls}`}
                  style={{ fontVariantLigatures: 'none' }}
                >
                  {cell.val}
                </div>
                <span className="text-[10px] font-mono text-slate-400 mt-1">{cell.idx}</span>
              </div>
            );
          })}
        </div>

        {visual.vars && visual.vars.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {visual.vars.map((v, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold ${
                  TONE_SOFT[v.tone ?? 'blue']
                }`}
                style={{ fontVariantLigatures: 'none' }}
              >
                <span className="opacity-75">{v.name}:</span>
                <span>{v.value}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (visual.kind === 'timeline_bars') {
    const isIntervals = visual.layout === 'intervals';
    return (
      <div className="space-y-3">
        {isIntervals ? (
          <div className="space-y-2 bg-white border border-slate-200 rounded-lg p-3">
            {visual.items.map((item, i) => {
              const max = item.maxVal ?? 10;
              const leftPct = ((item.start ?? 0) / max) * 100;
              const widthPct = Math.max(8, (((item.end ?? item.value) - (item.start ?? 0)) / max) * 100);
              const barCls =
                item.state === 'selected'
                  ? 'bg-emerald-500 text-white'
                  : item.state === 'conflict'
                    ? 'bg-red-100 border border-dashed border-red-400 text-red-700'
                    : item.state === 'active'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-700';
              return (
                <div key={i} className="flex items-center gap-2 text-[11px]">
                  <span className="w-24 font-mono text-slate-600 shrink-0 truncate">{item.label}</span>
                  <div className="flex-1 h-6 bg-slate-100 rounded relative overflow-hidden">
                    <div
                      className={`absolute top-0.5 bottom-0.5 rounded px-1.5 flex items-center text-[10px] font-mono font-bold transition-all duration-300 ${barCls}`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    >
                      {item.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
            {visual.threshold && (
              <div className="flex justify-end text-[10px] font-mono text-red-600 font-semibold">
                参考阈值线：{visual.threshold.label}
              </div>
            )}
            <div className="flex items-end gap-1.5 h-32 pt-3 overflow-x-auto">
              {visual.items.map((item, i) => {
                const max = item.maxVal ?? Math.max(...visual.items.map((x) => x.value), 1);
                const hPct = Math.max(12, Math.min(100, (item.value / max) * 100));
                const barCls =
                  item.state === 'exceed'
                    ? 'bg-red-500'
                    : item.state === 'selected'
                      ? 'bg-emerald-500'
                      : item.state === 'active'
                        ? 'bg-blue-600'
                        : 'bg-slate-300';
                return (
                  <div key={i} className="flex-1 min-w-[36px] h-full flex flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-mono font-bold text-slate-700">{item.value}</span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={`w-full max-w-[32px] rounded-t-md transition-all duration-300 ${barCls}`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 truncate max-w-full">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {visual.vars && visual.vars.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {visual.vars.map((v, i) => (
              <span
                key={i}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold ${
                  TONE_SOFT[v.tone ?? 'blue']
                }`}
              >
                {v.name}: {v.value}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (visual.kind === 'bits_storage') {
    return (
      <div className="space-y-3">
        {visual.mode === 'bits' && visual.bits ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {visual.bits.map((b, i) => (
              <div
                key={i}
                className={`w-12 rounded-lg border p-1.5 text-center transition-all duration-300 ${
                  b.active
                    ? 'bg-blue-600 border-blue-700 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className={`text-[10px] font-mono ${b.active ? 'text-blue-100' : 'text-slate-400'}`}>
                  ×{b.weight}
                </div>
                <div className="text-base font-mono font-bold">{b.bit}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {(visual.formulaBlocks ?? []).map((blk, i) => (
              <div key={i} className="flex items-center gap-2">
                <div
                  className={`px-3 py-2 rounded-lg border text-xs transition-all duration-300 ${
                    blk.active
                      ? 'bg-blue-50 border-blue-400 text-blue-950'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-[10px] text-slate-500">{blk.label}</div>
                  <div className="font-mono font-bold mt-0.5">{blk.expr} → {blk.result}</div>
                </div>
                {i < (visual.formulaBlocks?.length ?? 0) - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </div>
            ))}
          </div>
        )}
        {visual.summary && (
          <div className="text-xs font-mono font-semibold text-blue-800 bg-blue-50/70 border border-blue-200 rounded-lg px-3 py-1.5">
            {visual.summary}
          </div>
        )}
      </div>
    );
  }

  if (visual.kind === 'memory_refs') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-white border border-slate-200 rounded-lg p-3">
        <div className="space-y-2">
          <div className="text-[10px] font-semibold text-slate-400 uppercase">变量引用（栈帧）</div>
          {visual.vars.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded font-mono text-xs font-bold ${TONE_BADGE[v.tone]}`}>
                {v.name}
              </span>
              <span className="flex-1 border-t-2 border-dashed border-slate-300" />
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-[10px] font-mono text-slate-500">#{v.targetId}</span>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <div className="text-[10px] font-semibold text-slate-400 uppercase">内存对象（堆区）</div>
          {visual.objects.map((obj) => (
            <div
              key={obj.id}
              className={`p-2.5 rounded-lg border transition-all duration-300 ${
                obj.highlight
                  ? 'bg-amber-50 border-amber-400 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>#{obj.id} · {obj.type}</span>
                {obj.shared && (
                  <span className="text-red-600 font-bold">共享引用!</span>
                )}
              </div>
              <div className="text-xs font-mono font-bold mt-1">{obj.value}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visual.kind === 'circuit_signal') {
    const activeAccent =
      accent === 'teal'
        ? 'bg-teal-600 border-teal-700 text-white'
        : 'bg-blue-600 border-blue-700 text-white';
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {visual.blocks.map((b, i) => {
            const cls =
              b.level === 'active'
                ? activeAccent
                : b.level === 'high'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : b.level === 'mid'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : b.level === 'low'
                      ? 'bg-slate-100 border-slate-300 text-slate-700'
                      : 'bg-white border-slate-200 text-slate-400';
            return (
              <div key={b.id} className="flex items-center gap-2">
                <div className={`px-3 py-2 rounded-lg border transition-all duration-300 ${cls}`}>
                  <div className="text-xs font-bold">{b.label}</div>
                  {b.sub && <div className="text-[10px] opacity-85 mt-0.5 font-mono">{b.sub}</div>}
                </div>
                {i < visual.blocks.length - 1 && (
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 ${
                      visual.activeLinkIdx !== undefined && i <= visual.activeLinkIdx
                        ? accent === 'teal'
                          ? 'text-teal-600'
                          : 'text-blue-600'
                        : 'text-slate-300'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
        {visual.meters && visual.meters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {visual.meters.map((m, i) => (
              <span
                key={i}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold ${
                  TONE_SOFT[m.tone ?? 'emerald']
                }`}
              >
                {m.label}：{m.value}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // geometry_force
  if (visual.mode === 'threeview') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {(visual.views ?? []).map((v, i) => (
          <div
            key={i}
            className={`p-3 rounded-lg border transition-all duration-300 ${
              v.active
                ? 'bg-teal-50/80 border-teal-400 text-teal-950'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span>{v.name}</span>
              {v.hasHidden && (
                <span className="text-[10px] font-mono text-amber-700">含虚线/中心线</span>
              )}
            </div>
            <p className="text-[11px] mt-1 opacity-85">{v.desc}</p>
          </div>
        ))}
      </div>
    );
  }

  // Force SVG diagram
  const deflected = (visual.activePhase ?? 0) > 0;
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row items-center gap-4">
      <svg viewBox="0 0 220 76" className="w-52 h-20 shrink-0">
        {visual.forceType === 'bending' ? (
          <>
            <path
              d={deflected ? 'M 25 36 Q 110 56 195 36' : 'M 25 36 L 195 36'}
              fill="none"
              stroke="#0f766e"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <line x1="110" y1="8" x2="110" y2={deflected ? '42' : '30'} stroke="#dc2626" strokeWidth="3" />
            <polygon points="104,26 116,26 110,36" fill="#dc2626" />
          </>
        ) : visual.forceType === 'tension' ? (
          <>
            <rect
              x={deflected ? '42' : '55'}
              y="28"
              width={deflected ? '136' : '110'}
              height="20"
              rx="4"
              fill="#ccfbf1"
              stroke="#0f766e"
              strokeWidth="2.5"
            />
            <line x1="38" y1="38" x2="14" y2="38" stroke="#dc2626" strokeWidth="3" />
            <line x1="182" y1="38" x2="206" y2="38" stroke="#dc2626" strokeWidth="3" />
          </>
        ) : visual.forceType === 'compression' ? (
          <>
            <rect
              x={deflected ? '66' : '55'}
              y={deflected ? '24' : '28'}
              width={deflected ? '88' : '110'}
              height={deflected ? '28' : '20'}
              rx="4"
              fill="#ccfbf1"
              stroke="#0f766e"
              strokeWidth="2.5"
            />
            <line x1="14" y1="38" x2="50" y2="38" stroke="#dc2626" strokeWidth="3" />
            <line x1="206" y1="38" x2="170" y2="38" stroke="#dc2626" strokeWidth="3" />
          </>
        ) : (
          <>
            <rect x="45" y="26" width="64" height="22" rx="3" fill="#ccfbf1" stroke="#0f766e" strokeWidth="2" />
            <rect
              x="109"
              y={deflected ? '34' : '26'}
              width="64"
              height="22"
              rx="3"
              fill="#99f6e4"
              stroke="#0f766e"
              strokeWidth="2"
            />
            <line x1="109" y1="10" x2="109" y2="68" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
          </>
        )}
      </svg>
      <div className="space-y-1 text-xs">
        <div className="font-bold text-teal-900">{visual.forceLabel}</div>
        <div className="text-[11px] text-slate-500">
          {deflected ? '外力作用下构件形变特征已显现' : '施加外力方向示意'}
        </div>
      </div>
    </div>
  );
}

export function AnimatedExplanationTheater({
  sequence,
  altSequence,
  primaryLabel = '结构图解',
  altLabel = 'Python 代码执行',
  accent = 'blue',
  fullText,
  compact = false,
}: AnimatedExplanationTheaterProps) {
  const [viewMode, setViewMode] = useState<'primary' | 'alt'>('primary');
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFullText, setShowFullText] = useState(false);

  const activeSequence = viewMode === 'alt' && altSequence ? altSequence : sequence;
  const total = activeSequence.steps.length;
  const safeIdx = Math.min(stepIdx, Math.max(0, total - 1));
  const current = activeSequence.steps[safeIdx];

  useEffect(() => {
    setViewMode('primary');
    setStepIdx(0);
    setIsPlaying(false);
  }, [sequence.themeTitle]);

  useEffect(() => {
    if (!isPlaying) return;
    if (safeIdx >= total - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, total - 1));
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIdx, total]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (safeIdx >= total - 1) setStepIdx(0);
      setIsPlaying(true);
    }
  };

  const primaryBtn =
    accent === 'teal'
      ? 'bg-teal-700 hover:bg-teal-800 text-white'
      : 'bg-blue-700 hover:bg-blue-800 text-white';

  const activePill =
    accent === 'teal'
      ? 'bg-teal-700 text-white border-teal-700'
      : 'bg-blue-700 text-white border-blue-700';

  if (!current) return null;

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white overflow-hidden ${
        compact ? 'mt-2.5' : ''
      }`}
    >
      {/* Header & Playback Controls */}
      <div className="px-3 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles
            className={`w-3.5 h-3.5 shrink-0 ${
              accent === 'teal' ? 'text-teal-700' : 'text-blue-700'
            }`}
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">
              动态可视化解析 · {activeSequence.themeTitle}
            </div>
            {!compact && (
              <div className="text-[11px] text-slate-500 truncate">{activeSequence.subtitle}</div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {altSequence && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 border border-slate-300/70">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setViewMode('primary');
                  setStepIdx(0);
                }}
                className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'primary'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {primaryLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setViewMode('alt');
                  setStepIdx(0);
                }}
                className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'alt'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {altLabel}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${primaryBtn}`}
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {isPlaying ? '暂停' : safeIdx >= total - 1 ? '重播动画' : '播放动画'}
            </button>
            <button
              type="button"
              aria-label="上一步解析"
              disabled={safeIdx <= 0}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((p) => Math.max(0, p - 1));
              }}
              className="inline-flex items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
            >
              <SkipBack className="w-3 h-3" />
              上一步
            </button>
            <button
              type="button"
              aria-label="下一步解析"
              disabled={safeIdx >= total - 1}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((p) => Math.min(total - 1, p + 1));
              }}
              className="inline-flex items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
            >
              下一步
              <SkipForward className="w-3 h-3" />
            </button>
            <button
              type="button"
              aria-label="重置解析动画"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(0);
              }}
              className="p-1 text-slate-500 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Step Progress Selector Strip */}
      <div className="px-3 sm:px-4 pt-2.5 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 max-w-full">
          {activeSequence.steps.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(idx);
              }}
              className={`shrink-0 rounded-md border font-mono text-[11px] transition-colors ${
                total > 10 ? 'px-2 py-0.5 min-w-[26px]' : 'px-2 py-0.5'
              } ${
                idx === safeIdx
                  ? activePill
                  : idx < safeIdx
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
              title={s.title}
            >
              {total > 10 ? `${idx + 1}` : `步骤 ${idx + 1}`}
            </button>
          ))}
        </div>
        <span className="font-mono text-slate-500 tabular-nums shrink-0">
          第 {safeIdx + 1} / {total} 步
        </span>
      </div>

      {/* Visual Canvas Area */}
      <div className="p-2.5 sm:p-4 space-y-3">
        <div className="p-2.5 sm:p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/90">
          <VisualStage visual={current.visual} accent={accent} />
        </div>

        {/* Synced Step Explanation Caption */}
        <div className="space-y-1.5 text-xs">
          <div className="font-bold text-slate-900">{current.title}</div>
          <p className="text-slate-700 leading-relaxed">{current.caption}</p>
          {current.formula && (
            <div
              className={`px-3 py-1.5 rounded-lg border font-mono text-[11px] font-semibold ${
                accent === 'teal'
                  ? 'bg-teal-50/70 border-teal-200 text-teal-950'
                  : 'bg-blue-50/70 border-blue-200 text-blue-950'
              }`}
              style={{ fontVariantLigatures: 'none' }}
            >
              {current.formula}
            </div>
          )}
        </div>

        {/* Collapsible Full Static Explanation Text */}
        {fullText && (
          <div className="pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowFullText((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
            >
              {showFullText ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {showFullText ? '收起完整文字解析' : '展开完整文字解析'}
            </button>
            {showFullText && (
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
                {fullText}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
