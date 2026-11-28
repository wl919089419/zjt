import { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Sparkles,
  X,
  CheckCircle2,
  XCircle,
  Zap,
} from 'lucide-react';
import type { LabPresetPayload } from '../../lib/examLabEngine';
import {
  generateRecursionTreeSteps,
  generateRecursionVsIterStringSteps,
  generateTournamentSteps,
  evaluateTournamentInequalities,
  generateDebounceSteps,
} from '../../lib/advancedExamSimulations';

type RecLabMode = 'rec_tree' | 'rec_string' | 'tournament' | 'debounce';

const MODE_LABELS: Record<RecLabMode, string> = {
  rec_tree: '分叉递归调用树(rf)',
  rec_string: '递归 vs 迭代逆序拼接',
  tournament: '擂台法逻辑边界探测',
  debounce: '传感器防抖状态机',
};

const MODE_GOALS: Record<
  RecLabMode,
  { goal: string; dataMeaning: string; watchPoint: string }
> = {
  rec_tree: {
    goal: '完整演示分叉递归函数 rf(n) = rf(n-1) + rf(n-3)（n < 3 时直接返回 n）的展开与回溯过程，精准统计函数总调用次数与最终返回值。',
    dataMeaning: '滑块参数 n 为最初传入 rf(n) 的整数（如 n=5 对应浙江选考真题，总调用 7 次、返回 5）。',
    watchPoint: '观察每个节点如何先沿左分支 rf(n-1) 深入到出口，再展开右分支 rf(n-3)，最后把左右返回值相加回传父节点。',
  },
  rec_string: {
    goal: '取出字符串中所有偶数下标字符（0, 2, 4...）并逆序拼接输出，对比「递归回溯拼接」与「迭代循环拼接」的等价写法。',
    dataMeaning: '输入任意字符串（如 ABCDEFG），程序按步长 2 提取索引 0(A)、2(C)、4(E)、6(G)，最终拼成 GECA。',
    watchPoint: '对比下方两种迭代结果：递归在回溯时执行 f(s, t+2) + s[t] 会自然逆序，所以等价迭代必须用头插 r = s[i] + r。',
  },
  tournament: {
    goal: '追踪一段变形擂台程序：扫描数组并维护当前最大值下标 m，每次遇到比当前擂主 a[m] 更小的元素就用 r 记下它的位置，用来验证循环结束后哪些大小关系必定成立。',
    dataMeaning: '逗号分隔的互异整数列表即数组 a（如 10,3,9,8,7,4,6,11,12,13），程序遍历所有元素并更新 m 和 r。',
    watchPoint: '观察右侧三条不等式的实时反例验证：因为 r 记录的是最后一个小于历史最大值的下标，所以 r 之后若还有元素，必然满足 a[r] < a[r+1]。',
  },
  debounce: {
    goal: '模拟物联网温度传感器的防抖报警机制：只有当异常状态与已发送状态不同、且连续稳定出现 k 次时，才向服务器发送一次状态变更指令，过滤瞬时干扰抖动。',
    dataMeaning: '状态编码序列中 0=低温、1=正常、2=高温；防抖阈值 k 表示需连续出现多少次才确认有效（初始已发送状态为 1 正常）。',
    watchPoint: '观察蓝色脉冲标记与计数器 cnt：中途混入一次 2（高温）会打断之前的低温计数；当 cnt 达到 k 时触发发送并更新 sent。',
  },
};

const CODE_SNIPPETS: Record<RecLabMode, string[]> = {
  rec_tree: [
    'def rf(n):',
    '    if n < 3:',
    '        return n',
    '    return rf(n - 1) + rf(n - 3)',
  ],
  rec_string: [
    'def f(s, t):',
    '    if t >= len(s): return ""',
    '    return f(s, t + 2) + s[t]',
    '# 等价迭代（必须头插逆序）：',
    'r = ""',
    'for i in range(0, len(s), 2):',
    '    r = s[i] + r',
  ],
  tournament: [
    'm, r = 0, 0',
    'for i in range(len(a)):',
    '    if a[i] < a[m]:',
    '        r = i',
    '    else:',
    '        m = i',
  ],
  debounce: [
    'code = t_code  # 0低温 1正常 2高温',
    '# 若与已发送状态 sent 不同才防抖计数',
    'if code != sent:',
    '    if code != last:',
    '        cnt = 1',
    '    else:',
    '        cnt += 1',
    '        if cnt == k: sent = code  # 触发发送!',
    'last = code',
  ],
};

interface RecursionStateMachineLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

function mapExamMode(raw: unknown): RecLabMode | null {
  if (typeof raw !== 'string') return null;
  if (raw.includes('分叉') || raw.includes('调用树')) return 'rec_tree';
  if (raw.includes('拼接') || raw.includes('迭代')) return 'rec_string';
  if (raw.includes('擂台')) return 'tournament';
  if (raw.includes('防抖') || raw.includes('状态机')) return 'debounce';
  return null;
}

function parseIntList(raw: string, fallback: number[]): number[] {
  const arr = raw
    .split(/[,，\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  return arr.length > 0 ? arr : fallback;
}

export function RecursionStateMachineLab({
  examPreset,
  onClearPreset,
}: RecursionStateMachineLabProps = {}) {
  const [mode, setMode] = useState<RecLabMode>('rec_tree');
  const [recN, setRecN] = useState<number>(5);
  const [recStr, setRecStr] = useState<string>('ABCDEFG');
  const [tournamentInput, setTournamentInput] = useState<string>('10,3,9,8,7,4,6,11,12,13');
  const [debounceK, setDebounceK] = useState<number>(3);
  const [debounceSeqText, setDebounceSeqText] = useState<string>('0,0,0,2,0,0,1,1,1,0');
  const [initialSent, setInitialSent] = useState<number>(1);

  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  useEffect(() => {
    if (!examPreset || examPreset.examModuleId !== 'recursion_statemachine_tournament') return;
    const p = examPreset.presetParams;
    const mapped = mapExamMode(p.mode);
    setIsPlaying(false);
    setStepIdx(0);

    if (mapped) setMode(mapped);
    if (typeof p.rec_n === 'number') setRecN(Math.max(1, Math.min(8, p.rec_n)));
    if (typeof p.debounce_k === 'number') setDebounceK(Math.max(2, Math.min(5, p.debounce_k)));
    if (typeof p.seq_input === 'string') {
      if (mapped === 'tournament') {
        setTournamentInput(p.seq_input);
      } else if (mapped === 'debounce') {
        setDebounceSeqText(p.seq_input);
        setInitialSent(1);
      }
    }

    setActivePresetNote(
      `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（已重置为第 0 步，可单步验证推理过程）`
    );
  }, [examPreset]);

  const recTreeSim = useMemo(() => generateRecursionTreeSteps(recN), [recN]);
  const recStrSteps = useMemo(() => generateRecursionVsIterStringSteps(recStr), [recStr]);
  const tournamentNums = useMemo(
    () => parseIntList(tournamentInput, [10, 3, 9, 8, 7, 4, 6, 11, 12, 13]),
    [tournamentInput]
  );
  const tournamentSteps = useMemo(() => generateTournamentSteps(tournamentNums), [tournamentNums]);
  const debounceCodes = useMemo(
    () => parseIntList(debounceSeqText, [0, 0, 0, 2, 0, 0, 1, 1, 1, 0]),
    [debounceSeqText]
  );
  const debounceSteps = useMemo(
    () => generateDebounceSteps(debounceCodes, debounceK, initialSent),
    [debounceCodes, debounceK, initialSent]
  );

  const totalSteps =
    mode === 'rec_tree'
      ? recTreeSim.steps.length
      : mode === 'rec_string'
        ? recStrSteps.length
        : mode === 'tournament'
          ? tournamentSteps.length
          : debounceSteps.length;

  const safeIdx = Math.min(stepIdx, Math.max(0, totalSteps - 1));

  useEffect(() => {
    if (!isPlaying) return;
    if (safeIdx >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, totalSteps - 1));
    }, 820);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIdx, totalSteps]);

  const handleModeSwitch = (next: RecLabMode) => {
    setMode(next);
    setIsPlaying(false);
    setStepIdx(0);
  };

  const activeLine =
    mode === 'rec_tree'
      ? recTreeSim.steps[safeIdx]?.line ?? 1
      : mode === 'rec_string'
        ? recStrSteps[safeIdx]?.phase === 'descend'
          ? 3
          : recStrSteps[safeIdx]?.phase === 'unwind'
            ? 7
            : 1
        : mode === 'tournament'
          ? tournamentSteps[safeIdx]?.line ?? 1
          : debounceSteps[safeIdx]?.line ?? 1;

  const currentMsg =
    mode === 'rec_tree'
      ? recTreeSim.steps[safeIdx]?.message ?? ''
      : mode === 'rec_string'
        ? recStrSteps[safeIdx]?.message ?? ''
        : mode === 'tournament'
          ? tournamentSteps[safeIdx]?.message ?? ''
          : debounceSteps[safeIdx]?.message ?? '';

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
        {/* Left: Visualization Stage */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                递归调用树 &amp; 状态机/擂台推理实验台
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                动态追踪递推展开与回溯合并、擂台不等式反例验证与物联网防抖脉冲
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(Object.keys(MODE_LABELS) as RecLabMode[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleModeSwitch(k)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === k
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {MODE_LABELS[k]}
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

          {/* Controls Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            {mode === 'rec_tree' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="rec-n-slider" className="font-medium text-slate-700">
                      递归初始参数 n（1..8）
                    </label>
                    <span className="font-mono font-bold text-blue-700">rf({recN})</span>
                  </div>
                  <input
                    id="rec-n-slider"
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={recN}
                    onChange={(e) => {
                      setRecN(Number(e.target.value));
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs">
                  <span className="text-slate-500">预估树节点总调用数</span>
                  <span className="font-mono font-bold text-slate-900">
                    {recTreeSim.totalCalls} 次（返回值 = {recTreeSim.returnValue}）
                  </span>
                </div>
              </>
            )}

            {mode === 'rec_string' && (
              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="rec-str-input" className="block text-xs font-medium text-slate-700">
                  输入测试字符串 s（长度建议 4~10）
                </label>
                <input
                  id="rec-str-input"
                  type="text"
                  value={recStr}
                  maxLength={12}
                  onChange={(e) => {
                    setRecStr(e.target.value);
                    setStepIdx(0);
                    setIsPlaying(false);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
            )}

            {mode === 'tournament' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="tour-input" className="block text-xs font-medium text-slate-700">
                    互异整数数组 a（逗号分隔）
                  </label>
                  <input
                    id="tour-input"
                    type="text"
                    value={tournamentInput}
                    onChange={(e) => {
                      setTournamentInput(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex flex-wrap items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTournamentInput('10,3,9,8,7,4,6,11,12,13');
                      setStepIdx(0);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-lg text-slate-700"
                  >
                    真题反例 (r=6)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTournamentInput('2,15,8,9,7,14,10,16,18,20');
                      setStepIdx(0);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-lg text-slate-700"
                  >
                    构造 a[0]&lt;a[6]
                  </button>
                </div>
              </>
            )}

            {mode === 'debounce' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="deb-k" className="font-medium text-slate-700">
                      防抖连续次数阈值 k
                    </label>
                    <span className="font-mono font-bold text-blue-700">k = {debounceK}</span>
                  </div>
                  <input
                    id="deb-k"
                    type="range"
                    min={2}
                    max={5}
                    step={1}
                    value={debounceK}
                    onChange={(e) => {
                      setDebounceK(Number(e.target.value));
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="deb-seq" className="font-medium text-slate-700">
                      传感器状态码序列（0/1/2）
                    </label>
                    <span className="font-mono text-slate-500">初始 sent={initialSent}</span>
                  </div>
                  <input
                    id="deb-seq"
                    type="text"
                    value={debounceSeqText}
                    onChange={(e) => {
                      setDebounceSeqText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}
          </div>

          {/* Canvas Body */}
          <div className="blueprint-grid rounded-xl border border-slate-200 p-5 min-h-[300px] flex flex-col justify-between gap-4">
            {mode === 'rec_tree' && (() => {
              const st = recTreeSim.steps[safeIdx];
              const maxDepth = Math.max(...recTreeSim.nodes.map((nd) => nd.depth), 1);
              const W = 620;
              const rowH = Math.min(62, Math.max(44, 230 / (maxDepth + 1)));
              const H = Math.max(210, (maxDepth + 1) * rowH + 40);
              const padX = 38;
              const xOf = (nx: number) => padX + nx * (W - padX * 2);
              const yOf = (depth: number) => 30 + depth * rowH;

              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700">
                      SVG 递归调用树（蓝色 = 递推展开，绿色 = 触底/回溯完成）
                    </span>
                    <span className="font-mono text-slate-600">
                      已调用 <strong className="text-blue-700">{st.totalCallsSoFar}</strong> 次
                    </span>
                  </div>

                  <div className="bg-white rounded-lg border border-slate-200 p-2 overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: 270 }} role="img" aria-label="分叉递归调用树">
                      {recTreeSim.edges.map((e, idx) => {
                        const from = recTreeSim.nodes[e.from];
                        const to = recTreeSim.nodes[e.to];
                        const visible = st.visitedIds.includes(e.to);
                        const returned = st.returnedIds.includes(e.to);
                        return (
                          <line
                            key={idx}
                            x1={xOf(from.x)}
                            y1={yOf(from.depth)}
                            x2={xOf(to.x)}
                            y2={yOf(to.depth)}
                            stroke={returned ? '#16a34a' : visible ? '#2563eb' : '#e2e8f0'}
                            strokeWidth={visible ? 2 : 1.2}
                            strokeDasharray={visible ? undefined : '4 3'}
                          />
                        );
                      })}

                      {recTreeSim.nodes.map((nd) => {
                        const isVisited = st.visitedIds.includes(nd.id);
                        const isReturned = st.returnedIds.includes(nd.id);
                        const isActive = st.activeNodeId === nd.id;
                        const cx = xOf(nd.x);
                        const cy = yOf(nd.depth);
                        const fill = isReturned
                          ? '#dcfce7'
                          : isActive
                            ? '#1d4ed8'
                            : isVisited
                              ? '#dbeafe'
                              : '#f8fafc';
                        const stroke = isReturned
                          ? '#16a34a'
                          : isVisited
                            ? '#1d4ed8'
                            : '#cbd5e1';
                        const textFill = isActive && !isReturned ? '#ffffff' : '#0f172a';
                        const r = recTreeSim.nodes.length > 15 ? 16 : 20;

                        return (
                          <g key={nd.id}>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={r}
                              fill={fill}
                              stroke={stroke}
                              strokeWidth={isActive ? 2.8 : 1.8}
                              strokeDasharray={isVisited ? undefined : '3 2'}
                            />
                            <text
                              x={cx}
                              y={cy + 3.5}
                              textAnchor="middle"
                              fontSize={recTreeSim.nodes.length > 15 ? '9.5' : '11'}
                              fontWeight="700"
                              fontFamily="monospace"
                              fill={textFill}
                            >
                              rf({nd.arg})
                            </text>
                            {isReturned && (
                              <g>
                                <rect
                                  x={cx + r - 8}
                                  y={cy - r - 4}
                                  width={20}
                                  height={14}
                                  rx={4}
                                  fill="#15803d"
                                />
                                <text
                                  x={cx + r + 2}
                                  y={cy - r + 6}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fontWeight="700"
                                  fontFamily="monospace"
                                  fill="#ffffff"
                                >
                                  {nd.returnValue}
                                </text>
                              </g>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              );
            })()}

            {mode === 'rec_string' && (() => {
              const st = recStrSteps[safeIdx];
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
                      <div className="text-xs font-semibold text-blue-700">递归调用栈（先压栈，回溯时拼接）</div>
                      <div className="min-h-[110px] flex flex-col-reverse gap-1.5 justify-start">
                        {st.stackFrames.length === 0 ? (
                          <div className="text-xs font-mono text-slate-400 py-4 text-center">调用栈为空</div>
                        ) : (
                          st.stackFrames.map((f, idx) => (
                            <div
                              key={idx}
                              className="px-3 py-1.5 rounded bg-blue-50 border border-blue-200 text-xs font-mono text-blue-900 flex justify-between"
                            >
                              <span>f(s, {f.t})</span>
                              <span>待拼 + "{f.ch}"</span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-100 text-xs font-mono">
                        递归结果：<strong className="text-emerald-700">"{st.recResult}"</strong>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                      <div className="text-xs font-semibold text-slate-800">迭代等价写法对比</div>
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
                        <div className="text-[11px] font-semibold text-emerald-800">
                          ✓ 正确头插：r = s[i] + r
                        </div>
                        <div className="font-mono text-base font-bold text-emerald-900">
                          "{st.iterHeadResult}"
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-1">
                        <div className="text-[11px] font-semibold text-red-800">
                          ✕ 常见误写尾插：r = r + s[i]
                        </div>
                        <div className="font-mono text-base font-bold text-red-900">
                          "{st.iterTailWrongResult}"
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'tournament' && (() => {
              const st = tournamentSteps[safeIdx];
              const maxVal = Math.max(...tournamentNums, 1);
              const checks = evaluateTournamentInequalities(tournamentNums, st.r);
              return (
                <div className="space-y-4">
                  {/* Bar Chart with m & r markers */}
                  <div className="flex items-end gap-2 h-40 pt-6 px-2">
                    {tournamentNums.map((val, idx) => {
                      const heightPct = Math.max(16, Math.round((val / maxVal) * 100));
                      const isM = idx === st.m;
                      const isR = idx === st.r;
                      const isI = idx === st.i && st.branch !== 'done';
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 min-w-[26px]">
                          <div className="text-[10px] font-mono font-bold text-slate-700">{val}</div>
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full rounded-t-md border transition-all ${
                              isM
                                ? 'bg-amber-400 border-amber-600'
                                : isR
                                  ? 'bg-red-500 border-red-700'
                                  : isI
                                    ? 'bg-blue-600 border-blue-800'
                                    : 'bg-slate-200 border-slate-300'
                            }`}
                          />
                          <div className="text-[10px] font-mono text-slate-500">[{idx}]</div>
                          <div className="h-4 flex gap-0.5 text-[9px] font-mono font-bold">
                            {isM && <span className="px-1 rounded bg-amber-100 text-amber-900">m</span>}
                            {isR && <span className="px-1 rounded bg-red-100 text-red-800">r</span>}
                            {isI && <span className="px-1 rounded bg-blue-100 text-blue-800">i</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Inequality Proof Board */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {checks.map((ck) => (
                      <div
                        key={ck.label}
                        className={`p-3 rounded-lg border text-xs space-y-1 ${
                          ck.holds === true
                            ? 'bg-emerald-50 border-emerald-200'
                            : ck.holds === false
                              ? 'bg-red-50 border-red-200'
                              : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono font-bold">
                          <span>{ck.label}</span>
                          {ck.holds === true && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          {ck.holds === false && <XCircle className="w-3.5 h-3.5 text-red-600" />}
                        </div>
                        <div className="font-mono text-[11px] text-slate-700">{ck.expr}</div>
                        <p className="text-[10.5px] text-slate-600 leading-relaxed">{ck.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {mode === 'debounce' && (() => {
              const st = debounceSteps[safeIdx];
              const W = 620;
              const H = 175;
              const padL = 56;
              const padR = 24;
              const padT = 24;
              const padB = 30;
              const plotW = W - padL - padR;
              const plotH = H - padT - padB;
              const stepX = debounceCodes.length > 1 ? plotW / (debounceCodes.length - 1) : plotW;
              const xOf = (idx: number) => padL + idx * stepX;
              const yOf = (code: number) => padT + plotH - (code / 2) * plotH;

              const polyPoints = debounceCodes
                .slice(0, Math.max(0, st.index + 1))
                .map((c, idx) => `${xOf(idx)},${yOf(c)}`)
                .join(' ');

              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700">
                      传感器温度状态码时间序列（连续 k={debounceK} 次且异于 sent 触发脉冲）
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono font-semibold">
                      <Zap className="w-3 h-3" />
                      已触发发送：{st.sendCount} 次
                    </span>
                  </div>

                  <div className="bg-white rounded-lg border border-slate-200 p-2 overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44" role="img" aria-label="防抖状态机波形脉冲图">
                      {[
                        [2, '2 高温'],
                        [1, '1 正常'],
                        [0, '0 低温'],
                      ].map(([val, lbl]) => (
                        <g key={String(val)}>
                          <line
                            x1={padL}
                            y1={yOf(Number(val))}
                            x2={W - padR}
                            y2={yOf(Number(val))}
                            stroke="#e2e8f0"
                            strokeWidth="1"
                          />
                          <text
                            x={padL - 8}
                            y={yOf(Number(val)) + 3.5}
                            textAnchor="end"
                            fontSize="9.5"
                            fill="#64748b"
                          >
                            {lbl}
                          </text>
                        </g>
                      ))}

                      {polyPoints && (
                        <polyline
                          points={polyPoints}
                          fill="none"
                          stroke="#1d4ed8"
                          strokeWidth="2.2"
                        />
                      )}

                      {debounceCodes.map((c, idx) => {
                        const cx = xOf(idx);
                        const cy = yOf(c);
                        const isSent = st.sentIndices.includes(idx);
                        const isCurrent = idx === st.index;
                        const seen = idx <= st.index;
                        return (
                          <g key={idx}>
                            {isSent && (
                              <>
                                <line
                                  x1={cx}
                                  y1={padT - 8}
                                  x2={cx}
                                  y2={H - padB}
                                  stroke="#16a34a"
                                  strokeWidth="1.6"
                                  strokeDasharray="3 2"
                                />
                                <text
                                  x={cx}
                                  y={13}
                                  textAnchor="middle"
                                  fontSize="9.5"
                                  fontWeight="700"
                                  fill="#15803d"
                                >
                                  发送!
                                </text>
                              </>
                            )}
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isSent ? 6 : isCurrent ? 5.5 : 4}
                              fill={isSent ? '#16a34a' : isCurrent ? '#1d4ed8' : seen ? '#60a5fa' : '#e2e8f0'}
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
                              t{idx}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              );
            })()}

            {/* Step Status Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 text-xs">
              <span className="text-slate-700 font-medium">{currentMsg}</span>
              <span className="font-mono text-slate-500 whitespace-nowrap">
                步骤 {safeIdx} / {Math.max(0, totalSteps - 1)}
              </span>
            </div>
          </div>

          {/* Playback Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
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
        </section>

        {/* Right: Code Sync + Variable Monitor */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">选考标准 Python 代码同步</span>
              <span className="font-mono text-slate-500">Line {activeLine}</span>
            </div>
            <div className="rounded-lg bg-slate-900 p-3.5 font-mono text-[11px] leading-6 overflow-x-auto">
              {CODE_SNIPPETS[mode].map((lineText, idx) => {
                const lineNum = idx + 1;
                const active = lineNum === activeLine;
                return (
                  <div
                    key={lineNum}
                    className={`flex gap-3 px-2 rounded ${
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

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-900">实时状态监视器</div>
            {mode === 'rec_tree' && (() => {
              const st = recTreeSim.steps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-blue-700">累计调用次数</div>
                    <div className="font-mono font-bold text-lg text-blue-900 mt-0.5">
                      {st.totalCallsSoFar} / {recTreeSim.totalCalls}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700">最终返回值</div>
                    <div className="font-mono font-bold text-lg text-emerald-900 mt-0.5">
                      {st.finalReturn !== null ? st.finalReturn : '计算中'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 col-span-2">
                    <div className="text-slate-500">当前活跃调用栈</div>
                    <div className="font-mono text-xs font-semibold text-slate-800 mt-1">
                      {st.callStackIds.length === 0
                        ? '[]（已全部返回）'
                        : st.callStackIds.map((id) => `rf(${recTreeSim.nodes[id].arg})`).join(' → ')}
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'rec_string' && (() => {
              const st = recStrSteps[safeIdx];
              return (
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">当前阶段</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {st.phase === 'descend'
                        ? '递推深入压栈'
                        : st.phase === 'unwind'
                          ? '触底回溯出栈拼接'
                          : st.phase === 'done'
                            ? '对比完成'
                            : '待启动'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700">核心口诀</div>
                    <div className="text-emerald-900 mt-0.5 leading-relaxed">
                      先递归再拼接 <code className="font-mono">f(t+2) + s[t]</code> 会产生逆序效果，改写迭代必须用头插 <code className="font-mono">r = s[i] + r</code>。
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'tournament' && (() => {
              const st = tournamentSteps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <div className="text-amber-800">擂主下标 m</div>
                    <div className="font-mono font-bold text-base text-amber-900 mt-0.5">
                      m={st.m} (a[{st.m}]={tournamentNums[st.m]})
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="text-red-700">末次落败 r</div>
                    <div className="font-mono font-bold text-base text-red-900 mt-0.5">
                      r={st.r} (a[{st.r}]={tournamentNums[st.r]})
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'debounce' && (() => {
              const st = debounceSteps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">当前 code / last</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      {st.code ?? '—'} / {st.last}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-blue-700">连续计数 cnt</div>
                    <div className="font-mono font-bold text-base text-blue-900 mt-0.5">
                      {st.cnt} / {debounceK}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700">已发送状态 sent</div>
                    <div className="font-mono font-bold text-base text-emerald-900 mt-0.5">{st.sent}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <div className="text-amber-800">总触发次数</div>
                    <div className="font-mono font-bold text-base text-amber-900 mt-0.5">{st.sendCount} 次</div>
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
