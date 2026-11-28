import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  StepForward,
  StepBack,
  RotateCcw,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Layers,
} from 'lucide-react';
import {
  evaluatePythonSlice,
  evaluatePythonArithmetic,
  evaluateCaesarChar,
  buildDictFrequencySteps,
  evaluateSetOps,
  generateMatrixTraversalSteps,
  generateRangeValues,
  evaluateBranchComparison,
  generateBreakContinueTrace,
  evaluateListComprehension,
  CompFilterMode,
  CompTransformMode,
  RecursionKind,
  RECURSION_TEMPLATES,
  generateRecursionSteps,
} from '../../lib/pythonSimulations';

type PythonTab = 'slice-ops' | 'containers' | 'matrix' | 'control-flow' | 'recursion';
type ContainerKind = 'list' | 'tuple' | 'dict' | 'set';

const DEFAULT_SLICE_STR = 'ZheJiang2026';
const DEFAULT_MATRIX = [
  [88, 92, 79, 95],
  [76, 85, 91, 84],
  [93, 89, 82, 97],
];

export function PythonLab() {
  const [activeTab, setActiveTab] = useState<PythonTab>('slice-ops');

  // --- Tab 1: Slicing, Arithmetic & Caesar ---
  const [sliceIsString, setSliceIsString] = useState(true);
  const [sliceText, setSliceText] = useState(DEFAULT_SLICE_STR);
  const [useStart, setUseStart] = useState(true);
  const [sliceStart, setSliceStart] = useState(1);
  const [useEnd, setUseEnd] = useState(true);
  const [sliceEnd, setSliceEnd] = useState(8);
  const [sliceStep, setSliceStep] = useState(1);

  const [arithA, setArithA] = useState(-7);
  const [arithB, setArithB] = useState(2);
  const [caesarChar, setCaesarChar] = useState('Y');
  const [caesarShift, setCaesarShift] = useState(3);

  // --- Tab 2: Containers (list / tuple / dict / set) ---
  const [containerKind, setContainerKind] = useState<ContainerKind>('list');
  const [listItems, setListItems] = useState<number[]>([12, 25, 38, 42]);
  const [listNewVal, setListNewVal] = useState(56);
  const [copyMode, setCopyMode] = useState<'alias' | 'slice'>('alias');
  const [copyMutated, setCopyMutated] = useState(false);
  const [tupleAttemptErr, setTupleAttemptErr] = useState(false);
  const [dictInput, setDictInput] = useState('abracadabra');
  const [dictStepIdx, setDictStepIdx] = useState(11);
  const [setAStr, setSetAStr] = useState('A, B, C, B, D');
  const [setBStr, setSetBStr] = useState('C, D, E, F');

  // --- Tab 3: 2D Matrix & Shallow-Copy Trap ---
  const [matrixOrder, setMatrixOrder] = useState<'row-major' | 'col-major'>('row-major');
  const [matrixStepIdx, setMatrixStepIdx] = useState(0);
  const [matrixPlaying, setMatrixPlaying] = useState(false);
  const [trapMode, setTrapMode] = useState<'bad' | 'good'>('bad');
  const [trapVal, setTrapVal] = useState(9);

  // --- Tab 4: Control Flow & Comprehension ---
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeStop, setRangeStop] = useState(10);
  const [rangeStep, setRangeStep] = useState(2);
  const [branchScore, setBranchScore] = useState(92);
  const [loopTrigger, setLoopTrigger] = useState(30);
  const [compFilter, setCompFilter] = useState<CompFilterMode>('odd');
  const [compTransform, setCompTransform] = useState<CompTransformMode>('double');

  // --- Tab 5: Functions, Scope & Recursion ---
  const [recKind, setRecKind] = useState<RecursionKind>('fac');
  const [recN, setRecN] = useState(4);
  const [recStepIdx, setRecStepIdx] = useState(0);
  const [recPlaying, setRecPlaying] = useState(false);
  const [useGlobalKeyword, setUseGlobalKeyword] = useState(false);

  // Derived computations
  const sliceItems = useMemo(() => {
    if (sliceIsString) {
      const clean = sliceText.length > 0 ? sliceText.slice(0, 14) : 'Python';
      return clean.split('');
    }
    return ['10', '20', '30', '40', '50', '60', '70', '80'];
  }, [sliceIsString, sliceText]);

  const sliceResult = useMemo(
    () =>
      evaluatePythonSlice(
        sliceItems,
        useStart ? sliceStart : null,
        useEnd ? sliceEnd : null,
        sliceStep,
        sliceIsString
      ),
    [sliceItems, useStart, sliceStart, useEnd, sliceEnd, sliceStep, sliceIsString]
  );

  const arithResult = useMemo(() => evaluatePythonArithmetic(arithA, arithB), [arithA, arithB]);
  const caesarResult = useMemo(() => evaluateCaesarChar(caesarChar, caesarShift), [caesarChar, caesarShift]);

  const dictSteps = useMemo(() => buildDictFrequencySteps(dictInput || 'python'), [dictInput]);
  const safeDictStepIdx = Math.min(dictStepIdx, dictSteps.length - 1);
  const curDictStep = dictSteps[safeDictStepIdx] ?? dictSteps[0];

  const setOps = useMemo(() => {
    const parse = (s: string) =>
      s
        .split(/[,，\s]+/)
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 10);
    return evaluateSetOps(parse(setAStr), parse(setBStr));
  }, [setAStr, setBStr]);

  const matrixSteps = useMemo(
    () => generateMatrixTraversalSteps(DEFAULT_MATRIX, matrixOrder),
    [matrixOrder]
  );
  const safeMatrixStepIdx = Math.min(matrixStepIdx, matrixSteps.length - 1);
  const curMatrixStep = matrixSteps[safeMatrixStepIdx] ?? matrixSteps[0];

  useEffect(() => {
    if (!matrixPlaying) return;
    const timer = window.setInterval(() => {
      setMatrixStepIdx((prev) => {
        if (prev >= matrixSteps.length - 1) {
          setMatrixPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 600);
    return () => window.clearInterval(timer);
  }, [matrixPlaying, matrixSteps.length]);

  const rangeRes = useMemo(
    () => generateRangeValues(rangeStart, rangeStop, rangeStep),
    [rangeStart, rangeStop, rangeStep]
  );
  const branchRes = useMemo(() => evaluateBranchComparison(branchScore), [branchScore]);
  const loopNums = [10, 20, 30, 40, 50];
  const breakTrace = useMemo(
    () => generateBreakContinueTrace(loopNums, loopTrigger, 'break'),
    [loopTrigger]
  );
  const continueTrace = useMemo(
    () => generateBreakContinueTrace(loopNums, loopTrigger, 'continue'),
    [loopTrigger]
  );
  const compRes = useMemo(
    () => evaluateListComprehension([1, 2, 3, 4, 5, 6, 7, 8], compFilter, compTransform),
    [compFilter, compTransform]
  );

  const recSteps = useMemo(() => generateRecursionSteps(recKind, recN), [recKind, recN]);
  const safeRecStepIdx = Math.min(recStepIdx, recSteps.length - 1);
  const curRecStep = recSteps[safeRecStepIdx] ?? recSteps[0];
  const recTpl = RECURSION_TEMPLATES[recKind];
  const recStackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (recStackRef.current) {
      recStackRef.current.scrollTop = 0;
    }
  }, [safeRecStepIdx, recKind, recN]);

  useEffect(() => {
    if (!recPlaying) return;
    const timer = window.setInterval(() => {
      setRecStepIdx((prev) => {
        if (prev >= recSteps.length - 1) {
          setRecPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 750);
    return () => window.clearInterval(timer);
  }, [recPlaying, recSteps.length]);

  const applySlicePreset = (
    s: number | null,
    e: number | null,
    st: number
  ) => {
    setUseStart(s !== null);
    if (s !== null) setSliceStart(s);
    setUseEnd(e !== null);
    if (e !== null) setSliceEnd(e);
    setSliceStep(st);
  };

  return (
    <div className="space-y-5">
      {/* Sub-module Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div
          className="flex flex-nowrap md:flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Python 语法与数据结构实验模块"
        >
          {(
            [
              ['slice-ops', '1. 切片与易错运算'],
              ['containers', '2. 四大核心容器'],
              ['matrix', '3. 二维列表与矩阵'],
              ['control-flow', '4. 分支循环与推导式'],
              ['recursion', '5. 函数作用域与递归栈'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-white text-blue-800 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="hidden sm:inline text-xs text-slate-500">
          浙江选考 Python 高频难点逐个可视化拆解
        </span>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: Slicing, Arithmetic Pitfalls, ord()/chr() Caesar Shift         */}
      {/* ===================================================================== */}
      {activeTab === 'slice-ops' && (
        <div className="space-y-6">
          {/* Interactive Slicing Visualizer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    切片可视化魔方 · s[start:end:step]
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    上方蓝色为正下标 (0..n-1)，下方琥珀色为负下标 (-n..-1)，选中元素按截取顺序标号
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSliceIsString(true)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      sliceIsString ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    字符串 str
                  </button>
                  <button
                    type="button"
                    onClick={() => setSliceIsString(false)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      !sliceIsString ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    列表 list
                  </button>
                </div>
              </div>

              <div className="p-6 blueprint-grid space-y-5">
                {/* Sequence Strip with Positive & Negative Rulers */}
                <div className="bg-white/95 border border-slate-200 rounded-xl p-4 overflow-x-auto">
                  <div className="flex items-center gap-1.5 min-w-max py-2">
                    {sliceItems.map((ch, idx) => {
                      const orderPos = sliceResult.indices.indexOf(idx);
                      const selected = orderPos !== -1;
                      const negIdx = idx - sliceItems.length;
                      return (
                        <div key={idx} className="flex flex-col items-center gap-1 w-11">
                          <span className="text-[11px] font-mono text-blue-700 tabular-nums">
                            {idx}
                          </span>
                          <div
                            className={`w-10 h-11 rounded-lg border flex flex-col items-center justify-center font-mono transition-colors ${
                              selected
                                ? 'bg-blue-700 text-white border-blue-800 shadow-xs'
                                : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            <span className="text-sm font-bold leading-none">{ch}</span>
                            {selected && (
                              <span className="text-[10px] text-blue-100 mt-0.5 tabular-nums">
                                #{orderPos + 1}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-amber-700 tabular-nums">
                            {negIdx}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Expression & Result Output */}
                <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-xs sm:text-sm space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="text-slate-400">&gt;&gt;&gt; </span>
                      <span className="text-sky-300 font-semibold">{sliceResult.expression}</span>
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      len = {sliceResult.selectedItems.length}
                    </span>
                  </div>
                  <div
                    className={`text-base font-bold ${
                      sliceResult.error ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {sliceResult.resultDisplay}
                  </div>
                </div>

                <div className="bg-white/95 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-700 leading-relaxed">
                  {sliceResult.explanation}
                </div>

                {/* Quick Classic Exam Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-600 mr-0.5">选考高频模板：</span>
                  <button
                    type="button"
                    onClick={() => applySlicePreset(null, null, -1)}
                    className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700 whitespace-nowrap"
                  >
                    倒序 [::-1]
                  </button>
                  <button
                    type="button"
                    onClick={() => applySlicePreset(null, null, 2)}
                    className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700 whitespace-nowrap"
                  >
                    隔位 [::2]
                  </button>
                  <button
                    type="button"
                    onClick={() => applySlicePreset(1, -1, 1)}
                    className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700 whitespace-nowrap"
                  >
                    去首尾 [1:-1]
                  </button>
                  <button
                    type="button"
                    onClick={() => applySlicePreset(-4, null, 1)}
                    className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700 whitespace-nowrap"
                  >
                    后四位 [-4:]
                  </button>
                  <button
                    type="button"
                    onClick={() => applySlicePreset(7, 1, -2)}
                    className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700 whitespace-nowrap"
                  >
                    反向 [7:1:-2]
                  </button>
                  <button
                    type="button"
                    onClick={() => applySlicePreset(6, 2, 1)}
                    className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700 whitespace-nowrap"
                  >
                    空切片 [6:2:1]
                  </button>
                </div>
              </div>
            </div>

            {/* Right Control Panel for Slicing */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h4 className="text-sm font-semibold text-slate-900">切片参数实时调节</h4>

              {sliceIsString && (
                <div>
                  <label htmlFor="py-slice-text" className="block text-xs font-medium text-slate-700 mb-1">
                    自定义字符串 s（最多 14 字符）
                  </label>
                  <input
                    id="py-slice-text"
                    type="text"
                    maxLength={14}
                    value={sliceText}
                    onChange={(e) => setSliceText(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg focus:border-blue-600"
                  />
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slice-start" className="font-medium text-slate-700">
                      起点 start
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-slate-500">
                      <input
                        type="checkbox"
                        checked={!useStart}
                        onChange={(e) => setUseStart(!e.target.checked)}
                        className="accent-blue-700"
                      />
                      省略 (默认)
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      id="slice-start"
                      type="range"
                      min={-sliceItems.length}
                      max={sliceItems.length}
                      value={sliceStart}
                      disabled={!useStart}
                      onChange={(e) => setSliceStart(Number(e.target.value))}
                      className="flex-1 accent-blue-700 disabled:opacity-40"
                    />
                    <span className="w-10 text-right font-mono text-xs font-bold text-blue-700 tabular-nums">
                      {useStart ? sliceStart : '缺省'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slice-end" className="font-medium text-slate-700">
                      终点 end（不含此位）
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-slate-500">
                      <input
                        type="checkbox"
                        checked={!useEnd}
                        onChange={(e) => setUseEnd(!e.target.checked)}
                        className="accent-blue-700"
                      />
                      省略 (默认)
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      id="slice-end"
                      type="range"
                      min={-sliceItems.length}
                      max={sliceItems.length}
                      value={sliceEnd}
                      disabled={!useEnd}
                      onChange={(e) => setSliceEnd(Number(e.target.value))}
                      className="flex-1 accent-blue-700 disabled:opacity-40"
                    />
                    <span className="w-10 text-right font-mono text-xs font-bold text-blue-700 tabular-nums">
                      {useEnd ? sliceEnd : '缺省'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slice-step" className="font-medium text-slate-700">
                      步长 step（负值反向切）
                    </label>
                    <span className="font-mono font-bold text-blue-700 tabular-nums">
                      {sliceStep}
                    </span>
                  </div>
                  <input
                    id="slice-step"
                    type="range"
                    min={-3}
                    max={3}
                    value={sliceStep}
                    onChange={(e) => setSliceStep(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5 leading-relaxed">
                <div className="font-semibold text-slate-900">切片秒杀口诀</div>
                <div>1. 先看 step 正负定方向：正数从左往右，负数从右往左。</div>
                <div>2. 再定起止区间：永远“含头不含尾”，越界不报错而是自动截断。</div>
                <div>3. 方向与起止矛盾（如 [6:2:1]）直接返回空序列。</div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Arithmetic Pitfalls + ord()/chr() Caesar Lab */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Arithmetic Pitfalls */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    Python 易错运算符对比台（/、//、%、**）
                  </h4>
                  <p className="text-xs text-slate-500">
                    重点验证负数整除 // 与负数取余 % 的考纲陷阱
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setArithA(-7);
                      setArithB(2);
                    }}
                    className="px-2 py-1 text-xs font-mono border border-slate-200 rounded hover:border-blue-500 whitespace-nowrap"
                  >
                    -7 与 2
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setArithA(7);
                      setArithB(-2);
                    }}
                    className="px-2 py-1 text-xs font-mono border border-slate-200 rounded hover:border-blue-500 whitespace-nowrap"
                  >
                    7 与 -2
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setArithA(17);
                      setArithB(5);
                    }}
                    className="px-2 py-1 text-xs font-mono border border-slate-200 rounded hover:border-blue-500 whitespace-nowrap"
                  >
                    17 与 5
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="arith-a" className="text-slate-700 font-medium">被除数 a</label>
                    <span className="font-mono font-bold text-blue-700 tabular-nums">{arithA}</span>
                  </div>
                  <input
                    id="arith-a"
                    type="range"
                    min={-19}
                    max={19}
                    value={arithA}
                    onChange={(e) => setArithA(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="arith-b" className="text-slate-700 font-medium">除数 b</label>
                    <span className="font-mono font-bold text-blue-700 tabular-nums">{arithB}</span>
                  </div>
                  <input
                    id="arith-b"
                    type="range"
                    min={-6}
                    max={6}
                    value={arithB}
                    onChange={(e) => setArithB(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  [`${arithA} / ${arithB}`, arithResult.trueDiv, '真除法 (float)'],
                  [`${arithA} // ${arithB}`, arithResult.floorDiv, '向下整除'],
                  [`${arithA} % ${arithB}`, arithResult.modulo, '取余 (随 b 符号)'],
                  [`${arithA} ** ${arithB}`, arithResult.power, '乘方运算'],
                ].map(([expr, val, desc]) => (
                  <div key={expr} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-mono text-slate-500">{expr}</div>
                    <div className="text-base font-mono font-bold text-slate-900 mt-1 tabular-nums truncate">
                      {val}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{desc}</div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-700 space-y-1">
                <div className="font-mono text-amber-900 font-semibold">
                  恒等校验：{arithResult.identityCheck}
                </div>
                <p>{arithResult.pitfallNote}</p>
              </div>
            </div>

            {/* ord() & chr() Caesar Cipher Interactive Lab */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  字符编码 ord() / chr() 与凯撒加密循环移位公式
                </h4>
                <p className="text-xs text-slate-500">
                  浙江选考字符串题必考：&apos;A&apos;=65、&apos;a&apos;=97、&apos;0&apos;=48，用 % 26 实现 Z 绕回 A
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="caesar-char" className="block text-xs font-medium text-slate-700 mb-1">
                    选择字母 ch
                  </label>
                  <select
                    id="caesar-char"
                    value={caesarChar}
                    onChange={(e) => setCaesarChar(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                  >
                    {['A', 'B', 'C', 'M', 'X', 'Y', 'Z', 'a', 'k', 'y', 'z'].map((c) => (
                      <option key={c} value={c}>
                        &apos;{c}&apos; (ASCII {c.charCodeAt(0)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="caesar-shift" className="font-medium text-slate-700">
                      位移量 k
                    </label>
                    <span className="font-mono font-bold text-blue-700 tabular-nums">
                      {caesarShift >= 0 ? `+${caesarShift}` : caesarShift}
                    </span>
                  </div>
                  <input
                    id="caesar-shift"
                    type="range"
                    min={-10}
                    max={10}
                    value={caesarShift}
                    onChange={(e) => setCaesarShift(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
              </div>

              {/* 4-Step Visual Pipeline */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">原字符</div>
                  <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                    &apos;{caesarResult.inputChar}&apos;
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    ord={caesarResult.asciiCode}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">0~25 序号</div>
                  <div className="text-lg font-mono font-bold text-blue-700 mt-0.5 tabular-nums">
                    {caesarResult.offset}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    -{caesarResult.baseCode}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">(% 26) 新序号</div>
                  <div className="text-lg font-mono font-bold text-indigo-700 mt-0.5 tabular-nums">
                    {caesarResult.shiftedOffset}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    +{caesarResult.baseCode}={caesarResult.outputCode}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-300">
                  <div className="text-[11px] text-emerald-800">加密结果</div>
                  <div className="text-lg font-mono font-bold text-emerald-700 mt-0.5">
                    &apos;{caesarResult.outputChar}&apos;
                  </div>
                  <div className="text-[11px] font-mono text-emerald-700">chr()</div>
                </div>
              </div>

              <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 text-xs font-mono overflow-x-auto">
                <code>{caesarResult.formula}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: Four Core Data Structures (list / tuple / dict / set)          */}
      {/* ===================================================================== */}
      {activeTab === 'containers' && (
        <div className="space-y-6">
          {/* Quick Reference Comparison Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Python 四大核心数据结构一键对比（点击下方卡片切换交互实验台）
              </h3>
              <span className="text-xs text-slate-500">选考选择题常考可变性、有序性与符号写法</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">数据结构</th>
                    <th className="px-4 py-2.5 font-semibold">语法符号</th>
                    <th className="px-4 py-2.5 font-semibold">是否可变</th>
                    <th className="px-4 py-2.5 font-semibold">有序 / 下标</th>
                    <th className="px-4 py-2.5 font-semibold">元素可重复</th>
                    <th className="px-4 py-2.5 font-semibold">选考典型用途</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(
                    [
                      ['list', '列表 list', '[1, 2, 3]', '可变', '有序，支持 a[i]', '可重复', '数组、栈、队列、二维链表'],
                      ['tuple', '元组 tuple', '(1, 2) / (5,)', '不可变', '有序，支持 t[i]', '可重复', '多值返回、交换变量、防误改配置'],
                      ['dict', '字典 dict', '{"k": v}', '可变', '键唯一，按 key 访问', '键不重/值可重', '字符词频桶计数、学号成绩映射'],
                      ['set', '集合 set', '{1, 2, 3} / set()', '可变', '无序，无下标', '自动去重', '快速去重、求交并差集'],
                    ] as const
                  ).map(([id, name, syntax, mut, ord, dup, usage]) => (
                    <tr
                      key={id}
                      className={containerKind === id ? 'bg-blue-50/60' : 'hover:bg-slate-50'}
                    >
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        <button
                          type="button"
                          onClick={() => setContainerKind(id)}
                          className="text-left hover:text-blue-700 underline-offset-2 hover:underline"
                        >
                          {name}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-blue-800">{syntax}</td>
                      <td className="px-4 py-2.5 font-medium">{mut}</td>
                      <td className="px-4 py-2.5">{ord}</td>
                      <td className="px-4 py-2.5">{dup}</td>
                      <td className="px-4 py-2.5 text-slate-600">{usage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Container Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['list', '列表 list & 引用陷阱'],
                ['tuple', '元组 tuple 不可变性'],
                ['dict', '字典 dict 词频桶计数'],
                ['set', '集合 set 去重与集合运算'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setContainerKind(id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  containerKind === id
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 2A: LIST */}
          {containerKind === 'list' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    列表原地增删与排序操作台
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    观察 append / insert / pop / sort / reverse 如何直接原地修改列表内容与下标
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 p-4 rounded-xl bg-slate-50 border border-slate-200 min-h-20">
                  {listItems.length === 0 ? (
                    <span className="text-xs font-mono text-slate-400">空列表 []</span>
                  ) : (
                    listItems.map((val, i) => (
                      <div
                        key={`${i}-${val}`}
                        className="flex flex-col items-center bg-white border border-blue-200 rounded-lg px-3 py-2 min-w-14"
                      >
                        <span className="text-[10px] font-mono text-slate-400">a[{i}]</span>
                        <span className="text-base font-mono font-bold text-blue-800 tabular-nums">
                          {val}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="list-new-val" className="text-xs font-medium text-slate-700">
                    操作数值：
                  </label>
                  <input
                    id="list-new-val"
                    type="number"
                    value={listNewVal}
                    onChange={(e) => setListNewVal(Number(e.target.value))}
                    className="w-20 px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setListItems((prev) => (prev.length < 10 ? [...prev, listNewVal] : prev))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    a.append({listNewVal})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setListItems((prev) => (prev.length < 10 ? [listNewVal, ...prev] : prev))
                    }
                    className="px-3 py-1.5 text-xs font-mono font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-lg whitespace-nowrap"
                  >
                    a.insert(0, {listNewVal})
                  </button>
                  <button
                    type="button"
                    onClick={() => setListItems((prev) => prev.slice(0, -1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    a.pop()
                  </button>
                  <button
                    type="button"
                    onClick={() => setListItems((prev) => [...prev].sort((x, y) => x - y))}
                    className="px-3 py-1.5 text-xs font-mono font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-lg whitespace-nowrap"
                  >
                    a.sort()
                  </button>
                  <button
                    type="button"
                    onClick={() => setListItems((prev) => [...prev].reverse())}
                    className="px-3 py-1.5 text-xs font-mono font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-lg whitespace-nowrap"
                  >
                    a.reverse()
                  </button>
                </div>

                <pre className="p-3 rounded-lg bg-slate-900 text-sky-300 text-xs font-mono">
                  <code>{`a = [${listItems.join(', ')}]   # len(a) == ${listItems.length}`}</code>
                </pre>
              </div>

              {/* Shallow Copy Reference Trap */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    选考高频陷阱：b = a 与 b = a[:] 内存指向对比
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    切换赋值方式并点击“执行 b.append(99)”，直观看到变量引用区别
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setCopyMode('alias');
                      setCopyMutated(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-mono rounded-md ${
                      copyMode === 'alias'
                        ? 'bg-white text-red-700 font-semibold shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    b = a（同一地址）
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCopyMode('slice');
                      setCopyMutated(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-mono rounded-md ${
                      copyMode === 'slice'
                        ? 'bg-white text-emerald-700 font-semibold shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    b = a[:]（独立副本）
                  </button>
                </div>

                {/* Memory Box Diagram */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 font-mono text-xs">
                  {copyMode === 'alias' ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <div className="space-y-1.5 shrink-0">
                          <div className="px-2.5 py-1 rounded bg-blue-100 text-blue-900 font-bold">
                            变量 a
                          </div>
                          <div className="px-2.5 py-1 rounded bg-amber-100 text-amber-900 font-bold">
                            变量 b
                          </div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
                        <div className="flex-1 p-3 rounded-lg bg-white border border-red-300">
                          <div className="text-[11px] text-slate-400 mb-1">
                            内存对象 id #1042（共同指向！）
                          </div>
                          <div className="text-sm font-bold text-slate-900">
                            [{copyMutated ? '1, 2, 3, 99' : '1, 2, 3'}]
                          </div>
                        </div>
                      </div>
                      <div className="text-xs font-sans text-red-700">
                        {copyMutated
                          ? '改动 b 后，a 也同步变成了 [1, 2, 3, 99]！因为 id(a) == id(b)。'
                          : '此时 a 和 b 只是同一块列表内存的两个“标签”。'}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <div className="px-2.5 py-1 rounded bg-blue-100 text-blue-900 font-bold shrink-0">
                          变量 a
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="flex-1 p-2.5 rounded-lg bg-white border border-blue-200">
                          <span className="text-[11px] text-slate-400 mr-2">#1042</span>
                          <span className="font-bold text-slate-900">[1, 2, 3]</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-900 font-bold shrink-0">
                          变量 b
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="flex-1 p-2.5 rounded-lg bg-white border border-emerald-300">
                          <span className="text-[11px] text-slate-400 mr-2">#2088</span>
                          <span className="font-bold text-emerald-800">
                            [{copyMutated ? '1, 2, 3, 99' : '1, 2, 3'}]
                          </span>
                        </div>
                      </div>
                      <div className="text-xs font-sans text-emerald-800">
                        {copyMutated
                          ? '切片拷贝后 id(a) != id(b)：b 变为 [1, 2, 3, 99]，而 a 依然保持 [1, 2, 3] 不受影响！'
                          : 'a[:] 或 a.copy() 开辟了全新内存块，互不干扰。'}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCopyMutated(true)}
                    className="px-3.5 py-2 text-xs font-mono font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
                  >
                    执行 b.append(99)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCopyMutated(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    重置演示
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2B: TUPLE */}
          {containerKind === 'tuple' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">
                  元组不可变特性验证 · t = (10, 20, 30)
                </h4>
                <div className="flex items-center gap-2">
                  {[10, 20, 30].map((v, i) => (
                    <div
                      key={i}
                      className="px-4 py-2.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-center"
                    >
                      <div className="text-[10px] text-slate-400">t[{i}]</div>
                      <div className="text-base font-bold text-slate-900">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTupleAttemptErr(true)}
                    className="px-3.5 py-2 text-xs font-mono font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg whitespace-nowrap"
                  >
                    尝试修改 t[0] = 99
                  </button>
                  <button
                    type="button"
                    onClick={() => setTupleAttemptErr(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    清除报错
                  </button>
                </div>
                {tupleAttemptErr && (
                  <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs space-y-1">
                    <div className="font-mono font-bold text-red-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      TypeError: &apos;tuple&apos; object does not support item assignment
                    </div>
                    <p className="text-slate-700">
                      元组一旦创建就不能修改、追加或删除元素，因此常用来保护坐标、RGB 色值等不应被意外改写的数据，且可以作为字典的 key。
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">
                  元组两大选考必考语法点
                </h4>
                <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
                  <code>{`# 1. 单元素元组必须加逗号！
x = (5)      # type(x) == int（只是数学小括号！）
y = (5,)     # type(y) == tuple（带逗号才是元组）

# 2. 元组解包：一行完成两变量交换（冒泡/选择排序必备）
a, b = 10, 20
a, b = b, a  # 无需临时变量 temp -> a=20, b=10`}</code>
                </pre>
              </div>
            </div>
          )}

          {/* 2C: DICT Frequency Counter */}
          {containerKind === 'dict' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      字典 dict 词频桶计数动态演练 · d[ch] = d.get(ch, 0) + 1
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      逐步观察扫描字符串时，字典键值对如何动态创建并累加计数
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    步骤 {safeDictStepIdx} / {dictSteps.length - 1}
                  </span>
                </div>

                {/* Source String Strip */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(dictInput || 'python').slice(0, 18).split('').map((ch, i) => (
                    <div
                      key={i}
                      className={`w-9 h-10 rounded-lg border font-mono text-sm font-bold flex items-center justify-center transition-colors ${
                        i === curDictStep.charIndex
                          ? 'bg-blue-700 text-white border-blue-800'
                          : i < curDictStep.charIndex
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      {ch}
                    </div>
                  ))}
                </div>

                {/* Live Key-Value Cards */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="text-xs font-medium text-slate-600">当前字典 d 的键值对状态：</div>
                  {Object.keys(curDictStep.counts).length === 0 ? (
                    <div className="text-xs font-mono text-slate-400">d = {'{}'}（空字典）</div>
                  ) : (
                    <div className="flex flex-wrap gap-2.5">
                      {Object.entries(curDictStep.counts).map(([k, v]) => (
                        <div
                          key={k}
                          className={`px-3 py-2 rounded-lg border font-mono text-xs flex items-center gap-2 ${
                            curDictStep.currentChar === k
                              ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold'
                              : 'bg-white border-slate-200 text-slate-800'
                          }`}
                        >
                          <span className="text-blue-700">&apos;{k}&apos;</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-base font-bold tabular-nums">{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 text-xs text-slate-800">
                  {curDictStep.note}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDictStepIdx((v) => Math.max(0, v - 1))}
                    disabled={safeDictStepIdx === 0}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    <StepBack className="w-3.5 h-3.5" />
                    上一步
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDictStepIdx((v) => Math.min(dictSteps.length - 1, v + 1))
                    }
                    disabled={safeDictStepIdx >= dictSteps.length - 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg disabled:opacity-40"
                  >
                    下一步
                    <StepForward className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDictStepIdx(0)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    回到第 0 步
                  </button>
                </div>
              </div>

              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div>
                  <label htmlFor="dict-input" className="block text-xs font-medium text-slate-700 mb-1">
                    自定义统计文本（最多 18 字符）
                  </label>
                  <input
                    id="dict-input"
                    type="text"
                    maxLength={18}
                    value={dictInput}
                    onChange={(e) => {
                      setDictInput(e.target.value);
                      setDictStepIdx(e.target.value.length);
                    }}
                    className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <pre className="p-3.5 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
                  <code>{`d = {}
for ch in s:
    d[ch] = d.get(ch, 0) + 1

# 等价写法（选考常考填空）：
# if ch in d:
#     d[ch] += 1
# else:
#     d[ch] = 1`}</code>
                </pre>
              </div>
            </div>
          )}

          {/* 2D: SET Operations */}
          {containerKind === 'set' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-a-input" className="block text-xs font-medium text-slate-700 mb-1">
                    集合 A 原始输入（逗号分隔，自动去重）
                  </label>
                  <input
                    id="set-a-input"
                    type="text"
                    value={setAStr}
                    onChange={(e) => setSetAStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="set-b-input" className="block text-xs font-medium text-slate-700 mb-1">
                    集合 B 原始输入（逗号分隔，自动去重）
                  </label>
                  <input
                    id="set-b-input"
                    type="text"
                    value={setBStr}
                    onChange={(e) => setSetBStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
                {(
                  [
                    ['A | B（并集）', setOps.union, '包含 A 或 B 中全部唯一元素'],
                    ['A & B（交集）', setOps.intersection, '同时属于 A 且属于 B 的元素'],
                    ['A - B（差集）', setOps.diffAB, '仅在 A 中但不在 B 中的元素'],
                    ['A ^ B（对称差）', setOps.symDiff, '不同时在 A 和 B 中的元素'],
                  ] as [string, string[], string][]
                ).map(([label, arr, desc]) => (
                  <div key={label} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="font-semibold text-blue-800">{label}</div>
                    <div className="text-sm font-bold text-slate-900">
                      {arr.length > 0 ? `{${arr.join(', ')}}` : 'set()'}
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">{desc}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-600">
                注意：创建空集合必须写 <code className="font-mono text-blue-700">set()</code>，因为 <code className="font-mono text-blue-700">{'{}'}</code> 在 Python 中表示空字典！
              </p>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: 2D Lists & Matrix Traversal + Shallow Copy Trap                */}
      {/* ===================================================================== */}
      {activeTab === 'matrix' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  二维列表 a[i][j] 按行 / 按列遍历动态追踪
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  a[i] 表示第 i 行（一维列表），a[i][j] 表示第 i 行第 j 列元素
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMatrixOrder('row-major');
                    setMatrixStepIdx(0);
                    setMatrixPlaying(false);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    matrixOrder === 'row-major'
                      ? 'bg-white text-blue-800 font-semibold shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  按行遍历 (i 外 j 内)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatrixOrder('col-major');
                    setMatrixStepIdx(0);
                    setMatrixPlaying(false);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    matrixOrder === 'col-major'
                      ? 'bg-white text-blue-800 font-semibold shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  按列遍历 (j 外 i 内)
                </button>
              </div>
            </div>

            {/* Matrix Grid */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse font-mono text-center">
                <thead>
                  <tr>
                    <th className="p-2 text-xs text-slate-400">行\列</th>
                    {[0, 1, 2, 3].map((c) => (
                      <th
                        key={c}
                        className={`p-2 text-xs ${
                          curMatrixStep.col === c ? 'text-blue-700 font-bold' : 'text-slate-500'
                        }`}
                      >
                        j = {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DEFAULT_MATRIX.map((row, r) => (
                    <tr key={r}>
                      <th
                        className={`p-2 text-xs ${
                          curMatrixStep.row === r ? 'text-blue-700 font-bold' : 'text-slate-500'
                        }`}
                      >
                        a[{r}]
                      </th>
                      {row.map((val, c) => {
                        const isCurrent = curMatrixStep.row === r && curMatrixStep.col === c;
                        const visitOrder = curMatrixStep.visited.findIndex(
                          ([vr, vc]) => vr === r && vc === c
                        );
                        return (
                          <td key={c} className="p-1.5">
                            <div
                              className={`rounded-lg border py-3 px-2 transition-colors ${
                                isCurrent
                                  ? 'bg-blue-700 text-white border-blue-800 shadow-xs'
                                  : visitOrder !== -1
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              <div className="text-base font-bold tabular-nums">{val}</div>
                              <div
                                className={`text-[10px] mt-0.5 tabular-nums ${
                                  isCurrent ? 'text-blue-100' : 'text-slate-400'
                                }`}
                              >
                                {visitOrder !== -1 ? `第 ${visitOrder + 1} 步` : `a[${r}][${c}]`}
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-200 text-xs text-slate-800">
              {curMatrixStep.note}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMatrixPlaying((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  {matrixPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {matrixPlaying ? '暂停' : '自动演示'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatrixPlaying(false);
                    setMatrixStepIdx((v) => Math.max(0, v - 1));
                  }}
                  disabled={safeMatrixStepIdx === 0}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  上一步
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatrixPlaying(false);
                    setMatrixStepIdx((v) => Math.min(matrixSteps.length - 1, v + 1));
                  }}
                  disabled={safeMatrixStepIdx >= matrixSteps.length - 1}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  下一步
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatrixPlaying(false);
                    setMatrixStepIdx(0);
                  }}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  重置
                </button>
              </div>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                累计和 s = {curMatrixStep.runningSum}
              </span>
            </div>
          </div>

          {/* Right: 2D List Initialization Trap */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                二维列表建表“头号坑”：[[0]*3]*2 浅拷贝陷阱
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                对比两种写法在执行 <code className="font-mono">a[0][0] = {trapVal}</code> 后的真实内存状态
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTrapMode('bad')}
                className={`px-3 py-1.5 text-xs font-mono rounded-md ${
                  trapMode === 'bad'
                    ? 'bg-white text-red-700 font-semibold shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                错误：[[0]*3]*3
              </button>
              <button
                type="button"
                onClick={() => setTrapMode('good')}
                className={`px-3 py-1.5 text-xs font-mono rounded-md ${
                  trapMode === 'good'
                    ? 'bg-white text-emerald-700 font-semibold shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                正确：列表推导式
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="trap-val" className="text-xs font-medium text-slate-700 whitespace-nowrap">
                设置 a[0][0] =
              </label>
              <input
                id="trap-val"
                type="range"
                min={1}
                max={9}
                value={trapVal}
                onChange={(e) => setTrapVal(Number(e.target.value))}
                className="flex-1 accent-blue-700"
              />
              <span className="font-mono font-bold text-blue-700 tabular-nums">{trapVal}</span>
            </div>

            <div className="space-y-2 font-mono text-xs">
              {[0, 1, 2].map((r) => {
                const firstCell = r === 0 || trapMode === 'bad' ? trapVal : 0;
                const corrupted = r > 0 && trapMode === 'bad';
                return (
                  <div
                    key={r}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      corrupted
                        ? 'bg-red-50 border-red-300 text-red-900'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <span>
                      a[{r}] = [{firstCell}, 0, 0]
                    </span>
                    <span className="text-[11px] font-sans">
                      {corrupted ? '被连带篡改！（指向同地址）' : r === 0 ? '主动修改行' : '独立行，未受影响'}
                    </span>
                  </div>
                );
              })}
            </div>

            <pre className="p-3.5 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>
                {trapMode === 'bad'
                  ? `a = [[0] * 3] * 3   # 3行共享同一个子列表！\na[0][0] = ${trapVal}\n# 结果: [[${trapVal}, 0, 0], [${trapVal}, 0, 0], [${trapVal}, 0, 0]]`
                  : `a = [[0] * 3 for _ in range(3)]\na[0][0] = ${trapVal}\n# 结果: [[${trapVal}, 0, 0], [0, 0, 0], [0, 0, 0]]`}
              </code>
            </pre>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: Control Flow (range, if/elif, break/continue, comprehension)   */}
      {/* ===================================================================== */}
      {activeTab === 'control-flow' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* range() Generator */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  for 循环搭档 · range(start, stop, step) 序列生成器
                </h4>
                <p className="text-xs text-slate-500">
                  彻底搞懂为什么 range(1, 10, 2) 不包含 10，以及倒序 range(10, 0, -2) 怎么写
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  ['start', rangeStart, setRangeStart, -5, 15],
                  ['stop', rangeStop, setRangeStop, -5, 15],
                  ['step', rangeStep, setRangeStep, -4, 4],
                ].map(([label, val, setter, min, max]) => (
                  <div key={label as string}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-mono text-slate-700">{label as string}</span>
                      <span className="font-mono font-bold text-blue-700 tabular-nums">
                        {val as number}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label={`range ${label as string}`}
                      min={min as number}
                      max={max as number}
                      value={val as number}
                      onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
                      className="w-full accent-blue-700"
                    />
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-lg bg-slate-900 font-mono text-xs space-y-1.5">
                <div className="text-sky-300">{rangeRes.expression}</div>
                <div className={rangeRes.error ? 'text-red-400' : 'text-emerald-400 font-bold'}>
                  {rangeRes.error
                    ? rangeRes.error
                    : `[${rangeRes.values.join(', ')}${rangeRes.truncated ? ', ...' : ''}]`}
                </div>
              </div>
              <p className="text-xs text-slate-600">{rangeRes.explanation}</p>
            </div>

            {/* if/elif vs multi-if */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    if-elif-else 互斥分支 vs 多个独立 if 陷阱
                  </h4>
                  <p className="text-xs text-slate-500">拖动成绩滑块观察两种写法何时分道扬镳</p>
                </div>
                <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                  score = {branchScore}
                </span>
              </div>

              <input
                type="range"
                aria-label="学生成绩 score"
                min={40}
                max={100}
                value={branchScore}
                onChange={(e) => setBranchScore(Number(e.target.value))}
                className="w-full accent-blue-700"
              />

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <div className="font-sans font-semibold text-emerald-900">
                    正确：if / elif / else
                  </div>
                  <div className={branchRes.elifHitIndex === 0 ? 'font-bold text-emerald-800' : 'text-slate-500'}>
                    if score &gt;= 90: &quot;优秀&quot;
                  </div>
                  <div className={branchRes.elifHitIndex === 1 ? 'font-bold text-emerald-800' : 'text-slate-500'}>
                    elif score &gt;= 80: &quot;良好&quot;
                  </div>
                  <div className={branchRes.elifHitIndex === 2 ? 'font-bold text-emerald-800' : 'text-slate-500'}>
                    elif score &gt;= 60: &quot;及格&quot;
                  </div>
                  <div className="pt-1.5 border-t border-emerald-200 font-sans font-bold text-emerald-900">
                    最终结果：{branchRes.elifResult}
                  </div>
                </div>

                <div
                  className={`p-3 rounded-lg border space-y-1 ${
                    branchRes.differs
                      ? 'bg-red-50/70 border-red-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-sans font-semibold text-slate-900">
                    易错：多个独立 if
                  </div>
                  <div className={branchRes.multiIfHits.includes(0) ? 'font-bold text-red-700' : 'text-slate-500'}>
                    if score &gt;= 90: res=&quot;优秀&quot;
                  </div>
                  <div className={branchRes.multiIfHits.includes(1) ? 'font-bold text-red-700' : 'text-slate-500'}>
                    if score &gt;= 80: res=&quot;良好&quot;
                  </div>
                  <div className={branchRes.multiIfHits.includes(2) ? 'font-bold text-red-700' : 'text-slate-500'}>
                    if score &gt;= 60: res=&quot;及格&quot;
                  </div>
                  <div
                    className={`pt-1.5 border-t font-sans font-bold ${
                      branchRes.differs
                        ? 'border-red-200 text-red-700'
                        : 'border-slate-200 text-slate-800'
                    }`}
                  >
                    最终结果：{branchRes.multiIfResult}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600">{branchRes.explanation}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* break vs continue */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  break vs continue 循环控制同屏对比
                </h4>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500">触发值 x ==</span>
                  {loopNums.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setLoopTrigger(v)}
                      className={`px-2 py-0.5 font-mono rounded border ${
                        loopTrigger === v
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {[
                { label: 'break（彻底中断整个循环）', trace: breakTrace },
                { label: 'continue（仅跳过当前这一轮）', trace: continueTrace },
              ].map(({ label, trace }) => (
                <div key={label} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{label}</span>
                    <span className="font-mono text-blue-700">
                      输出: [{trace.output.join(', ')}]
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {trace.items.map((it) => (
                      <div
                        key={it.value}
                        className={`flex-1 py-2 px-1 rounded-md border text-center font-mono text-xs ${
                          it.status === 'processed'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                            : it.status === 'stopped'
                              ? 'bg-red-100 border-red-400 text-red-800 font-bold'
                              : it.status === 'skipped'
                                ? 'bg-amber-100 border-amber-400 text-amber-900 font-bold'
                                : 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                        }`}
                      >
                        <div>{it.value}</div>
                        <div className="text-[10px] font-sans mt-0.5">
                          {it.status === 'processed'
                            ? '保留'
                            : it.status === 'stopped'
                              ? 'break'
                              : it.status === 'skipped'
                                ? '跳过'
                                : '未执行'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* List Comprehension Pipeline */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  列表推导式三段流水线 · [表达式 for x in 序列 if 条件]
                </h4>
                <p className="text-xs text-slate-500">
                  组合不同过滤条件与映射表达式，一眼看穿列表推导式的执行顺序
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-600 font-medium">过滤 if：</span>
                {(
                  [
                    ['all', '无过滤'],
                    ['odd', 'x % 2 == 1 (奇数)'],
                    ['even', 'x % 2 == 0 (偶数)'],
                    ['gt5', 'x > 5'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCompFilter(m)}
                    className={`px-2.5 py-1 rounded-md border whitespace-nowrap ${
                      compFilter === m
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-600 font-medium">变换表达式：</span>
                {(
                  [
                    ['x', '保持 x'],
                    ['double', '翻倍 x * 2'],
                    ['square', '平方 x ** 2'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCompTransform(m)}
                    className={`px-2.5 py-1 rounded-md border whitespace-nowrap ${
                      compTransform === m
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-8 gap-1.5 font-mono text-xs text-center">
                {compRes.items.map((it) => (
                  <div
                    key={it.source}
                    className={`p-2 rounded-lg border ${
                      it.passed
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60'
                    }`}
                  >
                    <div className="text-[11px]">{it.source}</div>
                    <div className="text-[10px] my-0.5">↓</div>
                    <div className="font-bold tabular-nums">{it.passed ? it.mapped : '×'}</div>
                  </div>
                ))}
              </div>

              <pre className="p-3 rounded-lg bg-slate-900 text-xs font-mono space-y-1 overflow-x-auto">
                <div className="text-sky-300">{compRes.expression}</div>
                <div className="text-emerald-400 font-bold">
                  == [{compRes.output.join(', ')}]
                </div>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: Functions, Scope & Recursion Call Stack                        */}
      {/* ===================================================================== */}
      {activeTab === 'recursion' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Recursion Call Stack Visualizer */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  递归调用栈动态透视（递推压栈 → 触底基线 → 逐层回溯）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  直观看见每次递归调用如何在内存中开辟新栈帧、又如何把返回值一步步传回上层
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['fac', 'fib', 'dec2bin'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setRecKind(k);
                      setRecN(RECURSION_TEMPLATES[k].defaultN);
                      setRecStepIdx(0);
                      setRecPlaying(false);
                    }}
                    className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                      recKind === k
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    {RECURSION_TEMPLATES[k].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 sm:p-6 blueprint-grid space-y-3.5 sm:space-y-4">
              {/* Pinned Playback Controls & Parameter Slider (always stationary at top) */}
              <div className="bg-white/95 border border-slate-200 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setRecPlaying((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                  >
                    {recPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {recPlaying ? '暂停' : '播放递归过程'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRecPlaying(false);
                      setRecStepIdx((v) => Math.max(0, v - 1));
                    }}
                    disabled={safeRecStepIdx === 0}
                    className="px-2.5 sm:px-3 py-2 text-xs border border-slate-200 bg-white rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    上一步
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRecPlaying(false);
                      setRecStepIdx((v) => Math.min(recSteps.length - 1, v + 1));
                    }}
                    disabled={safeRecStepIdx >= recSteps.length - 1}
                    className="px-2.5 sm:px-3 py-2 text-xs border border-slate-200 bg-white rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    下一步
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRecPlaying(false);
                      setRecStepIdx(0);
                    }}
                    className="px-2.5 sm:px-3 py-2 text-xs border border-slate-200 bg-white rounded-lg hover:bg-slate-50"
                  >
                    重置
                  </button>
                  <span className="ml-0.5 sm:ml-1 text-xs font-mono text-slate-500 tabular-nums">
                    第 {safeRecStepIdx + 1} / {recSteps.length} 步
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <label htmlFor="rec-n-slider" className="font-medium text-slate-700">
                    参数 n =
                  </label>
                  <input
                    id="rec-n-slider"
                    type="range"
                    min={recTpl.minN}
                    max={recTpl.maxN}
                    value={recN}
                    onChange={(e) => {
                      setRecN(Number(e.target.value));
                      setRecStepIdx(0);
                      setRecPlaying(false);
                    }}
                    className="w-28 accent-blue-700"
                  />
                  <span className="font-mono font-bold text-blue-700 tabular-nums">{recN}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
                {/* Synchronized Python Code (Fixed height matching Call Stack) */}
                <div className="bg-slate-900 rounded-xl p-3.5 sm:p-4 h-[230px] sm:h-[340px] flex flex-col justify-between">
                  <div className="space-y-1 font-mono text-xs overflow-y-auto pr-1" style={{ fontVariantLigatures: 'none' }}>
                    <div className="text-slate-400 text-[11px] mb-2">
                      Python 递归模板（第 {safeRecStepIdx + 1} / {recSteps.length} 步）
                    </div>
                    {recTpl.codeLines.map((line, lIdx) => (
                      <div
                        key={lIdx}
                        className={`px-2.5 py-1.5 rounded flex items-center gap-3 ${
                          curRecStep.activeLine === lIdx
                            ? 'bg-blue-600/40 text-white font-semibold'
                            : 'text-slate-300'
                        }`}
                      >
                        <span className="text-slate-500 w-4 text-right select-none tabular-nums">
                          {lIdx + 1}
                        </span>
                        <span className="whitespace-pre">{line}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono shrink-0">
                    <span className="text-slate-400">
                      入口调用：{recKind}({recN})
                    </span>
                    {curRecStep.finalResult && (
                      <span className="text-emerald-400 font-bold">
                        最终返回 = {curRecStep.finalResult}
                      </span>
                    )}
                  </div>
                </div>

                {/* Call Stack Tower (Fixed height with internal scroll so container never resizes) */}
                <div className="bg-white/95 border border-slate-200 rounded-xl p-3.5 sm:p-4 h-[280px] sm:h-[340px] flex flex-col">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3 shrink-0">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Layers className="w-3.5 h-3.5 text-blue-700" />
                      运行时函数调用栈 (Call Stack)
                    </span>
                    <span className="font-mono tabular-nums">
                      栈深: {curRecStep.frames.length}
                    </span>
                  </div>

                  <div
                    ref={recStackRef}
                    className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2"
                  >
                    {[...curRecStep.frames].reverse().map((frame, rIdx) => {
                      const isTop = rIdx === 0;
                      return (
                        <div
                          key={frame.id}
                          className={`p-3 rounded-lg border font-mono text-xs transition-colors shrink-0 first:mt-auto ${
                            isTop && curRecStep.action === 'base'
                              ? 'bg-amber-50 border-amber-400 text-amber-950'
                              : isTop && curRecStep.action === 'return'
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                                : isTop
                                  ? 'bg-blue-50 border-blue-500 text-blue-950'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold">{frame.label}</span>
                            {frame.returnValue && (
                              <span className="text-emerald-700 font-bold">
                                return {frame.returnValue}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-sans mt-1 opacity-90">
                            {frame.waitingExpr}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Step Explanation Banner (min height avoids vertical jitter) */}
              <div className="bg-white/95 border border-slate-200 rounded-lg px-4 py-3 min-h-[56px] flex items-center text-xs text-slate-800 leading-relaxed">
                {curRecStep.description}
              </div>
            </div>
          </div>

          {/* Right: Function Scope & global Keyword Demo */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                函数作用域陷阱：局部变量 vs global
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                切换是否声明 global，看懂函数内部赋值何时不影响外部变量
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full">
              <button
                type="button"
                onClick={() => setUseGlobalKeyword(false)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                  !useGlobalKeyword
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                无 global（默认局部）
              </button>
              <button
                type="button"
                onClick={() => setUseGlobalKeyword(true)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                  useGlobalKeyword
                    ? 'bg-white text-blue-800 font-semibold shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                声明 global x
              </button>
            </div>

            <pre className="p-3.5 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>
                {useGlobalKeyword
                  ? `x = 10\ndef change():\n    global x\n    x = 99\nchange()\nprint(x)   # 输出: 99`
                  : `x = 10\ndef change():\n    x = 99  # 仅新建局部变量 x\nchange()\nprint(x)   # 输出: 10`}
              </code>
            </pre>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
                输出结果：print(x) == {useGlobalKeyword ? '99' : '10'}
              </div>
              <p>
                {useGlobalKeyword
                  ? '使用 global x 声明后，函数内的 x = 99 直接改写外部全局变量，因此函数外打印 99。'
                  : '未声明 global 时，函数内的 x = 99 会新建一个同名局部变量，函数结束后自动销毁，外部全局变量 x 仍为 10！'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
