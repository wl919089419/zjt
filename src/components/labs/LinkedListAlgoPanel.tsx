import { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  ArrowRight,
  Copy,
  Check,
} from 'lucide-react';
import {
  LinkedListAlgoType,
  LINKED_LIST_ALGO_TEMPLATES,
  generateLinkedListAlgoSteps,
  traverseNumericChain,
} from '../../lib/itSimulations';

const ALGO_ORDER: LinkedListAlgoType[] = ['insert', 'delete', 'dedup', 'combine', 'merge', 'sort'];

export function LinkedListAlgoPanel() {
  const [algo, setAlgo] = useState<LinkedListAlgoType>('combine');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const steps = useMemo(() => generateLinkedListAlgoSteps(algo), [algo]);
  const template = LINKED_LIST_ALGO_TEMPLATES[algo];
  const step = steps[Math.min(stepIdx, steps.length - 1)];

  useEffect(() => {
    setIsPlaying(false);
    setStepIdx(0);
    setCopied(false);
  }, [algo]);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, steps.length]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(template.codeLines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in restricted iframes; silently ignore
    }
  };

  // Map node index -> active pointer tags like ['p', 'q']
  const pointersByNode = useMemo(() => {
    const map: Record<number, string[]> = {};
    for (const [name, idx] of Object.entries(step.pointers)) {
      if (idx >= 0) {
        if (!map[idx]) map[idx] = [];
        map[idx].push(name);
      }
    }
    return map;
  }, [step.pointers]);

  const headColorClasses = (color: 'blue' | 'teal' | 'purple') => {
    if (color === 'teal') return 'bg-teal-50 text-teal-800 border-teal-300';
    if (color === 'purple') return 'bg-indigo-50 text-indigo-800 border-indigo-300';
    return 'bg-blue-50 text-blue-800 border-blue-300';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: 6 Exam Pattern Selector + Logical Chains + Physical 2D Array Table + Playback */}
      <div className="lg:col-span-7 space-y-5">
        {/* 6 Exam Pattern Tabs */}
        <div className="bg-white/95 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              浙江选考链表六大必考算法题型（切换查看代码模板与步进动画）
            </span>
            <span className="text-[11px] font-medium text-blue-700">{template.examFreq}</span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="链表六大考点题型">
            {ALGO_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={algo === id}
                onClick={() => setAlgo(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  algo === id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {LINKED_LIST_ALGO_TEMPLATES[id].shortTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Logical Chain(s) Visualizer */}
        <div className="bg-white/95 border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-900">逻辑链结构实时演变（指针重连可视化）</span>
            <span className="font-mono text-slate-500 tabular-nums">
              步骤 {stepIdx + 1} / {steps.length}
            </span>
          </div>

          <div className="space-y-3.5">
            {step.heads.map((h) => {
              const chain = traverseNumericChain(step.nodes, h.index);
              return (
                <div key={`${h.label}-${h.index}`} className="p-3 rounded-lg bg-slate-50/80 border border-slate-200/90">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-1 text-[11px] font-mono font-bold rounded border whitespace-nowrap ${headColorClasses(
                        h.color
                      )}`}
                    >
                      {h.label} ({h.index}) →
                    </span>

                    {chain.map((nodeIdx, pos) => {
                      const n = step.nodes[nodeIdx];
                      const isModified = step.modifiedIndices.includes(nodeIdx);
                      const ptrs = pointersByNode[nodeIdx] ?? [];
                      return (
                        <div key={nodeIdx} className="flex items-center gap-1.5">
                          <div className="flex flex-col items-center">
                            <div className="h-5 flex items-center gap-1">
                              {ptrs.map((pName) => (
                                <span
                                  key={pName}
                                  className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded leading-none"
                                >
                                  {pName}
                                </span>
                              ))}
                            </div>
                            <div
                              className={`flex items-center rounded-lg border overflow-hidden transition-colors ${
                                isModified
                                  ? 'border-blue-600 ring-2 ring-blue-100 bg-blue-50/40'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              <div className="px-1.5 py-1.5 bg-slate-100 text-[10px] font-mono text-slate-600 border-r border-slate-200">
                                [{nodeIdx}]
                              </div>
                              <div className="px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 tabular-nums">
                                {n.data}
                              </div>
                              {n.count !== undefined && (
                                <div
                                  className={`px-2 py-1.5 text-[10px] font-mono font-bold border-l border-slate-200 tabular-nums ${
                                    isModified
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-emerald-50/70 text-emerald-700'
                                  }`}
                                >
                                  个数:{n.count}
                                </div>
                              )}
                              <div
                                className={`px-1.5 py-1.5 text-[10px] font-mono border-l border-slate-200 tabular-nums ${
                                  isModified ? 'bg-blue-100 text-blue-800 font-bold' : 'bg-slate-50 text-slate-600'
                                }`}
                              >
                                {n.next}
                              </div>
                            </div>
                          </div>
                          {pos < chain.length - 1 ? (
                            <ArrowRight className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-5" />
                          ) : (
                            <span className="text-[11px] font-mono text-slate-400 mt-5">→ -1</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Step Narration + Playback Controls */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-slate-800 leading-relaxed">
            <strong className="text-blue-800">第 {stepIdx + 1} 步执行说明：</strong>
            {step.description}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (stepIdx >= steps.length - 1) setStepIdx(0);
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? '暂停演示' : stepIdx >= steps.length - 1 ? '重新播放' : '自动播放'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((prev) => Math.max(0, prev - 1));
                }}
                disabled={stepIdx === 0}
                aria-label="上一步"
                className="p-2 text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-35"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
                }}
                disabled={stepIdx >= steps.length - 1}
                aria-label="下一步"
                className="p-2 text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-35"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(0);
                }}
                aria-label="重置演示"
                className="p-2 text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-600">
              {Object.entries(step.pointers).map(([k, v]) => (
                <span key={k} className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded">
                  {k}={v}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Synchronized Underlying Physical 2D Array */}
        {(() => {
          const hasCount = step.nodes.some((n) => n.count !== undefined);
          return (
            <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2.5">
                <span>
                  同步物理存储表{' '}
                  <code className="font-mono text-slate-800">
                    {hasCount ? 'a = [[值, 个数, 指针], ...]' : 'a = [[值, 指针], ...]'}
                  </code>
                </span>
                <span>
                  {hasCount
                    ? '绿底=个数累加 · 蓝底=本步改写指针 · 删除线=已脱离逻辑链'
                    : '蓝底=本步改写指针 · 删除线=已脱离逻辑链'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-center text-xs font-mono border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500">
                      <th className="border border-slate-200 py-1.5 px-2 text-left font-sans">物理下标 i</th>
                      {step.nodes.map((_, i) => (
                        <th key={i} className="border border-slate-200 py-1.5 px-2.5">
                          [{i}]
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-200 py-1.5 px-2 text-left font-sans text-slate-600">
                        数据 a[i][0]
                      </td>
                      {step.nodes.map((n, i) => {
                        const isRemoved = step.removedIndices.includes(i);
                        return (
                          <td
                            key={i}
                            className={`border border-slate-200 py-1.5 px-2.5 font-semibold ${
                              isRemoved ? 'bg-slate-100 text-slate-400 line-through' : 'bg-white text-slate-900'
                            }`}
                          >
                            {n.data}
                          </td>
                        );
                      })}
                    </tr>
                    {hasCount && (
                      <tr>
                        <td className="border border-slate-200 py-1.5 px-2 text-left font-sans text-slate-600">
                          个数 a[i][1]
                        </td>
                        {step.nodes.map((n, i) => {
                          const isMod = step.modifiedIndices.includes(i);
                          const isRemoved = step.removedIndices.includes(i);
                          return (
                            <td
                              key={i}
                              className={`border border-slate-200 py-1.5 px-2.5 font-bold ${
                                isMod
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isRemoved
                                    ? 'bg-slate-100 text-slate-400 line-through'
                                    : 'bg-white text-emerald-700'
                              }`}
                            >
                              {n.count ?? 1}
                            </td>
                          );
                        })}
                      </tr>
                    )}
                    <tr>
                      <td className="border border-slate-200 py-1.5 px-2 text-left font-sans text-slate-600">
                        {hasCount ? '指针 a[i][2]' : '指针 a[i][1]'}
                      </td>
                      {step.nodes.map((n, i) => {
                        const isMod = step.modifiedIndices.includes(i);
                        const isRemoved = step.removedIndices.includes(i);
                        return (
                          <td
                            key={i}
                            className={`border border-slate-200 py-1.5 px-2.5 font-bold ${
                              isMod
                                ? 'bg-blue-100 text-blue-800'
                                : isRemoved
                                  ? 'bg-slate-100 text-slate-400'
                                  : 'bg-white text-blue-700'
                            }`}
                          >
                            {n.next}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Right: Authentic Zhejiang Gaokao Standard Python Code Template with Synchronized Highlight */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
            <div>
              <h4 className="text-xs font-bold text-slate-900">{template.title}</h4>
              <div className="text-[11px] text-slate-500 mt-0.5">浙江选考 Python 标准代码模板（逐行同步高亮）</div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-blue-500 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copied ? '已复制' : '复制模板'}
            </button>
          </div>

          <div className="p-3 bg-slate-900 text-slate-100 font-mono text-[11.5px] leading-relaxed overflow-x-auto">
            {template.codeLines.map((line, i) => {
              const lineNo = i + 1;
              const isActive = step.codeLine === lineNo;
              return (
                <div
                  key={lineNo}
                  className={`px-2 py-1 rounded flex items-start gap-2.5 transition-colors ${
                    isActive ? 'bg-blue-600/40 text-white font-semibold' : 'text-slate-300'
                  }`}
                >
                  <span className="text-slate-500 select-none w-4 text-right shrink-0">{lineNo}</span>
                  <span className="whitespace-pre">{line}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs text-slate-600 leading-relaxed">
          <h4 className="text-sm font-semibold text-slate-900">考场填空防错指南</h4>
          <p className="text-slate-700 bg-amber-50/70 border border-amber-200 rounded-lg p-3">
            {template.examPitfall}
          </p>
          <div className="pt-1 space-y-1 text-[11px]">
            <div>
              · <strong>通用套路</strong>：链表遍历模板永远是 <code className="font-mono text-slate-900">while p != -1: ... p = a[p][1]</code>。
            </div>
            <div>
              · <strong>双指针技巧</strong>：凡是涉及在 <code className="font-mono text-slate-900">p</code> 前面插入或删除 <code className="font-mono text-slate-900">p</code>，必开前驱指针 <code className="font-mono text-slate-900">q</code> 并记住更新顺序 <code className="font-mono text-slate-900">q, p = p, a[p][1]</code>！
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
