import { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Sparkles,
  X,
  Lock,
  Unlock,
} from 'lucide-react';
import type { LabPresetPayload } from '../../lib/examLabEngine';
import {
  generateSegsReverseEncryptSteps,
  parsePatternRules,
  generateWordFreqSteps,
  generateModCryptoSteps,
  computeAirQualityStats,
  SAMPLE_DAY_CSV,
  PollutantType,
  CityKey,
} from '../../lib/advancedExamSimulations';

type StringLabMode = 'reverse_encrypt' | 'word_freq' | 'mod_crypto' | 'pandas_chart';

const MODE_LABELS: Record<StringLabMode, string> = {
  reverse_encrypt: '逆向原地扩容加密',
  word_freq: '定长分词与词频排行',
  mod_crypto: '模运算可逆加解密',
  pandas_chart: 'Pandas 筛选折线图',
};

const MODE_GOALS: Record<
  StringLabMode,
  { goal: string; dataMeaning: string; watchPoint: string }
> = {
  reverse_encrypt: {
    goal: '在整数序列中扫描指定的敏感子序列，对匹配段做偏移加密并在其前方插入「127 + 偏移量」标记字节；为了避免从左往右插入导致覆盖原数据，程序先末尾补 0 扩容，再从右往左原地回填。',
    dataMeaning: '原始序列是待处理的字节数据（每个数 <= 127）；敏感模式规则用分号隔开（如 5,1;3,8,7 表示规则1匹配[5,1]偏移+2，规则2匹配[3,8,7]偏移+3）。',
    watchPoint: '先看离线扫描生成的 segs 分段表，再点击单步前进，观察写指针 p 如何从数组最右端倒序向左填充，始终不会撞上还未读取的源数据。',
  },
  word_freq: {
    goal: '使用长度为 wlen 的滑动窗口逐字切分评价文本，自动跳过包含空格的片段，用字典统计各词组出现频次并输出高频热词排行榜。',
    dataMeaning: '输入一段带空格分隔的中文短评文本，滑块 wlen 指定每次切片提取的词组长度（如 2 字词）。',
    watchPoint: '观察切分框滑动到空格附近时如何触发 " " not in word 跳过，以及右侧字典词频计数与并列排名的实时更新。',
  },
  mod_crypto: {
    goal: '演示字节级（0~255）模运算加密与无损解密：对每个字节加上密钥 k 再对 256 取模得到密文，接收端用 (c + 256 - k) % 256 精确还原原始明文。',
    dataMeaning: '输入逗号分隔的 0~255 字节明文序列（如 ASCII 码或像素值），拖动滑块调整密钥 k（1~255）。',
    watchPoint: '重点观察较大字节（如 240、250）加密后超过 255 发生「回绕」变成小数值，而解密公式加 256 再取模如何确保不会出现负数偏差。',
  },
  pandas_chart: {
    goal: '模拟用 Pandas 读取多城市每日空气质量 CSV 数据表，先按污染物类型做布尔行筛选，再求某城市各月平均值并绘制年度折线图，统计超过参考均线的月份数。',
    dataMeaning: '可切换筛选的污染物（PM2.5/PM10/O3）、目标城市（城市A/B）以及水平虚线阈值 y（默认 34.6 对应 2023 真题年均值）。',
    watchPoint: '观察切换条件后右侧折线图中的红色超标点与超标月份计数变化，理解 df[df["类型"] == ...] 与 df[city].mean() 的筛选聚合效果。',
  },
};

const CODE_SNIPPETS: Record<StringLabMode, string[]> = {
  reverse_encrypt: [
    'p = len(data) - 1  # 末尾补 0 扩容',
    'for i in range(len(segs) - 1, -1, -1):',
    '  for j in range(segs[i][2], segs[i][1]-1, -1):',
    '    data[p] = data[j] + segs[i][0]',
    '    p -= 1',
    '  if segs[i][0] > 0:',
    '    data[p] = 127 + segs[i][0]; p -= 1',
  ],
  word_freq: [
    'for i in range(len(line) - wlen + 1):',
    '    word = line[i:i+wlen]',
    '    if " " not in word:',
    '        dic[word] = dic.get(word, 0) + 1',
  ],
  mod_crypto: [
    '# 模 256 值可逆加密与解密',
    'c = (x + k) % 256',
    'plain = (c + 256 - k) % 256',
  ],
  pandas_chart: [
    'def pmday(dayfile):',
    '    df = pd.read_csv(dayfile)',
    '    df = df[df["类型"] == pollutant]',
    '    return df[city].mean()',
    'plt.plot(months, pm)',
    'plt.axhline(y=threshold, ls="--")',
  ],
};

interface StringCryptoDataLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

function mapExamMode(raw: unknown): StringLabMode | null {
  if (typeof raw !== 'string') return null;
  if (raw.includes('逆向') || raw.includes('扩容') || raw.includes('segs')) return 'reverse_encrypt';
  if (raw.includes('分词') || raw.includes('词频')) return 'word_freq';
  if (raw.includes('可逆') || raw.includes('分组')) return 'mod_crypto';
  if (raw.includes('Pandas') || raw.includes('空气') || raw.includes('折线')) return 'pandas_chart';
  return null;
}

function parseNumSeq(raw: string, fallback: number[]): number[] {
  const arr = raw
    .split(/[,，\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  return arr.length > 0 ? arr : fallback;
}

export function StringCryptoDataLab({ examPreset, onClearPreset }: StringCryptoDataLabProps = {}) {
  const [mode, setMode] = useState<StringLabMode>('reverse_encrypt');
  const [seqText, setSeqText] = useState<string>('3,5,1,6,3,8,7,5,1,8,7');
  const [patternText, setPatternText] = useState<string>('5,1;3,8,7');
  const [wordText, setWordText] = useState<string>('红烧肉甜咸适中 鱼汤鲜美 新鲜蔬菜鲜美');
  const [wlen, setWlen] = useState<number>(2);
  const [cryptoSeq, setCryptoSeq] = useState<string>('65,120,240,12,250');
  const [cryptoKey, setCryptoKey] = useState<number>(37);
  const [pollutant, setPollutant] = useState<PollutantType>('PM2.5');
  const [city, setCity] = useState<CityKey>('城市A');
  const [thresholdLine, setThresholdLine] = useState<number>(34.6);

  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  useEffect(() => {
    if (!examPreset || examPreset.examModuleId !== 'string_crypto_data') return;
    const p = examPreset.presetParams;
    const mapped = mapExamMode(p.mode);
    setIsPlaying(false);
    setStepIdx(0);

    if (mapped) setMode(mapped);
    if (mapped === 'reverse_encrypt') {
      if (typeof p.text_or_seq === 'string') setSeqText(p.text_or_seq);
      if (typeof p.pattern_or_wlen === 'string') setPatternText(p.pattern_or_wlen);
    } else if (mapped === 'word_freq') {
      if (typeof p.text_or_seq === 'string') setWordText(p.text_or_seq);
      if (typeof p.pattern_or_wlen === 'string' || typeof p.pattern_or_wlen === 'number') {
        const parsedW = Number(p.pattern_or_wlen);
        if (Number.isFinite(parsedW)) setWlen(Math.max(1, Math.min(4, parsedW)));
      }
    } else if (mapped === 'pandas_chart') {
      setPollutant('PM2.5');
      setCity('城市A');
      if (typeof p.threshold_line === 'number') setThresholdLine(p.threshold_line);
    }

    setActivePresetNote(
      `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（已重置初始状态，可单步追踪验证）`
    );
  }, [examPreset]);

  const parsedSeq = useMemo(
    () => parseNumSeq(seqText, [3, 5, 1, 6, 3, 8, 7, 5, 1, 8, 7]),
    [seqText]
  );
  const parsedPatterns = useMemo(() => parsePatternRules(patternText), [patternText]);
  const revSim = useMemo(
    () => generateSegsReverseEncryptSteps(parsedSeq, parsedPatterns),
    [parsedSeq, parsedPatterns]
  );
  const wordSim = useMemo(() => generateWordFreqSteps(wordText, wlen, 3), [wordText, wlen]);
  const modCryptoItems = useMemo(
    () => generateModCryptoSteps(parseNumSeq(cryptoSeq, [65, 120, 240, 12, 250]), cryptoKey),
    [cryptoSeq, cryptoKey]
  );
  const airStats = useMemo(
    () => computeAirQualityStats(pollutant, city, thresholdLine),
    [pollutant, city, thresholdLine]
  );

  const isSteppable = mode === 'reverse_encrypt' || mode === 'word_freq';
  const totalSteps =
    mode === 'reverse_encrypt'
      ? revSim.steps.length
      : mode === 'word_freq'
        ? wordSim.steps.length
        : 1;
  const safeIdx = Math.min(stepIdx, Math.max(0, totalSteps - 1));

  useEffect(() => {
    if (!isPlaying || !isSteppable) return;
    if (safeIdx >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, totalSteps - 1));
    }, 780);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isSteppable, safeIdx, totalSteps]);

  const handleModeSwitch = (next: StringLabMode) => {
    setMode(next);
    setIsPlaying(false);
    setStepIdx(0);
  };

  const activeLine =
    mode === 'reverse_encrypt'
      ? revSim.steps[safeIdx]?.line ?? 1
      : mode === 'word_freq'
        ? wordSim.steps[safeIdx]?.line ?? 1
        : mode === 'mod_crypto'
          ? 2
          : 3;

  const currentMsg =
    mode === 'reverse_encrypt'
      ? revSim.steps[safeIdx]?.message ?? ''
      : mode === 'word_freq'
        ? wordSim.steps[safeIdx]?.message ?? ''
        : mode === 'mod_crypto'
          ? `模 256 双向验证：密钥 k = ${cryptoKey}，所有字节加密后再执行 (c + 256 - k) % 256 均无损还原`
          : `已筛选 ${pollutant}（${city}）：年均参考线 y = ${thresholdLine.toFixed(1)}，共有 ${airStats.exceedingCount} 个月浓度超过均线`;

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
                字符串切片、逆向加密与数据筛选实验室
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                直观演示 segs 离线分段与双指针倒序回填、滑动分词字典统计及 Pandas 布尔筛选折线图
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(Object.keys(MODE_LABELS) as StringLabMode[]).map((k) => (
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

          {/* Mode Parameter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            {mode === 'reverse_encrypt' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="rev-seq" className="block text-xs font-medium text-slate-700">
                    待加密整数序列 data
                  </label>
                  <input
                    id="rev-seq"
                    type="text"
                    value={seqText}
                    onChange={(e) => {
                      setSeqText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="rev-pat" className="block text-xs font-medium text-slate-700">
                    匹配模式规则（分号分隔多条）
                  </label>
                  <input
                    id="rev-pat"
                    type="text"
                    value={patternText}
                    onChange={(e) => {
                      setPatternText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            {mode === 'word_freq' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="wf-text" className="block text-xs font-medium text-slate-700">
                    待分词文本 line（空格处不跨词）
                  </label>
                  <input
                    id="wf-text"
                    type="text"
                    value={wordText}
                    onChange={(e) => {
                      setWordText(e.target.value);
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="wf-len" className="font-medium text-slate-700">
                      定长分词长度 wlen
                    </label>
                    <span className="font-mono font-bold text-blue-700">wlen = {wlen}</span>
                  </div>
                  <input
                    id="wf-len"
                    type="range"
                    min={1}
                    max={4}
                    step={1}
                    value={wlen}
                    onChange={(e) => {
                      setWlen(Number(e.target.value));
                      setStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-700"
                  />
                </div>
              </>
            )}

            {mode === 'mod_crypto' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="mc-seq" className="block text-xs font-medium text-slate-700">
                    明文字节序列（0..255，逗号分隔）
                  </label>
                  <input
                    id="mc-seq"
                    type="text"
                    value={cryptoSeq}
                    onChange={(e) => setCryptoSeq(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="mc-key" className="font-medium text-slate-700">
                      偏移密钥 k
                    </label>
                    <span className="font-mono font-bold text-blue-700">k = {cryptoKey}</span>
                  </div>
                  <input
                    id="mc-key"
                    type="range"
                    min={1}
                    max={255}
                    step={1}
                    value={cryptoKey}
                    onChange={(e) => setCryptoKey(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
              </>
            )}

            {mode === 'pandas_chart' && (
              <>
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">
                    Pandas 布尔筛选条件（污染物 &amp; 城市）
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['PM2.5', 'PM10', 'SO2', 'NO2'] as PollutantType[]).map((pol) => (
                      <button
                        key={pol}
                        type="button"
                        onClick={() => setPollutant(pol)}
                        className={`px-2.5 py-1 text-xs font-mono rounded-md border ${
                          pollutant === pol
                            ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                        }`}
                      >
                        {pol}
                      </button>
                    ))}
                    {(['城市A', '城市B'] as CityKey[]).map((cKey) => (
                      <button
                        key={cKey}
                        type="button"
                        onClick={() => setCity(cKey)}
                        className={`px-2.5 py-1 text-xs rounded-md border ${
                          city === cKey
                            ? 'bg-teal-700 text-white border-teal-700 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {cKey}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="pd-thresh" className="font-medium text-slate-700">
                      年均浓度参考线 threshold
                    </label>
                    <span className="font-mono font-bold text-red-700">
                      {thresholdLine.toFixed(1)} μg/m³
                    </span>
                  </div>
                  <input
                    id="pd-thresh"
                    type="range"
                    min={10}
                    max={70}
                    step={0.2}
                    value={thresholdLine}
                    onChange={(e) => setThresholdLine(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
              </>
            )}
          </div>

          {/* Interactive Stage */}
          <div className="blueprint-grid rounded-xl border border-slate-200 p-5 min-h-[300px] flex flex-col justify-between gap-4">
            {mode === 'reverse_encrypt' && (() => {
              const st = revSim.steps[safeIdx];
              return (
                <div className="space-y-4">
                  {/* Phase 1: segs segment table */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">
                      ① 离线分段状态表 <code className="font-mono text-blue-700">segs = [[长度/0, 起点, 终点]]</code>（共 {revSim.segs.length} 段，匹配 {revSim.matchedCount} 段）
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {revSim.segs.map((seg, idx) => {
                        const isCur = st.segIdx === idx;
                        const isMatched = seg.lenOrZero > 0;
                        return (
                          <div
                            key={idx}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-colors ${
                              isCur
                                ? 'bg-blue-700 text-white border-blue-700 font-bold'
                                : isMatched
                                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                                  : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            segs[{idx}]=[{seg.lenOrZero},{seg.start},{seg.end}]
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Phase 2: Expanded array with dual pointers j (read) and p (write) */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">
                      ② 末尾补 0 扩容并从右往左回填（<span className="text-blue-700">读指针 j</span> ⇄ <span className="text-emerald-700">写指针 p</span>，紫色为前缀标记 127+L）
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {st.arrayState.map((val, idx) => {
                        const isJ = st.j === idx;
                        const isP = st.p === idx;
                        const isTag = st.tagIndices.includes(idx);
                        const isWritten = st.writtenIndices.includes(idx);
                        const isPaddingSlot = idx >= revSim.original.length && !isWritten;
                        return (
                          <div key={idx} className="flex flex-col items-center gap-1 min-w-[42px]">
                            <div className="h-4 flex gap-0.5 text-[9px] font-mono font-bold">
                              {isJ && <span className="px-1 rounded bg-blue-700 text-white">j</span>}
                              {isP && <span className="px-1 rounded bg-emerald-600 text-white">p</span>}
                            </div>
                            <div
                              className={`w-full py-2 rounded-md border-2 text-center font-mono text-xs font-bold transition-all ${
                                isTag
                                  ? 'bg-purple-50 border-purple-500 text-purple-900'
                                  : isP
                                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                                    : isJ
                                      ? 'bg-blue-50 border-blue-600 text-blue-900'
                                      : isWritten
                                        ? 'bg-emerald-50/50 border-emerald-300 text-emerald-900'
                                        : isPaddingSlot
                                          ? 'bg-slate-100 border-dashed border-slate-300 text-slate-400'
                                          : 'bg-white border-slate-200 text-slate-800'
                              }`}
                            >
                              {val}
                            </div>
                            <div className="text-[9.5px] font-mono text-slate-400">[{idx}]</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'word_freq' && (() => {
              const st = wordSim.steps[safeIdx];
              const chars = Array.from(wordSim.text);
              const entries = Object.entries(st.counts).sort((a, b) => b[1] - a[1]);
              const maxFreq = Math.max(...entries.map((e) => e[1]), 1);

              return (
                <div className="space-y-4">
                  {/* Sliding Character Strip */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">
                      定长切片窗口 <code className="font-mono text-blue-700">line[i : i + {wlen}]</code>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {chars.map((ch, idx) => {
                        const inSlice = st.i >= 0 && idx >= st.i && idx < st.i + wlen;
                        const isSpace = ch === ' ';
                        return (
                          <div key={idx} className="flex flex-col items-center gap-0.5">
                            <div
                              className={`w-8 h-9 rounded-md border-2 flex items-center justify-center text-sm font-semibold transition-all ${
                                inSlice
                                  ? st.skippedSpace
                                    ? 'bg-red-50 border-red-400 text-red-700'
                                    : 'bg-blue-100 border-blue-600 text-blue-900'
                                  : isSpace
                                    ? 'bg-slate-100 border-dashed border-slate-300 text-slate-400 text-[10px]'
                                    : 'bg-white border-slate-200 text-slate-800'
                              }`}
                            >
                              {isSpace ? '␣' : ch}
                            </div>
                            <span className="text-[9px] font-mono text-slate-400">{idx}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dictionary Bar Chart */}
                  <div className="bg-white rounded-lg border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">实时字典词频统计 dic</span>
                      <span className="font-mono text-slate-500">共 {entries.length} 个词</span>
                    </div>
                    {entries.length === 0 ? (
                      <div className="text-xs text-slate-400 font-mono py-2">dic = {'{}'}（点击单步前进开始统计）</div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {entries.slice(0, 9).map(([w, freq]) => (
                          <div key={w} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-800">{w}</span>
                              <span className="font-mono font-bold text-blue-700">{freq}</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  w === st.word ? 'bg-emerald-600' : 'bg-blue-600'
                                }`}
                                style={{ width: `${Math.round((freq / maxFreq) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {mode === 'mod_crypto' && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  模 256 双向可逆验证表（注意解密公式加 256 防止负数余数误差）
                </div>
                <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 px-3">明文 x</th>
                        <th className="py-2 px-3">
                          <span className="inline-flex items-center gap-1">
                            <Lock className="w-3 h-3 text-blue-700" />
                            加密 (x + k) % 256
                          </span>
                        </th>
                        <th className="py-2 px-3">
                          <span className="inline-flex items-center gap-1">
                            <Unlock className="w-3 h-3 text-emerald-700" />
                            解密 (c + 256 - k) % 256
                          </span>
                        </th>
                        <th className="py-2 px-3">校验</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {modCryptoItems.map((item) => (
                        <tr key={item.index}>
                          <td className="py-2 px-3 font-bold text-slate-900">{item.plain}</td>
                          <td className="py-2 px-3 text-blue-700">{item.encFormula}</td>
                          <td className="py-2 px-3 text-emerald-700">{item.decFormula}</td>
                          <td className="py-2 px-3 text-emerald-700 font-semibold">
                            {item.decrypted === item.plain ? '✓ 还原' : '✕ 异常'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {mode === 'pandas_chart' && (() => {
              const W = 620;
              const H = 195;
              const padL = 42;
              const padR = 24;
              const padT = 20;
              const padB = 28;
              const plotW = W - padL - padR;
              const plotH = H - padT - padB;
              const maxVal = Math.max(...airStats.monthlyValues, thresholdLine + 6, 30);
              const xOf = (mIdx: number) => padL + (mIdx / 11) * plotW;
              const yOf = (val: number) => padT + plotH - (val / maxVal) * plotH;
              const pointsStr = airStats.monthlyValues
                .map((v, idx) => `${xOf(idx)},${yOf(v)}`)
                .join(' ');

              return (
                <div className="space-y-3">
                  {/* 12-Month Line Chart */}
                  <div className="bg-white rounded-lg border border-slate-200 p-2 overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48" role="img" aria-label="12个月污染物月均浓度折线图">
                      {/* Threshold Line */}
                      <line
                        x1={padL}
                        y1={yOf(thresholdLine)}
                        x2={W - padR}
                        y2={yOf(thresholdLine)}
                        stroke="#dc2626"
                        strokeWidth="1.8"
                        strokeDasharray="5 4"
                      />
                      <text
                        x={W - padR}
                        y={yOf(thresholdLine) - 5}
                        textAnchor="end"
                        fontSize="10"
                        fontWeight="700"
                        fill="#b91c1c"
                      >
                        参考线 y = {thresholdLine.toFixed(1)}
                      </text>

                      {/* Line */}
                      <polyline
                        points={pointsStr}
                        fill="none"
                        stroke="#1d4ed8"
                        strokeWidth="2.4"
                      />

                      {/* Month Dots */}
                      {airStats.monthlyValues.map((v, idx) => {
                        const cx = xOf(idx);
                        const cy = yOf(v);
                        const above = v > thresholdLine;
                        return (
                          <g key={idx}>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={above ? 5 : 3.8}
                              fill={above ? '#dc2626' : '#1d4ed8'}
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                            <text
                              x={cx}
                              y={cy - 8}
                              textAnchor="middle"
                              fontSize="9"
                              fontFamily="monospace"
                              fontWeight={above ? '700' : '500'}
                              fill={above ? '#b91c1c' : '#475569'}
                            >
                              {v}
                            </text>
                            <text
                              x={cx}
                              y={H - 8}
                              textAnchor="middle"
                              fontSize="9.5"
                              fill="#475569"
                            >
                              {idx + 1}月
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Pandas DataFrame Boolean Filter Preview */}
                  <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700">
                      布尔筛选预览：<code className="font-mono text-blue-700">df[df['类型'] == '{pollutant}']</code>（绿色行保留，灰色行过滤）
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] font-mono">
                      {SAMPLE_DAY_CSV.map((row, idx) => {
                        const kept = row.type === pollutant;
                        return (
                          <div
                            key={idx}
                            className={`px-2 py-1 rounded border ${
                              kept
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                : 'bg-slate-50 border-slate-200 text-slate-400 line-through'
                            }`}
                          >
                            {row.type} | {city}:{row[city]}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Step Narrative */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 text-xs">
              <span className="text-slate-700 font-medium">{currentMsg}</span>
              {isSteppable && (
                <span className="font-mono text-slate-500 whitespace-nowrap">
                  步骤 {safeIdx} / {Math.max(0, totalSteps - 1)}
                </span>
              )}
            </div>
          </div>

          {/* Step Playback Bar (for steppable modes) */}
          {isSteppable && (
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
          )}
        </section>

        {/* Right: Code Sync + Live Monitor */}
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
            <div className="text-xs font-semibold text-slate-900">实时输出与统计看板</div>
            {mode === 'reverse_encrypt' && (() => {
              const st = revSim.steps[safeIdx];
              return (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-slate-500">原长 → 扩容后</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      {revSim.original.length} → {revSim.finalArray.length}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
                    <div className="text-purple-700">插入标记数</div>
                    <div className="font-mono font-bold text-base text-purple-900 mt-0.5">
                      {st.tagIndices.length} / {revSim.matchedCount}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 col-span-2">
                    <div className="text-blue-700">当前双指针位置</div>
                    <div className="font-mono font-bold text-sm text-blue-900 mt-0.5">
                      读指针 j = {st.j ?? '—'} ｜ 写指针 p = {st.p ?? '—'}
                    </div>
                  </div>
                </div>
              );
            })()}

            {mode === 'word_freq' && (
              <div className="space-y-2 text-xs">
                <div className="text-slate-500">完整分词并列排行榜（findmax 逐档输出）</div>
                {wordSim.topRankGroups.map((g) => (
                  <div
                    key={g.rank}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-slate-800">
                      第 {g.rank} 名：{g.words.join('、')}
                    </span>
                    <span className="font-mono font-bold text-blue-700 whitespace-nowrap">
                      频次 {g.freq}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {mode === 'mod_crypto' && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                当明文 <code className="font-mono">x=240, k=37</code> 时，加密得 <code className="font-mono">c=(240+37)%256=21</code>；解密若直接写 <code className="font-mono">21-37=-16</code> 易在其它语言产生负余数，因此标准写法固定加 256：<code className="font-mono">(21+256-37)%256=240</code>。
              </div>
            )}

            {mode === 'pandas_chart' && (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <div className="text-red-700">超参考线月份数</div>
                  <div className="font-mono font-bold text-lg text-red-900 mt-0.5">
                    {airStats.exceedingCount} 个月
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <div className="text-blue-700">12月年均浓度</div>
                  <div className="font-mono font-bold text-lg text-blue-900 mt-0.5">
                    {airStats.annualMean}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 col-span-2">
                  <div className="text-slate-500">超标月份明细</div>
                  <div className="font-mono font-semibold text-slate-800 mt-0.5">
                    {airStats.exceedingMonths.length > 0
                      ? airStats.exceedingMonths.map((m) => `${m}月`).join('、')
                      : '无超标月份'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
