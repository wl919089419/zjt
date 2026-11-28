import { useState, useEffect, useMemo } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Shuffle, Sparkles, X } from 'lucide-react';
import {
  generateBinarySearchSteps,
  generateBubbleSortSteps,
  generateSelectionSortSteps,
} from '../../lib/itSimulations';
import type { LabPresetPayload } from '../../lib/examLabEngine';

type AlgoMode = 'binary' | 'bubble' | 'selection';

const PYTHON_SNIPPETS: Record<AlgoMode, string[]> = {
  binary: [
    'i, j = 0, len(d) - 1',
    'while i <= j:',
    '    m = (i + j) // 2',
    '    if d[m] == key:',
    '        break  # 找到目标下标 m',
    '    elif key < d[m]:',
    '        j = m - 1',
    '    else:',
    '        i = m + 1',
    '# 循环结束检查查找结果',
  ],
  bubble: [
    'for i in range(n - 1):',
    '    for j in range(n - 1, i, -1):',
    '        if d[j] < d[j - 1]:',
    '            d[j], d[j - 1] = d[j - 1], d[j]',
    '# 排序完成，数组 d 已升序排列',
  ],
  selection: [
    'for i in range(n - 1):',
    '    k = i',
    '    for j in range(i + 1, n):',
    '        if d[j] < d[k]:',
    '            k = j',
    '    if k != i:',
    '        d[i], d[k] = d[k], d[i]',
    '# 排序完成，数组 d 已升序排列',
  ],
};

const ALGO_GOALS: Record<
  AlgoMode,
  { goal: string; dataMeaning: string; watchPoint: string }
> = {
  binary: {
    goal: '在已按升序排好的数组中快速查找目标值 key：每次取区间中点 m 比较，把查找范围缩小一半，大幅减少比较次数。',
    dataMeaning: '柱状图中的升序数组 d 为待查找序列，右侧可输入要查找的目标值 key。',
    watchPoint: '观察左右边界指针 i、j 与中点 m 的变化规律；若未找到，循环结束时必满足 i = j + 1（i 指向插入位置）。',
  },
  bubble: {
    goal: '通过相邻元素两两比较并交换，每趟将当前未排序区间里的最小值（从右往左冒泡）顶到最前端，最终使整个数组升序排列。',
    dataMeaning: '柱状图高度代表数组元素数值，支持点击随机打乱或载入历年真题数组。',
    watchPoint: '观察外层循环 i 与内层扫描指针 j 的方向，体会每完成 1 趟就能确定 1 个元素的最终有序位置（绿色柱）。',
  },
  selection: {
    goal: '每趟在未排序区间中打擂台找出最小值的下标 k，本趟扫描结束后再一次性与区间首元素 d[i] 交换，从而减少交换次数。',
    dataMeaning: '柱状图高度代表待排序整数，程序仅在每趟结束且 k != i 时执行一次交换。',
    watchPoint: '对比冒泡排序：选择排序比较次数相同，但每趟最多只交换 1 次，注意观察临时最小值下标 k 的追踪过程。',
  },
};

interface AlgorithmsLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

function parseNumberList(raw: unknown): number[] {
  if (Array.isArray(raw)) {
    return raw.map(Number).filter((n) => Number.isFinite(n));
  }
  if (typeof raw === 'string') {
    return raw
      .replace(/\|/g, ',')
      .split(/[,，\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
  }
  return [];
}

export function AlgorithmsLab({ examPreset, onClearPreset }: AlgorithmsLabProps = {}) {
  const [algo, setAlgo] = useState<AlgoMode>('binary');
  const [rawArray, setRawArray] = useState<number[]>([3, 9, 15, 22, 31, 45, 58, 72]);
  const [searchKey, setSearchKey] = useState<number>(45);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  useEffect(() => {
    if (!examPreset) return;
    const params = examPreset.presetParams;
    setIsPlaying(false);
    setStepIdx(0);

    if (examPreset.examModuleId === 'binary_search') {
      const nums = parseNumberList(params.array_data);
      setAlgo('binary');
      if (nums.length > 0) setRawArray(nums);
      if (typeof params.key === 'number') setSearchKey(params.key);
      const variant = typeof params.variant === 'string' ? ` · 变式：${params.variant}` : '';
      setActivePresetNote(
        `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」${variant}（已重置为第 0 步，可点击单步前进验证）`
      );
    } else if (examPreset.examModuleId === 'sorting_partition') {
      const nums = parseNumberList(params.array_input);
      setAlgo('bubble');
      if (nums.length > 0) setRawArray(nums);
      const algName = typeof params.algorithm === 'string' ? ` · 原题算法：${params.algorithm}` : '';
      setActivePresetNote(
        `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」${algName}（数组已同步并重置为第 0 步）`
      );
    }
  }, [examPreset]);

  const steps = useMemo(() => {
    if (algo === 'binary') return generateBinarySearchSteps(rawArray, searchKey);
    if (algo === 'bubble') return generateBubbleSortSteps(rawArray);
    return generateSelectionSortSteps(rawArray);
  }, [algo, rawArray, searchKey]);

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, steps.length - 1));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, steps.length]);

  const handleModeSwitch = (nextMode: AlgoMode) => {
    setAlgo(nextMode);
    setIsPlaying(false);
    setStepIdx(0);
    if (nextMode === 'binary') {
      setRawArray([3, 9, 15, 22, 31, 45, 58, 72]);
      setSearchKey(45);
    } else {
      setRawArray([42, 18, 65, 9, 31, 54, 23]);
    }
  };

  const handleShuffle = () => {
    setIsPlaying(false);
    setStepIdx(0);
    const nums = Array.from({ length: algo === 'binary' ? 8 : 7 }, () =>
      Math.floor(Math.random() * 85) + 5
    );
    const unique = Array.from(new Set(nums));
    while (unique.length < (algo === 'binary' ? 8 : 7)) {
      const n = Math.floor(Math.random() * 90) + 5;
      if (!unique.includes(n)) unique.push(n);
    }
    if (algo === 'binary') {
      unique.sort((a, b) => a - b);
      setSearchKey(unique[Math.floor(Math.random() * unique.length)]);
    }
    setRawArray(unique);
  };

  const maxVal = Math.max(...currentStep.array, 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">算法执行动态剧场</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              单步执行观察数组指针变化、搜索区间收缩与交换过程
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="算法选择">
            {(
              [
                ['binary', '对分查找'],
                ['bubble', '冒泡排序'],
                ['selection', '选择排序'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={algo === id}
                onClick={() => handleModeSwitch(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  algo === id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-6">
          {activePresetNote && (
            <div className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 flex items-start justify-between gap-3 text-xs text-blue-900">
              <div className="flex items-start gap-2 leading-relaxed">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{activePresetNote}</span>
              </div>
              <button
                type="button"
                aria-label="关闭真题载入提示"
                onClick={() => {
                  setActivePresetNote(null);
                  onClearPreset?.();
                }}
                className="p-1 text-blue-600 hover:bg-blue-100 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Program Goal & Data Meaning Briefing */}
          <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200/80 space-y-2 text-xs">
            <div className="flex items-start gap-2 text-blue-950">
              <span className="inline-block px-2 py-0.5 rounded bg-blue-700 text-white font-semibold shrink-0">
                程序要实现的效果
              </span>
              <p className="leading-relaxed font-medium">{ALGO_GOALS[algo].goal}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-slate-700">
              <div className="bg-white/90 rounded-lg px-3 py-2 border border-blue-100 leading-relaxed">
                <span className="font-semibold text-slate-900">测试数据含义：</span>
                {ALGO_GOALS[algo].dataMeaning}
              </div>
              <div className="bg-white/90 rounded-lg px-3 py-2 border border-blue-100 leading-relaxed">
                <span className="font-semibold text-slate-900">动画观察重点：</span>
                {ALGO_GOALS[algo].watchPoint}
              </div>
            </div>
          </div>

          {/* Bar Chart + Pointer Track */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-5 overflow-x-auto">
            <div
              className={`flex items-end justify-center h-56 pt-6 pb-2 ${
                currentStep.array.length > 12 ? 'gap-1 min-w-[540px]' : 'gap-3'
              }`}
            >
              {currentStep.array.map((val, idx) => {
                const isFound = currentStep.foundIndex === idx;
                const isHighlighted = currentStep.highlightedIndices.includes(idx);
                const isSorted = currentStep.sortedIndices.includes(idx);

                const inBinaryRange =
                  algo === 'binary' &&
                  currentStep.pointers.i !== undefined &&
                  currentStep.pointers.j !== undefined
                    ? idx >= currentStep.pointers.i && idx <= currentStep.pointers.j
                    : true;

                let barStyle = 'bg-slate-200 border-slate-300 text-slate-800';
                if (isFound) {
                  barStyle = 'bg-emerald-600 border-emerald-700 text-white';
                } else if (isHighlighted) {
                  barStyle = 'bg-blue-600 border-blue-700 text-white';
                } else if (isSorted) {
                  barStyle = 'bg-teal-100 border-teal-400 text-teal-900';
                } else if (!inBinaryRange) {
                  barStyle = 'bg-slate-100 border-slate-200 text-slate-400 opacity-45';
                }

                const activePointers = Object.entries(currentStep.pointers)
                  .filter(([, pIdx]) => pIdx === idx)
                  .map(([name]) => name);

                const heightPct = Math.max(18, Math.round(((val + 1) / (maxVal + 1)) * 100));
                const isDense = currentStep.array.length > 12;

                return (
                  <div
                    key={idx}
                    className={`flex-1 ${isDense ? 'max-w-[30px]' : 'max-w-[68px]'} h-full flex flex-col items-center justify-end`}
                  >
                    <div className="w-full flex flex-col items-center justify-end flex-1">
                      <span
                        className={`${isDense ? 'text-[10px]' : 'text-xs'} font-mono font-semibold mb-1 tabular-nums text-slate-700`}
                      >
                        {val}
                      </span>
                      <div
                        className={`w-full rounded-t-md border transition-all duration-300 ${barStyle}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <div className={`${isDense ? 'text-[9px]' : 'text-[11px]'} font-mono text-slate-400 mt-1.5 tabular-nums`}>
                      {isDense ? idx : `[${idx}]`}
                    </div>
                    <div className="h-5 mt-1 flex items-center justify-center gap-1">
                      {activePointers.map((ptr) => (
                        <span
                          key={ptr}
                          className="text-[11px] font-mono font-bold text-blue-700 px-1 bg-blue-50 rounded"
                        >
                          {ptr}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Step Narration Bar */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-slate-800">{currentStep.description}</span>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                步骤 {stepIdx + 1} / {steps.length}
              </span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (stepIdx >= steps.length - 1) setStepIdx(0);
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? '暂停播放' : '自动播放'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
                disabled={stepIdx === 0}
                aria-label="上一步"
                className="p-2 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((p) => Math.min(steps.length - 1, p + 1));
                }}
                disabled={stepIdx >= steps.length - 1}
                aria-label="下一步"
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <SkipForward className="w-3.5 h-3.5" />
                单步前进
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(0);
                }}
                aria-label="重置步骤"
                className="p-2 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              {algo === 'binary' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="binary-key" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                    查找 key：
                  </label>
                  <input
                    id="binary-key"
                    type="number"
                    value={searchKey}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setStepIdx(0);
                      setSearchKey(Number(e.target.value));
                    }}
                    className="w-16 px-2 py-1 text-xs font-mono border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                随机数组
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Python Sync & Variable Watch */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-slate-900">选考标准 Python 代码同步</h4>
            <span className="text-xs text-slate-500 font-mono">Line {currentStep.codeLine}</span>
          </div>
          <pre className="bg-slate-900 text-slate-100 rounded-lg p-3.5 text-xs font-mono leading-6 overflow-x-auto">
            {PYTHON_SNIPPETS[algo].map((line, idx) => {
              const lineNum = idx + 1;
              const isActive = currentStep.codeLine === lineNum;
              return (
                <div
                  key={lineNum}
                  className={`px-2 rounded transition-colors ${
                    isActive ? 'bg-blue-600/85 text-white font-semibold' : 'text-slate-300'
                  }`}
                >
                  <span className="inline-block w-5 text-slate-400 select-none">{lineNum}</span>
                  {line}
                </div>
              );
            })}
          </pre>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h4 className="text-sm font-semibold text-slate-900 mb-3">实时变量监视器</h4>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-slate-500">累计比较次数</div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {currentStep.comparisons}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-slate-500">累计交换次数</div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {currentStep.swaps}
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-mono text-slate-700 tabular-nums">
            {Object.keys(currentStep.pointers).length > 0 ? (
              Object.entries(currentStep.pointers).map(([k, v]) => (
                <span key={k}>
                  {k} = <strong className="text-blue-700">{v}</strong>
                </span>
              ))
            ) : (
              <span className="text-slate-400 font-sans">当前无活跃指针</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
