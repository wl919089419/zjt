import { useState, useEffect, useMemo } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Sparkles, X, CheckCircle2, XCircle, Clock } from 'lucide-react';
import type { LabPresetPayload } from '../../lib/examLabEngine';
import {
  generateSlidingWindow60Steps,
  generateReservationTimelineSteps,
  generateGreedyIntervalsSteps,
  generateFixedWindowSteps,
  parsePairArray,
  parseBookingList,
  timeStrToMinutes,
} from '../../lib/advancedExamSimulations';

type WindowLabMode = 'window60' | 'reservation' | 'greedy' | 'fixed';

const MODE_LABELS: Record<WindowLabMode, string> = {
  window60: '60分钟变长滑动窗口',
  reservation: '实验室预约动态时间轴',
  greedy: '贪心活动选择区间图',
  fixed: '定长滑动窗口累加',
};

const MODE_GOALS: Record<
  WindowLabMode,
  { goal: string; dataMeaning: string; watchPoint: string }
> = {
  window60: {
    goal: '检测在任意连续 60 分钟时间窗口内，累计收到的访问请求数是否超过阈值 m；一旦超过立即报警返回 True，否则返回 False。',
    dataMeaning: '每组 [时间, 请求数] 如 [19, 13] 表示在第 19 分钟收到 13 次请求；数组已按时间升序排列。',
    watchPoint: '观察左右指针 i、j 如何单向推进：当 reqs[j][0]-reqs[i][0] >= 60 时，先减掉左边移出窗口的请求数再右移 i。',
  },
  reservation: {
    goal: '按先后顺序受理多条实验室预约申请：若某时段内同时预约数已达容量上限 m，则拒绝冲突申请，否则插入时间节点并更新各时段占用数。',
    dataMeaning: '每条 ["开始","结束"] 如 ["0810","0840"] 表示 08:10–08:40 的预约申请，上限 m 为实验室同时可容纳的组数。',
    watchPoint: '观察并发占用阶梯线与红/绿判定：为什么代码中必须先 insert(p2, end) 再 insert(p1, start) 以防止下标偏移。',
  },
  greedy: {
    goal: '在互不重叠的前提下，从一组给定开始和结束时间的活动中，贪心选出最多可以连续参加的活动数量。',
    dataMeaning: '每组 [开始, 结束] 如 [1, 2.5] 表示一个活动的时间区间，程序已预先按结束时间升序排序。',
    watchPoint: '重点观察初值陷阱：当计数器 c 初始化为 -1 时，实际选中了 4 场活动，但循环结束时变量 c 的值比选中总数少 1。',
  },
  fixed: {
    goal: '在整数序列中找出所有长度为 k 的连续子数组里，元素之和最大的那一段，并利用滑动窗口实现 O(n) 增量更新。',
    dataMeaning: '逗号分隔的整数列表为待扫描的原始序列，滑块 k 指定每次窗口覆盖的连续元素个数。',
    watchPoint: '观察窗口每次向右移动 1 格时，不需要重新求和，只需执行「加上新进入的 a[i]，减去刚移出的 a[i-k]」。',
  },
};

const CODE_SNIPPETS: Record<WindowLabMode, string[]> = {
  window60: [
    'i = j = 0; s = 0',
    'while j < len(reqs):',
    '    if reqs[j][0] - reqs[i][0] < 60:',
    '        s += reqs[j][1]',
    '        if s > m: return True',
    '        j += 1',
    '    else:',
    '        s -= reqs[i][1]',
    '        i += 1',
    'return False',
  ],
  reservation: [
    'flag = True',
    'while p2 < len(a) and a[p2][0] < end:',
    '  if a[p2][1] == m:',
    '    flag = False; break',
    '  p2 += 1',
    'if flag:',
    '  for j in range(p1, p2): a[j][1] += 1',
    '  a.insert(p2, [end, 0])',
    '  a.insert(p1, [start, 1])',
    '  if p1 > 0: a[p1][1] = a[p1-1][1] + 1',
    '  a[p2 + 1][1] = a[p2][1] - 1',
  ],
  greedy: [
    '# st 已按结束时间升序排列',
    'c = -1; t = 0; i = 0',
    'while i < len(st):',
    '    if st[i][0] >= t:',
    '        c += 1; t = st[i][1]',
    '    i += 1',
  ],
  fixed: [
    's = sum(a[:k]); best = s',
    'for i in range(k, len(a)):',
    '    s = s + a[i] - a[i - k]',
    '    if s > best: best = s',
  ],
};

interface TwoPointersWindowLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

const DEFAULT_REQS = '[[6,1],[19,13],[35,3],[70,2],[75,7]]';
const DEFAULT_BOOKINGS = '[["0800","0820"],["0810","0840"],["0815","0830"],["0830","0835"]]';
const DEFAULT_GREEDY = '[[1,2.5],[2,5],[3,5],[5,6],[7,9]]';
const DEFAULT_FIXED = '4,2,8,1,9,3,7,5';

function mapExamModeName(raw: unknown): WindowLabMode | null {
  if (typeof raw !== 'string') return null;
  if (raw.includes('60分钟') || raw.includes('变长')) return 'window60';
  if (raw.includes('预约') || raw.includes('时间轴')) return 'reservation';
  if (raw.includes('贪心') || raw.includes('活动')) return 'greedy';
  if (raw.includes('定长')) return 'fixed';
  return null;
}

export function TwoPointersWindowLab({ examPreset, onClearPreset }: TwoPointersWindowLabProps = {}) {
  const [mode, setMode] = useState<WindowLabMode>('window60');
  const [windowLimitM, setWindowLimitM] = useState<number>(20);
  const [reqsText, setReqsText] = useState<string>(DEFAULT_REQS);
  const [capacityM, setCapacityM] = useState<number>(2);
  const [bookingsText, setBookingsText] = useState<string>(DEFAULT_BOOKINGS);
  const [greedyText, setGreedyText] = useState<string>(DEFAULT_GREEDY);
  const [greedyInitC, setGreedyInitC] = useState<-1 | 0>(-1);
  const [fixedText, setFixedText] = useState<string>(DEFAULT_FIXED);
  const [fixedK, setFixedK] = useState<number>(3);

  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  useEffect(() => {
    if (!examPreset || examPreset.examModuleId !== 'two_pointers_window_interval') return;
    const p = examPreset.presetParams;
    const mappedMode = mapExamModeName(p.mode);
    setIsPlaying(false);
    setStepIdx(0);

    if (mappedMode) setMode(mappedMode);
    if (typeof p.window_limit === 'number') setWindowLimitM(p.window_limit);
    if (typeof p.capacity_m === 'number') setCapacityM(p.capacity_m);

    if (typeof p.intervals === 'string') {
      if (mappedMode === 'reservation') {
        setBookingsText(p.intervals);
      } else if (mappedMode === 'greedy') {
        setGreedyText(p.intervals);
        setGreedyInitC(-1);
      } else {
        setReqsText(p.intervals);
      }
    }

    setActivePresetNote(
      `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（已重置为第 0 步，可点击单步前进或自动播放验证）`
    );
  }, [examPreset]);

  const parsedReqs = useMemo(
    () =>
      parsePairArray(reqsText, [
        [6, 1],
        [19, 13],
        [35, 3],
        [70, 2],
        [75, 7],
      ]),
    [reqsText]
  );

  const parsedBookings = useMemo(
    () =>
      parseBookingList(bookingsText, [
        ['0800', '0820'],
        ['0810', '0840'],
        ['0815', '0830'],
        ['0830', '0835'],
      ]),
    [bookingsText]
  );

  const parsedGreedy = useMemo(
    () =>
      parsePairArray(greedyText, [
        [1, 2.5],
        [2, 5],
        [3, 5],
        [5, 6],
        [7, 9],
      ]).sort((a, b) => a[1] - b[1] || a[0] - b[0]),
    [greedyText]
  );

  const parsedFixed = useMemo(() => {
    const arr = fixedText
      .split(/[,，\s]+/)
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isFinite(n));
    return arr.length > 0 ? arr : [4, 2, 8, 1, 9, 3, 7, 5];
  }, [fixedText]);

  const w60Steps = useMemo(
    () => generateSlidingWindow60Steps(parsedReqs, windowLimitM, 60),
    [parsedReqs, windowLimitM]
  );
  const resSteps = useMemo(
    () => generateReservationTimelineSteps(parsedBookings, capacityM),
    [parsedBookings, capacityM]
  );
  const greedySteps = useMemo(
    () => generateGreedyIntervalsSteps(parsedGreedy, greedyInitC),
    [parsedGreedy, greedyInitC]
  );
  const fixedSteps = useMemo(
    () => generateFixedWindowSteps(parsedFixed, fixedK),
    [parsedFixed, fixedK]
  );

  const totalSteps =
    mode === 'window60'
      ? w60Steps.length
      : mode === 'reservation'
        ? resSteps.length
        : mode === 'greedy'
          ? greedySteps.length
          : fixedSteps.length;

  const safeIdx = Math.min(stepIdx, Math.max(0, totalSteps - 1));

  useEffect(() => {
    if (!isPlaying) return;
    if (safeIdx >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, totalSteps - 1));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIdx, totalSteps]);

  const handleModeChange = (next: WindowLabMode) => {
    setMode(next);
    setIsPlaying(false);
    setStepIdx(0);
  };

  const activeLine =
    mode === 'window60'
      ? w60Steps[safeIdx]?.line ?? 1
      : mode === 'reservation'
        ? resSteps[safeIdx]?.line ?? 1
        : mode === 'greedy'
          ? greedySteps[safeIdx]?.line ?? 1
          : fixedSteps[safeIdx]?.line ?? 1;

  const currentMessage =
    mode === 'window60'
      ? w60Steps[safeIdx]?.message ?? ''
      : mode === 'reservation'
        ? resSteps[safeIdx]?.message ?? ''
        : mode === 'greedy'
          ? greedySteps[safeIdx]?.message ?? ''
          : fixedSteps[safeIdx]?.message ?? '';

  return (
    <div className="space-y-4">
      {activePresetNote && (
        <div className="flex items-start justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>{activePresetNote}</span>
          </div>
          <button
            type="button"
            aria-label="关闭真题预设提示"
            onClick={() => {
              setActivePresetNote(null);
              onClearPreset?.();
            }}
            className="text-blue-700 hover:text-blue-900 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Canvas & Playback */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                滑动窗口与动态时间轴调度沙盒
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                单步演练双指针单向推进、并发占用阶梯折线图与贪心活动选择区间
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(Object.keys(MODE_LABELS) as WindowLabMode[]).map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => handleModeChange(mKey)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === mKey
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {MODE_LABELS[mKey]}
                </button>
              ))}
            </div>
          </div>

          {/* Program Goal & Data Meaning Briefing */}
          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-2 text-xs">
            <div className="flex items-start gap-2 text-blue-950">
              <span className="inline-block px-2 py-0.5 rounded bg-blue-700 text-white font-semibold shrink-0">
                程序要实现的效果
              </span>
              <p className="leading-relaxed font-medium">{MODE_GOALS[mode].goal}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-slate-700">
              <div className="bg-white/85 rounded-lg px-3 py-2 border border-blue-100 leading-relaxed">
                <span className="font-semibold text-slate-900">测试数据含义：</span>
                {MODE_GOALS[mode].dataMeaning}
              </div>
              <div className="bg-white/85 rounded-lg px-3 py-2 border border-blue-100 leading-relaxed">
                <span className="font-semibold text-slate-900">动画观察重点：</span>
                {MODE_GOALS[mode].watchPoint}
              </div>
            </div>
          </div>

          {/* Mode-Specific Parameter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            {mode === 'window60' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="w60-limit" className="font-medium text-slate-700">
                      60分钟超限阈值 m
                    </label>
                    <span className="font-mono font-bold text-blue-700">{windowLimitM}</span>
                  </div>
                  <input
                    id="w60-limit"
                    type="range"
                    min={5}
                    max={40}
                    step={1}
                    value={windowLimitM}
                    onChange={(e) => {
                      setWindowLimitM(Number(e.target.value));
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="w60-reqs" className="block text-xs font-medium text-slate-700">
                    时间需求列表 reqs（[时刻, 需求量]）
                  </label>
                  <input
                    id="w60-reqs"
                    type="text"
                    value={reqsText}
                    onChange={(e) => {
                      setReqsText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            {mode === 'reservation' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="res-cap" className="font-medium text-slate-700">
                      实验室仪器上限台数 m
                    </label>
                    <span className="font-mono font-bold text-red-700">{capacityM} 台</span>
                  </div>
                  <input
                    id="res-cap"
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={capacityM}
                    onChange={(e) => {
                      setCapacityM(Number(e.target.value));
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="res-json" className="block text-xs font-medium text-slate-700">
                    预约请求列表（[开始, 结束]）
                  </label>
                  <input
                    id="res-json"
                    type="text"
                    value={bookingsText}
                    onChange={(e) => {
                      setBookingsText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            {mode === 'greedy' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="greedy-json" className="block text-xs font-medium text-slate-700">
                    活动区间列表 st（[起点, 终点]）
                  </label>
                  <input
                    id="greedy-json"
                    type="text"
                    value={greedyText}
                    onChange={(e) => {
                      setGreedyText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-xs font-medium text-slate-700">
                    计数器 c 初始值（体验 2026-07-T9 陷阱）
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGreedyInitC(-1);
                        setStepIdx(0);
                      }}
                      className={`px-3 py-1.5 text-xs font-mono rounded-lg border ${
                        greedyInitC === -1
                          ? 'bg-amber-50 border-amber-400 text-amber-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      c = -1 (真题陷阱)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGreedyInitC(0);
                        setStepIdx(0);
                      }}
                      className={`px-3 py-1.5 text-xs font-mono rounded-lg border ${
                        greedyInitC === 0
                          ? 'bg-blue-50 border-blue-400 text-blue-800 font-semibold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      c = 0 (标准计数)
                    </button>
                  </div>
                </div>
              </>
            )}

            {mode === 'fixed' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="fixed-k" className="font-medium text-slate-700">
                      定长窗口宽度 k
                    </label>
                    <span className="font-mono font-bold text-blue-700">k = {fixedK}</span>
                  </div>
                  <input
                    id="fixed-k"
                    type="range"
                    min={2}
                    max={Math.max(2, Math.min(6, parsedFixed.length))}
                    step={1}
                    value={fixedK}
                    onChange={(e) => {
                      setFixedK(Number(e.target.value));
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="fixed-arr" className="block text-xs font-medium text-slate-700">
                    整数序列 a（逗号分隔）
                  </label>
                  <input
                    id="fixed-arr"
                    type="text"
                    value={fixedText}
                    onChange={(e) => {
                      setFixedText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}
          </div>

          {/* Visualization Stage */}
          <div className="blueprint-grid rounded-xl border border-slate-200 p-5 min-h-[290px] flex flex-col justify-between gap-4">
            {mode === 'window60' && (() => {
              const st = w60Steps[safeIdx];
              const activeEnd = st.action === 'exceed' ? st.j : st.j - 1;
              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700">
                      双指针滑动窗口轨迹（跨度阈值 &lt; 60 分钟，累计上限 m = {windowLimitM}）
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-semibold ${
                        st.exceeded
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      当前和 s = {st.s} {st.exceeded ? `> ${windowLimitM} (True!)` : `<= ${windowLimitM}`}
                    </span>
                  </div>

                  {/* Card Strip with Window Highlight */}
                  <div className="flex flex-wrap items-end gap-2.5 pt-2">
                    {parsedReqs.map(([tMin, qty], idx) => {
                      const inWindow = idx >= st.i && idx <= activeEnd;
                      const isI = idx === st.i;
                      const isJ = idx === st.j;
                      return (
                        <div key={idx} className="flex flex-col items-center gap-1.5 min-w-[82px] flex-1">
                          <div className="flex items-center gap-1 h-5 text-[10px] font-mono font-bold">
                            {isI && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-700 text-white">i={idx}</span>
                            )}
                            {isJ && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-600 text-white">j={idx}</span>
                            )}
                          </div>
                          <div
                            className={`w-full rounded-lg border-2 p-2.5 text-center transition-all ${
                              inWindow
                                ? st.exceeded
                                  ? 'bg-red-50 border-red-500 shadow-xs'
                                  : 'bg-blue-50 border-blue-600 shadow-xs'
                                : idx < st.i
                                  ? 'bg-slate-100/70 border-slate-200 opacity-60'
                                  : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="text-[10px] text-slate-500 font-mono">时刻 {tMin}m</div>
                            <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                              +{qty}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">reqs[{idx}]</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Worst-case 2n-1 Complexity Callout */}
                  <div className="p-3 rounded-lg bg-white/90 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      当前 while 循环执行：<strong className="font-mono text-slate-900">{st.loopCount}</strong> 次
                    </span>
                    <span>
                      单调双指针理论最坏（返回 False）：<strong className="font-mono text-blue-700">2n - 1 = {2 * parsedReqs.length - 1}</strong> 次（n=100 时为 199 次）
                    </span>
                  </div>
                </div>
              );
            })()}

            {mode === 'reservation' && (() => {
              const st = resSteps[safeIdx];
              // Compute SVG x domain from all bookings
              const allMins = parsedBookings.flatMap((b) => [
                timeStrToMinutes(b.start),
                timeStrToMinutes(b.end),
              ]);
              const minT = Math.min(...allMins, 480);
              const maxT = Math.max(...allMins, 520);
              const spanT = Math.max(10, maxT - minT);
              const maxY = Math.max(capacityM + 1, 3);

              const W = 620;
              const H = 170;
              const padL = 42;
              const padR = 24;
              const padT = 18;
              const padB = 28;
              const plotW = W - padL - padR;
              const plotH = H - padT - padB;
              const xOf = (t: string) => padL + ((timeStrToMinutes(t) - minT) / spanT) * plotW;
              const yOf = (val: number) => padT + plotH - (val / maxY) * plotH;

              // Build step-function polyline path from st.timeline
              let stepPath = '';
              if (st.timeline.length > 0) {
                const pts: string[] = [];
                pts.push(`M ${padL} ${yOf(0)}`);
                for (let k = 0; k < st.timeline.length; k += 1) {
                  const pt = st.timeline[k];
                  const prevY = k === 0 ? yOf(0) : yOf(st.timeline[k - 1].count);
                  const curX = xOf(pt.time);
                  const curY = yOf(pt.count);
                  pts.push(`L ${curX} ${prevY}`);
                  pts.push(`L ${curX} ${curY}`);
                }
                pts.push(`L ${W - padR} ${yOf(st.timeline[st.timeline.length - 1].count)}`);
                stepPath = pts.join(' ');
              }

              return (
                <div className="space-y-3">
                  {/* Booking Queue Status Pills */}
                  <div className="flex flex-wrap gap-2">
                    {parsedBookings.map((b, idx) => {
                      const outcome = st.outcomes[idx];
                      const active = idx === st.bookingIndex;
                      return (
                        <div
                          key={b.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono ${
                            active
                              ? 'ring-2 ring-blue-300 border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                              : outcome === 'accepted'
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : outcome === 'conflict'
                                  ? 'bg-red-50 border-red-300 text-red-800'
                                  : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          {outcome === 'accepted' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          {outcome === 'conflict' && <XCircle className="w-3.5 h-3.5 text-red-600" />}
                          {outcome === 'pending' && <Clock className="w-3.5 h-3.5 text-slate-400" />}
                          <span>#{b.id} {b.start}–{b.end}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* SVG Step Concurrency Chart */}
                  <div className="bg-white rounded-lg border border-slate-200 p-2 overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44" role="img" aria-label="并发仪器占用阶梯折线图">
                      {/* Horizontal grid lines */}
                      {Array.from({ length: maxY + 1 }, (_, v) => (
                        <g key={v}>
                          <line
                            x1={padL}
                            y1={yOf(v)}
                            x2={W - padR}
                            y2={yOf(v)}
                            stroke={v === capacityM ? '#dc2626' : '#e2e8f0'}
                            strokeDasharray={v === capacityM ? '5 4' : undefined}
                            strokeWidth={v === capacityM ? 1.8 : 1}
                          />
                          <text
                            x={padL - 8}
                            y={yOf(v) + 4}
                            textAnchor="end"
                            fontSize="10"
                            fill={v === capacityM ? '#b91c1c' : '#64748b'}
                            fontFamily="monospace"
                          >
                            {v}
                          </text>
                        </g>
                      ))}
                      <text
                        x={W - padR}
                        y={yOf(capacityM) - 5}
                        textAnchor="end"
                        fontSize="10"
                        fontWeight="700"
                        fill="#b91c1c"
                      >
                        上限 y = m ({capacityM}台)
                      </text>

                      {/* Highlight current booking span */}
                      {st.currentBooking && (
                        <rect
                          x={xOf(st.currentBooking.start)}
                          y={padT}
                          width={Math.max(4, xOf(st.currentBooking.end) - xOf(st.currentBooking.start))}
                          height={plotH}
                          fill={st.conflictIdx !== null ? 'rgba(239, 68, 68, 0.14)' : 'rgba(29, 78, 216, 0.10)'}
                        />
                      )}

                      {/* Step Line */}
                      {stepPath && (
                        <path
                          d={stepPath}
                          fill="none"
                          stroke="#1d4ed8"
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Timeline Nodes */}
                      {st.timeline.map((pt, idx) => {
                        const cx = xOf(pt.time);
                        const cy = yOf(pt.count);
                        const isConflict = st.conflictIdx === idx;
                        return (
                          <g key={`${pt.time}-${idx}`}>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isConflict ? 5.5 : 4}
                              fill={isConflict ? '#dc2626' : '#1d4ed8'}
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                            <text
                              x={cx}
                              y={H - 8}
                              textAnchor="middle"
                              fontSize="9.5"
                              fill="#475569"
                              fontFamily="monospace"
                            >
                              {pt.time}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Live Timeline State Array Table */}
                  <div className="bg-white rounded-lg border border-slate-200 p-3">
                    <div className="text-[11px] font-semibold text-slate-700 mb-2">
                      动态时间轴数组 <code className="font-mono text-blue-700">a = [[时间点, 并发台数], ...]</code>
                    </div>
                    {st.timeline.length === 0 ? (
                      <div className="text-xs font-mono text-slate-400">a = []（空表）</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {st.timeline.map((pt, idx) => {
                          const isP1 = st.p1 === idx;
                          const isP2 = st.p2 === idx;
                          const isConflict = st.conflictIdx === idx;
                          return (
                            <div
                              key={idx}
                              className={`px-2 py-1 rounded border text-[11px] font-mono ${
                                isConflict
                                  ? 'bg-red-50 border-red-400 text-red-800 font-bold'
                                  : isP1 || isP2
                                    ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                            >
                              [{idx}] {pt.time}: <strong>{pt.count}</strong>
                              {isP1 && <span className="ml-1 text-[10px] text-blue-700">p1</span>}
                              {isP2 && <span className="ml-1 text-[10px] text-emerald-700">p2</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {mode === 'greedy' && (() => {
              const st = greedySteps[safeIdx];
              const maxEnd = Math.max(...parsedGreedy.map((x) => x[1]), 10);
              const W = 620;
              const rowH = 34;
              const H = Math.max(170, parsedGreedy.length * rowH + 44);
              const padL = 78;
              const padR = 24;
              const plotW = W - padL - padR;
              const xOf = (val: number) => padL + (val / maxEnd) * plotW;

              return (
                <div className="space-y-3">
                  <div className="bg-white rounded-lg border border-slate-200 p-2 overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minHeight: 190 }} role="img" aria-label="贪心活动选择甘特图">
                      {/* Time axis ticks */}
                      {Array.from({ length: Math.ceil(maxEnd) + 1 }, (_, tick) => (
                        <g key={tick}>
                          <line
                            x1={xOf(tick)}
                            y1={14}
                            x2={xOf(tick)}
                            y2={H - 22}
                            stroke="#f1f5f9"
                            strokeWidth="1"
                          />
                          <text
                            x={xOf(tick)}
                            y={H - 6}
                            textAnchor="middle"
                            fontSize="10"
                            fill="#64748b"
                            fontFamily="monospace"
                          >
                            {tick}
                          </text>
                        </g>
                      ))}

                      {/* Vertical cutoff line t */}
                      <line
                        x1={xOf(st.t)}
                        y1={10}
                        x2={xOf(st.t)}
                        y2={H - 22}
                        stroke="#1d4ed8"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <text
                        x={xOf(st.t) + 4}
                        y={20}
                        fontSize="10"
                        fontWeight="700"
                        fill="#1d4ed8"
                        fontFamily="monospace"
                      >
                        t={st.t}
                      </text>

                      {/* Interval Gantt Bars */}
                      {parsedGreedy.map(([sVal, eVal], idx) => {
                        const y = 26 + idx * rowH;
                        const isSelected = st.selectedIndices.includes(idx);
                        const isSkipped = st.skippedIndices.includes(idx);
                        const isCurrent = idx === st.i && st.currentDecision !== 'done';
                        const fill = isSelected
                          ? '#dcfce7'
                          : isSkipped
                            ? '#fee2e2'
                            : isCurrent
                              ? '#dbeafe'
                              : '#f8fafc';
                        const stroke = isSelected
                          ? '#16a34a'
                          : isSkipped
                            ? '#dc2626'
                            : isCurrent
                              ? '#1d4ed8'
                              : '#94a3b8';

                        return (
                          <g key={idx}>
                            <text
                              x={padL - 8}
                              y={y + 15}
                              textAnchor="end"
                              fontSize="10.5"
                              fill="#334155"
                              fontFamily="monospace"
                            >
                              st[{idx}]
                            </text>
                            <rect
                              x={xOf(sVal)}
                              y={y}
                              width={Math.max(12, xOf(eVal) - xOf(sVal))}
                              height={22}
                              rx={5}
                              fill={fill}
                              stroke={stroke}
                              strokeWidth={isCurrent ? 2.2 : 1.5}
                              strokeDasharray={isSkipped ? '4 2' : undefined}
                            />
                            <text
                              x={(xOf(sVal) + xOf(eVal)) / 2}
                              y={y + 14.5}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              fill="#0f172a"
                              fontFamily="monospace"
                            >
                              [{sVal}, {eVal}] {isSelected ? '✓' : isSkipped ? '✕' : ''}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              );
            })()}

            {mode === 'fixed' && (() => {
              const st = fixedSteps[safeIdx];
              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700">
                      定长滑动窗口增量更新（每次 O(1)：加右新元素、减左滑出元素）
                    </span>
                    <span className="font-mono font-bold text-blue-700">
                      当前和 s = {st.windowSum} ｜ 历史最大 best = {st.maxSum}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {parsedFixed.map((val, idx) => {
                      const inWin = idx >= st.left && idx <= st.right;
                      const isLeaving = idx === st.left - 1 && st.removedVal !== null;
                      const isEntering = idx === st.right && st.addedVal !== null;
                      return (
                        <div key={idx} className="flex flex-col items-center gap-1 min-w-[54px] flex-1">
                          <div className="h-4 text-[10px] font-mono font-bold">
                            {isEntering && <span className="text-emerald-700">+{val}入</span>}
                            {isLeaving && <span className="text-red-600">-{val}出</span>}
                          </div>
                          <div
                            className={`w-full py-3 rounded-lg border-2 text-center font-mono font-bold text-base transition-all ${
                              inWin
                                ? 'bg-blue-50 border-blue-600 text-blue-900'
                                : isLeaving
                                  ? 'bg-red-50/70 border-red-300 text-red-700'
                                  : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {val}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">[{idx}]</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Step Narrative Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 text-xs">
              <span className="text-slate-700 font-medium">{currentMessage}</span>
              <span className="font-mono text-slate-500 whitespace-nowrap">
                步骤 {safeIdx} / {Math.max(0, totalSteps - 1)}
              </span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? '暂停播放' : '自动播放'}
              </button>
              <button
                type="button"
                aria-label="上一步"
                disabled={safeIdx <= 0}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((prev) => Math.max(0, prev - 1));
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg"
              >
                <SkipBack className="w-3.5 h-3.5" />
                上一步
              </button>
              <button
                type="button"
                aria-label="单步前进"
                disabled={safeIdx >= totalSteps - 1}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg"
              >
                单步前进
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="重置到第 0 步"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(0);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重置第 0 步
              </button>
            </div>
          </div>
        </section>

        {/* Right: Synchronized Code Pane & Live Variable Watch */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">选考标准 Python 代码同步</span>
              <span className="font-mono text-slate-500">Line {activeLine}</span>
            </div>
            <div className="rounded-lg bg-slate-900 p-3 font-mono text-[10.5px] leading-6 overflow-x-auto">
              <div className="min-w-max">
                {CODE_SNIPPETS[mode].map((lineText, idx) => {
                  const lineNum = idx + 1;
                  const active = lineNum === activeLine;
                  return (
                    <div
                      key={lineNum}
                      className={`flex gap-2.5 px-2 rounded ${
                        active ? 'bg-blue-600 text-white font-semibold' : 'text-slate-300'
                      }`}
                    >
                      <span className={active ? 'text-blue-100 select-none w-4' : 'text-slate-500 select-none w-4'}>
                        {lineNum}
                      </span>
                      <span className="whitespace-pre">{lineText}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-900">实时变量监视器</div>
            {mode === 'window60' && (() => {
              const st = w60Steps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">双指针 [i, j]</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      i={st.i}, j={st.j}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">窗口累计和 s</div>
                    <div className="font-mono font-bold text-base text-blue-700 mt-0.5">
                      {st.s} / {windowLimitM}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">时间跨度</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      {st.span !== null ? `${st.span} min` : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">累计循环次数</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      {st.loopCount}
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'reservation' && (() => {
              const st = resSteps[safeIdx];
              const accepted = st.outcomes.filter((o) => o === 'accepted').length;
              const conflicts = st.outcomes.filter((o) => o === 'conflict').length;
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700">预约成功</div>
                    <div className="font-mono font-bold text-lg text-emerald-800 mt-0.5">{accepted} 条</div>
                  </div>
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="text-red-700">容量冲突拒绝</div>
                    <div className="font-mono font-bold text-lg text-red-800 mt-0.5">{conflicts} 条</div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 col-span-2">
                    <div className="text-slate-500">当前插入定位指针</div>
                    <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                      p1 = {st.p1 ?? '—'} ，p2 = {st.p2 ?? '—'}（时间轴节点数：{st.timeline.length}）
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'greedy' && (() => {
              const st = greedySteps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-blue-700">当前截止时间 t</div>
                    <div className="font-mono font-bold text-lg text-blue-900 mt-0.5">{st.t}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <div className="text-amber-800">变量 c (初值 {greedyInitC})</div>
                    <div className="font-mono font-bold text-lg text-amber-900 mt-0.5">{st.c}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 col-span-2">
                    <div className="text-slate-500">已选中区间数 / 跳过数</div>
                    <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                      选中 {st.selectedIndices.length} 个 · 跳过 {st.skippedIndices.length} 个
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'fixed' && (() => {
              const st = fixedSteps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">当前窗口下标</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      [{st.left}..{st.right}]
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-blue-700">当前窗口和 s</div>
                    <div className="font-mono font-bold text-base text-blue-900 mt-0.5">{st.windowSum}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 col-span-2">
                    <div className="text-emerald-700">历史最大窗口和 best</div>
                    <div className="font-mono font-bold text-sm text-emerald-900 mt-0.5">
                      {st.maxSum}（位于区间 [{st.maxRange[0]}..{st.maxRange[1]}]）
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </aside>
      </div>
    </div>
  );
}
