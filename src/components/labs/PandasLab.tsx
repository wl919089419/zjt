import { useState, useMemo, useEffect } from 'react';
import {
  Table2,
  Filter,
  BarChart3,
  Eraser,
  LineChart,
  RotateCcw,
  ArrowUpDown,
  Plus,
  Trash2,
  Sparkles,
  X,
} from 'lucide-react';
import type { LabPresetPayload } from '../../lib/examLabEngine';
import {
  PANDAS_DATASETS,
  DIRTY_CLEANING_INITIAL_TABLE,
  PandasDatasetId,
  FilterOp,
  AggFunc,
  MatplotlibChartType,
  comparePandasRowSlicing,
  applyBooleanFilter,
  runGroupByAndSort,
  applyCleanAction,
  buildMatplotlibCode,
  DataFrameTable,
  CleanAction,
} from '../../lib/pandasLabEngine';

type PandasTabId = 'structure' | 'filter' | 'groupby' | 'clean' | 'matplotlib';

const TABS: Array<{ id: PandasTabId; label: string }> = [
  { id: 'structure', label: '1. Series 与 DataFrame 结构' },
  { id: 'filter', label: '2. 布尔筛选与条件组合' },
  { id: 'groupby', label: '3. 分组聚合与排序' },
  { id: 'clean', label: '4. 数据清洗与行列增删' },
  { id: 'matplotlib', label: '5. Matplotlib 图表联动' },
];

const GROUP_TONES = [
  'bg-blue-50 border-blue-200 text-blue-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-indigo-50 border-indigo-200 text-indigo-900',
];

const MONTHLY_PM25_2021 = [
  { label: '1月', value: 46.2 },
  { label: '2月', value: 41.5 },
  { label: '3月', value: 36.8 },
  { label: '4月', value: 31.0 },
  { label: '5月', value: 27.4 },
  { label: '6月', value: 23.8 },
  { label: '7月', value: 20.5 },
  { label: '8月', value: 22.1 },
  { label: '9月', value: 26.9 },
  { label: '10月', value: 32.8 },
  { label: '11月', value: 39.4 },
  { label: '12月', value: 46.8 },
];

interface PandasLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

export function PandasLab({ examPreset, onClearPreset }: PandasLabProps = {}) {
  const [activeTab, setActiveTab] = useState<PandasTabId>('structure');
  const [datasetId, setDatasetId] = useState<PandasDatasetId>('air_quality');

  const dataset = PANDAS_DATASETS[datasetId];
  const table = dataset.table;

  // Tab 1: Structure & Slicing state
  const [selectedCol, setSelectedCol] = useState<string>(table.columns[2]);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);
  const [transposeView, setTransposeView] = useState<boolean>(false);
  const [sliceStart, setSliceStart] = useState<number>(1);
  const [sliceEnd, setSliceEnd] = useState<number>(4);

  // Tab 2: Boolean Filter state
  const [filterCol, setFilterCol] = useState<string>('类型');
  const [filterOp, setFilterOp] = useState<FilterOp>('==');
  const [filterVal, setFilterVal] = useState<string>('PM2.5');
  const [useCompound, setUseCompound] = useState<boolean>(false);
  const [compoundLogic, setCompoundLogic] = useState<'&' | '|'>('&');
  const [filterCol2, setFilterCol2] = useState<string>('浓度');
  const [filterOp2, setFilterOp2] = useState<FilterOp>('>');
  const [filterVal2, setFilterVal2] = useState<string>('30');

  // Tab 3: GroupBy & Sort state
  const [groupCol, setGroupCol] = useState<string>('城市');
  const [aggCol, setAggCol] = useState<string>('浓度');
  const [aggFunc, setAggFunc] = useState<AggFunc>('mean');
  const [asIndex, setAsIndex] = useState<boolean>(false);
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [topN, setTopN] = useState<number>(4);

  // Tab 4: Data Cleaning state
  const [cleanTable, setCleanTable] = useState<DataFrameTable>(DIRTY_CLEANING_INITIAL_TABLE);
  const [cleanLogs, setCleanLogs] = useState<Array<{ code: string; note: string }>>([]);
  const [lastHighlights, setLastHighlights] = useState<
    Array<{ rowIndex: number; column: string; tone: 'emerald' | 'blue' }>
  >([]);

  // Tab 5: Matplotlib Chart Linkage state
  const [chartSource, setChartSource] = useState<'pm25_exam' | 'groupby_live'>('pm25_exam');
  const [chartType, setChartType] = useState<MatplotlibChartType>('line');
  const [showThreshold, setShowThreshold] = useState<boolean>(true);
  const [thresholdVal, setThresholdVal] = useState<number>(34.6);
  const [showLegend, setShowLegend] = useState<boolean>(true);

  // Synchronize default column selections when switching dataset
  useEffect(() => {
    const t = PANDAS_DATASETS[datasetId].table;
    setSelectedCol(t.columns[Math.min(2, t.columns.length - 1)]);
    setSelectedRowIdx(0);
    setSliceStart(1);
    setSliceEnd(Math.min(4, t.rows.length));

    if (datasetId === 'air_quality') {
      setFilterCol('类型');
      setFilterOp('==');
      setFilterVal('PM2.5');
      setFilterCol2('浓度');
      setFilterOp2('>');
      setFilterVal2('30');
      setGroupCol('城市');
      setAggCol('浓度');
    } else if (datasetId === 'exam_scores') {
      setFilterCol('班级');
      setFilterOp('==');
      setFilterVal('高三1班');
      setFilterCol2('信息');
      setFilterOp2('>=');
      setFilterVal2('45');
      setGroupCol('班级');
      setAggCol('信息');
    } else {
      setFilterCol('类别');
      setFilterOp('==');
      setFilterVal('计算机');
      setFilterCol2('借阅次数');
      setFilterOp2('>');
      setFilterVal2('35');
      setGroupCol('类别');
      setAggCol('借阅次数');
    }
  }, [datasetId]);

  // Support exam preset loading (e.g. 2023-01-T14 Pandas air quality)
  useEffect(() => {
    if (!examPreset) return;
    setDatasetId('air_quality');
    setActiveTab('filter');
  }, [examPreset?.nonce]);

  const sliceRes = useMemo(
    () => comparePandasRowSlicing(table, sliceStart, sliceEnd),
    [table, sliceStart, sliceEnd]
  );

  const filterRes = useMemo(
    () =>
      applyBooleanFilter(
        table,
        { column: filterCol, op: filterOp, value: filterVal },
        useCompound
          ? {
              logic: compoundLogic,
              clause: { column: filterCol2, op: filterOp2, value: filterVal2 },
            }
          : null,
        table.numericColumns[0]
      ),
    [table, filterCol, filterOp, filterVal, useCompound, compoundLogic, filterCol2, filterOp2, filterVal2]
  );

  const groupRes = useMemo(
    () => runGroupByAndSort(table, groupCol, aggCol, aggFunc, asIndex, sortAsc, topN),
    [table, groupCol, aggCol, aggFunc, asIndex, sortAsc, topN]
  );

  const chartSeries = useMemo(() => {
    if (chartSource === 'pm25_exam') {
      return {
        title: '城市A 2021年各月PM2.5均值折线图（2023选考真题）',
        xLabel: '月份',
        yLabel: '浓度 (ug/m3)',
        seriesLabel: 'PM2.5月均值',
        items: MONTHLY_PM25_2021,
      };
    }
    return {
      title: `${dataset.name} · 按${groupCol}分组${aggCol}(${aggFunc})`,
      xLabel: groupCol,
      yLabel: `${aggCol} (${aggFunc})`,
      seriesLabel: `${aggCol}_${aggFunc}`,
      items: groupRes.buckets.map((b) => ({ label: b.groupKey, value: b.aggValue })),
    };
  }, [chartSource, dataset.name, groupCol, aggCol, aggFunc, groupRes.buckets]);

  const chartCode = useMemo(
    () =>
      buildMatplotlibCode({
        chartType,
        title: chartSeries.title,
        xLabel: chartSeries.xLabel,
        yLabel: chartSeries.yLabel,
        showThreshold,
        threshold: thresholdVal,
        showLegend,
        seriesLabel: chartSeries.seriesLabel,
      }),
    [chartType, chartSeries, showThreshold, thresholdVal, showLegend]
  );

  const runClean = (action: CleanAction) => {
    const res = applyCleanAction(cleanTable, action);
    setCleanTable(res.table);
    setLastHighlights(res.highlightedCells);
    setCleanLogs((prev) => [{ code: res.pythonLine, note: res.explanation }, ...prev].slice(0, 6));
  };

  const resetClean = () => {
    setCleanTable(DIRTY_CLEANING_INITIAL_TABLE);
    setLastHighlights([]);
    setCleanLogs([]);
  };

  const uniqueValuesForCol = (col: string): string[] => {
    const set = new Set<string>();
    for (const r of table.rows) {
      const v = r.cells[col];
      if (v !== null && v !== undefined) set.add(String(v));
    }
    return Array.from(set);
  };

  return (
    <div className="space-y-5">
      {examPreset && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-blue-900">
            <Sparkles className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              已载入高考真题参数：<strong>{examPreset.yearExam} {examPreset.questionNo}</strong>（{examPreset.questionTitle}）
            </span>
          </div>
          {onClearPreset && (
            <button
              type="button"
              onClick={onClearPreset}
              className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium"
            >
              <X className="w-3.5 h-3.5" />
              清除联动标记
            </button>
          )}
        </div>
      )}

      {/* Top Sub-module Switcher + Dataset Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            className="flex flex-nowrap md:flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Pandas 动态实验子专题"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-white text-blue-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab !== 'clean' && (
            <div className="flex items-center gap-2 text-xs w-full lg:w-auto min-w-0">
              <span className="text-slate-500 whitespace-nowrap shrink-0">示例 CSV：</span>
              <select
                aria-label="选择 Pandas 示例数据集"
                value={datasetId}
                onChange={(e) => setDatasetId(e.target.value as PandasDatasetId)}
                className="min-w-0 flex-1 lg:flex-initial max-w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:border-blue-500 truncate"
              >
                {Object.values(PANDAS_DATASETS).map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.csvName} · {ds.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: Series & DataFrame Structure + Row Slicing Compare             */}
      {/* ===================================================================== */}
      {activeTab === 'structure' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Table2 className="w-4 h-4 text-blue-700" />
                  DataFrame 表格解剖台（点击列标题选列 · 点击单元格定位 df.at）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{dataset.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setTransposeView((v) => !v)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  transposeView
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                }`}
              >
                {transposeView ? '已转置 df.T (点击还原)' : '切换转置 df.T'}
              </button>
            </div>

            <div className="p-3.5 sm:p-6 blueprint-grid space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-700">
                    df = pd.read_csv(&apos;{dataset.csvName}&apos;)
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    shape = ({transposeView ? table.columns.length : table.rows.length},{' '}
                    {transposeView ? table.rows.length : table.columns.length})
                  </span>
                </div>

                <div className="overflow-x-auto">
                  {!transposeView ? (
                    <table className="min-w-full text-xs border-collapse tabular-nums">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="px-3 py-2 text-left font-mono font-semibold border-b border-r border-slate-200 text-slate-500">
                            index
                          </th>
                          {table.columns.map((col) => {
                            const isColActive = col === selectedCol;
                            return (
                              <th
                                key={col}
                                className={`p-0 border-b border-r last:border-r-0 border-slate-200 ${
                                  isColActive ? 'bg-blue-100/80' : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedCol(col)}
                                  className={`w-full px-3 py-2 text-left font-semibold whitespace-nowrap ${
                                    isColActive ? 'text-blue-900' : 'text-slate-700 hover:bg-slate-200/60'
                                  }`}
                                >
                                  {col}
                                </button>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono">
                        {table.rows.map((row) => {
                          const isRowActive = row.index === selectedRowIdx;
                          return (
                            <tr key={row.index} className={isRowActive ? 'bg-amber-50/40' : 'bg-white'}>
                              <td className="px-3 py-2 font-bold text-slate-500 bg-slate-50 border-r border-slate-200">
                                {row.index}
                              </td>
                              {table.columns.map((col) => {
                                const isCell = isRowActive && col === selectedCol;
                                const isCol = col === selectedCol;
                                return (
                                  <td
                                    key={col}
                                    className={`p-0 border-r last:border-r-0 border-slate-200 ${
                                      isCell
                                        ? 'bg-blue-700 text-white font-bold'
                                        : isCol
                                          ? 'bg-blue-50/70 text-blue-950'
                                          : 'text-slate-700'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedRowIdx(row.index);
                                        setSelectedCol(col);
                                      }}
                                      className="w-full px-3 py-2 text-left whitespace-nowrap"
                                    >
                                      {String(row.cells[col] ?? 'NaN')}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <table className="min-w-full text-xs border-collapse tabular-nums font-mono">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="px-3 py-2 text-left border-b border-r border-slate-200">
                            原列名 \ 原索引
                          </th>
                          {table.rows.map((r) => (
                            <th
                              key={r.index}
                              className="px-3 py-2 text-left border-b border-r last:border-r-0 border-slate-200"
                            >
                              {r.index}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {table.columns.map((col) => (
                          <tr key={col} className="bg-white">
                            <td className="px-3 py-2 font-semibold bg-slate-50 border-r border-slate-200 whitespace-nowrap">
                              {col}
                            </td>
                            {table.rows.map((r) => (
                              <td
                                key={r.index}
                                className="px-3 py-2 border-r last:border-r-0 border-slate-200 whitespace-nowrap"
                              >
                                {String(r.cells[col] ?? 'NaN')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Row Slicing Comparison: df[start:end] vs df.loc[start:end] */}
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-900">
                    选考高频易错对比：位置切片 df[start:end] vs 标签切片 df.loc[start:end]
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 font-mono">
                      <span>start={sliceStart}</span>
                      <input
                        type="range"
                        min={0}
                        max={table.rows.length - 2}
                        value={sliceStart}
                        onChange={(e) => {
                          const s = Number(e.target.value);
                          setSliceStart(s);
                          if (sliceEnd <= s) setSliceEnd(Math.min(table.rows.length - 1, s + 1));
                        }}
                        className="w-20 accent-blue-700"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-mono">
                      <span>end={sliceEnd}</span>
                      <input
                        type="range"
                        min={sliceStart + 1}
                        max={table.rows.length - 1}
                        value={sliceEnd}
                        onChange={(e) => setSliceEnd(Number(e.target.value))}
                        className="w-20 accent-blue-700"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-mono font-semibold text-blue-800">{sliceRes.ilocCode}</div>
                    <div className="text-slate-600 font-mono">
                      选中行索引：[{sliceRes.ilocSliceRows.map((r) => r.index).join(', ')}]
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1.5">
                    <div className="font-mono font-semibold text-amber-900">{sliceRes.locCode}</div>
                    <div className="text-amber-800 font-mono">
                      选中行索引：[{sliceRes.locSliceRows.map((r) => r.index).join(', ')}]
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Inspector Deck */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5">
              <div className="text-sm font-semibold text-slate-900">
                实时属性与对象类型透视
              </div>
              <pre
                className="p-3.5 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto"
                style={{ fontVariantLigatures: 'none' }}
              >
                <code>
                  {`# 1. 取单列 -> Series（带行索引的一维序列）
s = df['${selectedCol}']
# type(s) == Series, len == ${table.rows.length}

# 2. 取多列 -> DataFrame（二维表）
sub = df[['${table.columns[0]}', '${selectedCol}']]

# 3. 精确定位单元格标量值
val = df.at[${selectedRowIdx}, '${selectedCol}']
# -> ${JSON.stringify(table.rows[selectedRowIdx]?.cells[selectedCol])}

# 4. 常用结构属性
df.columns  # ${JSON.stringify(table.columns)}
df.index    # RangeIndex(0, ${table.rows.length})`}
                </code>
              </pre>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  当前选中列 Series 预览：df[&apos;{selectedCol}&apos;]
                </div>
                <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 font-mono text-xs bg-slate-50/60">
                  {table.rows.slice(0, 5).map((r) => (
                    <div
                      key={r.index}
                      className={`px-3 py-1.5 flex items-center justify-between ${
                        r.index === selectedRowIdx ? 'bg-blue-50 text-blue-900 font-bold' : 'text-slate-700'
                      }`}
                    >
                      <span className="text-slate-400">index {r.index}</span>
                      <span>{String(r.cells[selectedCol])}</span>
                    </div>
                  ))}
                  {table.rows.length > 5 && (
                    <div className="px-3 py-1 text-[11px] text-slate-400 text-center">
                      ... 共 {table.rows.length} 项（Name: {selectedCol}）
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: Boolean Mask Filtering (df[cond] & Compound & / |)             */}
      {/* ===================================================================== */}
      {activeTab === 'filter' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-blue-700" />
                布尔条件筛选器（实时观察逐行 True / False 掩码生成）
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCompound}
                  onChange={(e) => setUseCompound(e.target.checked)}
                  className="rounded accent-blue-700"
                />
                启用复合条件（&amp; / |）
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600">条件 1：</span>
              <select
                aria-label="条件1列名"
                value={filterCol}
                onChange={(e) => {
                  const col = e.target.value;
                  setFilterCol(col);
                  const vals = uniqueValuesForCol(col);
                  if (vals[0]) setFilterVal(vals[0]);
                }}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
              >
                {table.columns.map((c) => (
                  <option key={c} value={c}>
                    df[&apos;{c}&apos;]
                  </option>
                ))}
              </select>
              <select
                aria-label="条件1运算符"
                value={filterOp}
                onChange={(e) => setFilterOp(e.target.value as FilterOp)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
              >
                {(['==', '!=', '>', '>=', '<', '<='] as FilterOp[]).map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
              {table.numericColumns.includes(filterCol) ? (
                <input
                  type="number"
                  aria-label="条件1数值"
                  value={filterVal}
                  onChange={(e) => setFilterVal(e.target.value)}
                  className="w-24 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                />
              ) : (
                <select
                  aria-label="条件1取值"
                  value={filterVal}
                  onChange={(e) => setFilterVal(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                >
                  {uniqueValuesForCol(filterCol).map((v) => (
                    <option key={v} value={v}>
                      &apos;{v}&apos;
                    </option>
                  ))}
                </select>
              )}

              {useCompound && (
                <>
                  <select
                    aria-label="逻辑连接符"
                    value={compoundLogic}
                    onChange={(e) => setCompoundLogic(e.target.value as '&' | '|')}
                    className="px-2.5 py-1.5 bg-indigo-50 border border-indigo-300 text-indigo-800 font-bold rounded-lg font-mono"
                  >
                    <option value="&">&amp; (且)</option>
                    <option value="|">| (或)</option>
                  </select>
                  <select
                    aria-label="条件2列名"
                    value={filterCol2}
                    onChange={(e) => {
                      const col = e.target.value;
                      setFilterCol2(col);
                      const vals = uniqueValuesForCol(col);
                      if (vals[0]) setFilterVal2(vals[0]);
                    }}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                  >
                    {table.columns.map((c) => (
                      <option key={c} value={c}>
                        df[&apos;{c}&apos;]
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="条件2运算符"
                    value={filterOp2}
                    onChange={(e) => setFilterOp2(e.target.value as FilterOp)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                  >
                    {(['==', '!=', '>', '>=', '<', '<='] as FilterOp[]).map((op) => (
                      <option key={op} value={op}>
                        {op}
                      </option>
                    ))}
                  </select>
                  {table.numericColumns.includes(filterCol2) ? (
                    <input
                      type="number"
                      aria-label="条件2数值"
                      value={filterVal2}
                      onChange={(e) => setFilterVal2(e.target.value)}
                      className="w-24 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                    />
                  ) : (
                    <select
                      aria-label="条件2取值"
                      value={filterVal2}
                      onChange={(e) => setFilterVal2(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                    >
                      {uniqueValuesForCol(filterCol2).map((v) => (
                        <option key={v} value={v}>
                          &apos;{v}&apos;
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}
            </div>

            <pre
              className="p-3 rounded-lg bg-slate-900 text-sky-300 text-xs font-mono leading-relaxed overflow-x-auto"
              style={{ fontVariantLigatures: 'none' }}
            >
              <code>{filterRes.fullCode}</code>
            </pre>

            {useCompound && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>浙江选考必背陷阱：</strong>Pandas 多条件筛选必须使用位运算符{' '}
                <code className="font-mono font-bold">&amp;</code>（与）/<code className="font-mono font-bold">|</code>（或），且每个子条件必须加小括号 <code className="font-mono">(cond1) &amp; (cond2)</code>，绝不可写成 <code className="font-mono">and / or</code>！
              </div>
            )}
          </div>

          {/* 2-Stage Pipeline: Original + Mask -> Filtered DataFrame */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                步骤 1：逐行计算布尔掩码 Series（True 保留 / False 丢弃）
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-2.5 py-2 text-left border-b border-r border-slate-200">idx</th>
                      {table.columns.map((c) => (
                        <th key={c} className="px-2.5 py-2 text-left border-b border-r border-slate-200 whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                      <th className="px-2.5 py-2 text-left border-b border-slate-200 bg-indigo-50 text-indigo-800 whitespace-nowrap">
                        掩码 cond
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {table.rows.map((r, idx) => {
                      const pass = filterRes.masks[idx];
                      return (
                        <tr
                          key={r.index}
                          className={pass ? 'bg-emerald-50/50' : 'bg-slate-50/40 text-slate-400'}
                        >
                          <td className="px-2.5 py-1.5 border-r border-slate-200 font-bold">{r.index}</td>
                          {table.columns.map((c) => (
                            <td key={c} className="px-2.5 py-1.5 border-r border-slate-200 whitespace-nowrap">
                              {String(r.cells[c])}
                            </td>
                          ))}
                          <td
                            className={`px-2.5 py-1.5 font-bold whitespace-nowrap ${
                              pass ? 'text-emerald-700 bg-emerald-100/60' : 'text-slate-400'
                            }`}
                          >
                            {pass ? 'True ✓' : 'False ×'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-900">
                  步骤 2：筛选结果 res（共 {filterRes.matchedCount} 行）
                </span>
                {filterRes.numericSummary && (
                  <span className="font-mono font-bold text-emerald-800">
                    {filterRes.numericSummary.column}均值 = {filterRes.numericSummary.mean ?? 'NaN'}
                  </span>
                )}
              </div>
              {filterRes.filteredRows.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  当前条件未命中任何行（返回空 DataFrame，len(res) == 0）。
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs border-collapse font-mono tabular-nums">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="px-2.5 py-2 text-left border-b border-r border-slate-200 text-blue-700">
                          原 idx
                        </th>
                        {table.columns.map((c) => (
                          <th key={c} className="px-2.5 py-2 text-left border-b border-r last:border-r-0 border-slate-200 whitespace-nowrap">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filterRes.filteredRows.map((r) => (
                        <tr key={r.index}>
                          <td className="px-2.5 py-1.5 border-r border-slate-200 font-bold text-blue-700 bg-blue-50/40">
                            {r.index}
                          </td>
                          {table.columns.map((c) => (
                            <td key={c} className="px-2.5 py-1.5 border-r last:border-r-0 border-slate-200 whitespace-nowrap">
                              {String(r.cells[c])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                注意左侧蓝字：筛选后的 DataFrame <strong>保留原始行索引</strong>（不自动重置为 0,1,2...）。
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: GroupBy Split-Apply-Combine & sort_values                      */}
      {/* ===================================================================== */}
      {activeTab === 'groupby' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-700" />
                groupby 分组聚合（Split 拆桶 → Apply 计算 → Combine 排序合并）
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setAsIndex((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border font-mono ${
                    asIndex
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-blue-50 text-blue-800 border-blue-200'
                  }`}
                >
                  as_index={asIndex ? 'True' : 'False'}
                </button>
                <button
                  type="button"
                  onClick={() => setSortAsc((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-blue-400 font-mono text-slate-700"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  ascending={sortAsc ? 'True (升序)' : 'False (降序)'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-600 font-medium">分组列：</span>
                <select
                  aria-label="分组列"
                  value={groupCol}
                  onChange={(e) => setGroupCol(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                >
                  {table.categoryColumns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-600 font-medium">统计数值列：</span>
                <select
                  aria-label="聚合数值列"
                  value={aggCol}
                  onChange={(e) => setAggCol(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                >
                  {table.numericColumns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['mean', 'sum', 'max', 'min', 'count'] as AggFunc[]).map((fn) => (
                  <button
                    key={fn}
                    type="button"
                    onClick={() => setAggFunc(fn)}
                    className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                      aggFunc === fn
                        ? 'bg-white text-blue-700 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    .{fn}()
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 font-mono">
                <span className="text-slate-600 font-sans">head(n):</span>
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, groupRes.allBuckets.length)}
                  value={Math.min(topN, Math.max(1, groupRes.allBuckets.length))}
                  onChange={(e) => setTopN(Number(e.target.value))}
                  className="w-20 accent-blue-700"
                />
                <span className="font-bold text-blue-700">{groupRes.topN}</span>
              </label>
            </div>

            <pre
              className="p-3 rounded-lg bg-slate-900 text-emerald-300 text-xs font-mono leading-relaxed overflow-x-auto"
              style={{ fontVariantLigatures: 'none' }}
            >
              <code>{groupRes.pythonCode}</code>
            </pre>
          </div>

          {/* Split -> Apply -> Combine Visual Pipeline */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-900">
                Split（按「{groupCol}」拆分） &amp; Apply（每组执行 .{aggFunc}()）
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {groupRes.allBuckets.map((b, idx) => (
                  <div
                    key={b.groupKey}
                    className={`p-3 rounded-xl border space-y-1.5 ${
                      GROUP_TONES[idx % GROUP_TONES.length]
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>分组：{b.groupKey}</span>
                      <span className="font-mono">行索引 [{b.rowIndices.join(', ')}]</span>
                    </div>
                    <div className="text-[11px] font-mono opacity-85">
                      {aggCol} 原值：[{b.rawValues.join(', ')}]
                    </div>
                    <div className="pt-1 border-t border-current/15 text-xs font-mono font-bold">
                      {aggFunc} → {b.formulaText}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-900">
                Combine（排序合并后输出 · {asIndex ? '分组列成为 Index' : '保留普通列 0,1,2...'}）
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      {!asIndex && <th className="px-3 py-2 text-left border-b border-r border-slate-200">idx</th>}
                      <th className="px-3 py-2 text-left border-b border-r border-slate-200">
                        {groupCol} {asIndex ? '(index)' : ''}
                      </th>
                      <th className="px-3 py-2 text-left border-b border-slate-200">
                        {aggCol} ({aggFunc})
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {groupRes.buckets.map((b, rIdx) => {
                      const maxVal = Math.max(...groupRes.buckets.map((x) => x.aggValue), 1);
                      const pct = Math.max(8, Math.round((b.aggValue / maxVal) * 100));
                      return (
                        <tr key={b.groupKey}>
                          {!asIndex && (
                            <td className="px-3 py-2 border-r border-slate-200 text-slate-400">{rIdx}</td>
                          )}
                          <td className="px-3 py-2 border-r border-slate-200 font-semibold text-slate-800">
                            {b.groupKey}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-600 rounded-full transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-bold text-blue-800 w-12 text-right">{b.aggValue}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: Data Cleaning (dropna, fillna, drop_duplicates, drop axis=0/1) */}
      {/* ===================================================================== */}
      {activeTab === 'clean' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Eraser className="w-4 h-4 text-blue-700" />
                  脏数据清洗演练场（含 NaN 缺失值与重复记录 S03）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  点击下方清洗指令，直观对比 dropna / fillna / drop_duplicates 与 axis=0/1 删除效果
                </p>
              </div>
              <button
                type="button"
                onClick={resetClean}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重置脏数据
              </button>
            </div>

            <div className="p-3.5 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => runClean({ type: 'dropna' })}
                  className="px-3 py-1.5 text-xs font-mono font-medium bg-red-50 text-red-800 border border-red-200 hover:bg-red-100 rounded-lg"
                >
                  df.dropna() 删除缺失行
                </button>
                <button
                  type="button"
                  onClick={() => runClean({ type: 'fillna_zero' })}
                  className="px-3 py-1.5 text-xs font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
                >
                  df.fillna(0) 填 0
                </button>
                <button
                  type="button"
                  onClick={() => runClean({ type: 'fillna_mean' })}
                  className="px-3 py-1.5 text-xs font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
                >
                  df.fillna(均值) 填列均值
                </button>
                <button
                  type="button"
                  onClick={() => runClean({ type: 'drop_duplicates' })}
                  className="px-3 py-1.5 text-xs font-mono font-medium bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 rounded-lg"
                >
                  df.drop_duplicates() 去重
                </button>
                <button
                  type="button"
                  onClick={() => runClean({ type: 'add_total_col' })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-medium bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  新增「总分」列
                </button>
                <button
                  type="button"
                  onClick={() => runClean({ type: 'drop_col', column: '班级' })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-medium bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  drop(&apos;班级&apos;, axis=1)
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-3 py-2 text-left border-b border-r border-slate-200">index</th>
                      {cleanTable.columns.map((c) => (
                        <th key={c} className="px-3 py-2 text-left border-b border-r border-slate-200 whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-left border-b border-slate-200 whitespace-nowrap">
                        按行删 (axis=0)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {cleanTable.rows.map((r) => (
                      <tr key={r.index}>
                        <td className="px-3 py-2 border-r border-slate-200 font-bold text-slate-500 bg-slate-50">
                          {r.index}
                        </td>
                        {cleanTable.columns.map((c) => {
                          const v = r.cells[c];
                          const isNaNCell = v === null || v === undefined;
                          const hl = lastHighlights.find((h) => h.rowIndex === r.index && h.column === c);
                          return (
                            <td
                              key={c}
                              className={`px-3 py-2 border-r border-slate-200 whitespace-nowrap ${
                                isNaNCell
                                  ? 'bg-red-50 text-red-700 font-bold'
                                  : hl?.tone === 'emerald'
                                    ? 'bg-emerald-50 text-emerald-800 font-bold'
                                    : hl?.tone === 'blue'
                                      ? 'bg-blue-50 text-blue-800 font-bold'
                                      : 'text-slate-700'
                              }`}
                            >
                              {isNaNCell ? 'NaN' : String(v)}
                            </td>
                          );
                        })}
                        <td className="px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() => runClean({ type: 'drop_row', index: r.index })}
                            className="text-[11px] text-red-600 hover:text-red-800 underline whitespace-nowrap"
                          >
                            drop({r.index})
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="text-sm font-semibold text-slate-900">清洗流水线代码记录</div>
            {cleanLogs.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                当前为初始脏数据表（含 2 处 <code className="font-mono text-red-700">NaN</code> 与 1 条重复行 index=3）。点击左侧按钮即可看到每一步对应的 Pandas 代码与原理解析。
              </p>
            ) : (
              <div className="space-y-2.5">
                {cleanLogs.map((log, i) => (
                  <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-xs font-mono font-bold text-blue-800">{log.code}</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{log.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: Matplotlib Linked Visualization (plot / bar / barh)            */}
      {/* ===================================================================== */}
      {activeTab === 'matplotlib' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 flex items-center gap-2">
                <LineChart className="w-4 h-4 text-blue-700" />
                Matplotlib 图表联动实验室（plot / bar / barh）
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setChartSource('pm25_exam');
                    setThresholdVal(34.6);
                  }}
                  className={`px-2.5 py-1 rounded-lg border ${
                    chartSource === 'pm25_exam'
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  2023真题 PM2.5 月均
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChartSource('groupby_live');
                    const avg =
                      groupRes.buckets.reduce((s, b) => s + b.aggValue, 0) /
                      Math.max(1, groupRes.buckets.length);
                    setThresholdVal(Number(avg.toFixed(1)));
                  }}
                  className={`px-2.5 py-1 rounded-lg border ${
                    chartSource === 'groupby_live'
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  实时联动 Tab3 分组结果
                </button>
              </div>
            </div>

            <div className="p-3.5 sm:p-6 blueprint-grid space-y-4">
              {/* Controls */}
              <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      ['line', 'plt.plot 折线图'],
                      ['bar', 'plt.bar 柱形图'],
                      ['barh', 'plt.barh 条形图'],
                    ] as const
                  ).map(([t, label]) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setChartType(t)}
                      className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap ${
                        chartType === t
                          ? 'bg-white text-blue-700 font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showThreshold}
                      onChange={(e) => setShowThreshold(e.target.checked)}
                      className="accent-red-600"
                    />
                    <span>参考线 ({thresholdVal})</span>
                  </label>
                  {showThreshold && (
                    <input
                      type="range"
                      aria-label="参考阈值线"
                      min={10}
                      max={Math.max(60, Math.ceil(Math.max(...chartSeries.items.map((i) => i.value)) * 1.1))}
                      step={0.2}
                      value={thresholdVal}
                      onChange={(e) => setThresholdVal(Number(e.target.value))}
                      className="w-24 accent-red-600"
                    />
                  )}
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showLegend}
                      onChange={(e) => setShowLegend(e.target.checked)}
                      className="accent-blue-700"
                    />
                    <span>图例 legend()</span>
                  </label>
                </div>
              </div>

              {/* SVG Chart Canvas */}
              <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 overflow-x-auto">
                {(() => {
                  const items = chartSeries.items;
                  const maxVal = Math.max(...items.map((i) => i.value), thresholdVal, 10) * 1.15;
                  const W = 540;
                  const H = 272;
                  const padL = chartType === 'barh' ? 76 : 48;
                  const padR = 24;
                  const padT = 46;
                  const padB = 36;
                  const plotW = W - padL - padR;
                  const plotH = H - padT - padB;
                  const exceedCount = items.filter((i) => i.value > thresholdVal).length;

                  return (
                    <div className="space-y-2">
                      <svg
                        viewBox={`0 0 ${W} ${H}`}
                        className="w-full max-w-[560px] mx-auto h-auto block"
                        role="img"
                        aria-label={chartSeries.title}
                      >
                        <text
                          x={W / 2}
                          y={16}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="700"
                          fill="#0f172a"
                        >
                          {chartSeries.title}
                        </text>

                        {/* Axes */}
                        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1.4" />
                        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1.4" />

                        {chartType !== 'barh' ? (
                          <>
                            {/* Y grid */}
                            {[0.25, 0.5, 0.75, 1].map((t) => {
                              const y = padT + plotH * (1 - t);
                              const v = (maxVal * t).toFixed(0);
                              return (
                                <g key={t}>
                                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                                  <text x={padL - 6} y={y + 3.5} textAnchor="end" fontSize="9.5" fill="#64748b" fontFamily="monospace">
                                    {v}
                                  </text>
                                </g>
                              );
                            })}

                            {showThreshold && (
                              <g>
                                <line
                                  x1={padL}
                                  y1={padT + plotH * (1 - thresholdVal / maxVal)}
                                  x2={W - padR}
                                  y2={padT + plotH * (1 - thresholdVal / maxVal)}
                                  stroke="#dc2626"
                                  strokeWidth="1.5"
                                  strokeDasharray="5 4"
                                />
                                <text
                                  x={W - padR - 4}
                                  y={padT + plotH * (1 - thresholdVal / maxVal) - 5}
                                  textAnchor="end"
                                  fontSize="10"
                                  fontWeight="700"
                                  fill="#dc2626"
                                >
                                  y = {thresholdVal}
                                </text>
                              </g>
                            )}

                            {chartType === 'line' && (
                              <>
                                <polyline
                                  points={items
                                    .map((it, idx) => {
                                      const cx =
                                        items.length <= 1
                                          ? padL + plotW / 2
                                          : padL + (idx / (items.length - 1)) * plotW;
                                      const cy = padT + plotH * (1 - it.value / maxVal);
                                      return `${cx},${cy}`;
                                    })
                                    .join(' ')}
                                  fill="none"
                                  stroke="#1d4ed8"
                                  strokeWidth="2.2"
                                />
                                {items.map((it, idx) => {
                                  const cx =
                                    items.length <= 1
                                      ? padL + plotW / 2
                                      : padL + (idx / (items.length - 1)) * plotW;
                                  const cy = padT + plotH * (1 - it.value / maxVal);
                                  const over = showThreshold && it.value > thresholdVal;
                                  return (
                                    <g key={idx}>
                                      <circle cx={cx} cy={cy} r="4" fill={over ? '#dc2626' : '#1d4ed8'} stroke="#fff" strokeWidth="1.4" />
                                      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="9" fontWeight="600" fill={over ? '#b91c1c' : '#1e3a8a'} fontFamily="monospace">
                                        {it.value}
                                      </text>
                                      <text x={cx} y={H - padB + 16} textAnchor="middle" fontSize="9.5" fill="#475569">
                                        {it.label}
                                      </text>
                                    </g>
                                  );
                                })}
                              </>
                            )}

                            {chartType === 'bar' &&
                              items.map((it, idx) => {
                                const step = plotW / Math.max(1, items.length);
                                const bw = Math.min(38, step * 0.62);
                                const x = padL + idx * step + (step - bw) / 2;
                                const bh = (it.value / maxVal) * plotH;
                                const y = padT + plotH - bh;
                                const over = showThreshold && it.value > thresholdVal;
                                return (
                                  <g key={idx}>
                                    <rect x={x} y={y} width={bw} height={bh} rx="3" fill={over ? '#ef4444' : '#2563eb'} />
                                    <text x={x + bw / 2} y={y - 5} textAnchor="middle" fontSize="9" fontWeight="600" fill={over ? '#b91c1c' : '#1e3a8a'} fontFamily="monospace">
                                      {it.value}
                                    </text>
                                    <text x={x + bw / 2} y={H - padB + 16} textAnchor="middle" fontSize="9.5" fill="#475569">
                                      {it.label}
                                    </text>
                                  </g>
                                );
                              })}
                          </>
                        ) : (
                          <>
                            {/* Horizontal barh */}
                            {showThreshold && (
                              <g>
                                <line
                                  x1={padL + (thresholdVal / maxVal) * plotW}
                                  y1={padT}
                                  x2={padL + (thresholdVal / maxVal) * plotW}
                                  y2={H - padB}
                                  stroke="#dc2626"
                                  strokeWidth="1.5"
                                  strokeDasharray="5 4"
                                />
                              </g>
                            )}
                            {items.map((it, idx) => {
                              const step = plotH / Math.max(1, items.length);
                              const bh = Math.min(24, step * 0.66);
                              const y = padT + idx * step + (step - bh) / 2;
                              const bw = (it.value / maxVal) * plotW;
                              const over = showThreshold && it.value > thresholdVal;
                              return (
                                <g key={idx}>
                                  <rect x={padL} y={y} width={bw} height={bh} rx="3" fill={over ? '#ef4444' : '#2563eb'} />
                                  <text x={padL - 6} y={y + bh / 2 + 3.5} textAnchor="end" fontSize="9.5" fill="#475569">
                                    {it.label}
                                  </text>
                                  <text x={padL + bw + 5} y={y + bh / 2 + 3.5} fontSize="9" fontWeight="600" fill={over ? '#b91c1c' : '#1e3a8a'} fontFamily="monospace">
                                    {it.value}
                                  </text>
                                </g>
                              );
                            })}
                          </>
                        )}

                        {showLegend && (
                          <g transform={`translate(${W - padR - 112}, 22)`}>
                            <rect width="108" height="19" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
                            <rect x="7" y="6.5" width="12" height="6" rx="2" fill="#2563eb" />
                            <text x="24" y="13" fontSize="9.5" fill="#334155">
                              {chartSeries.seriesLabel}
                            </text>
                          </g>
                        )}
                      </svg>

                      {showThreshold && (
                        <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                          <span>
                            高于参考线（<code className="font-mono text-red-700 font-bold">{thresholdVal}</code>）的红色超标点：
                            <strong className="font-mono text-red-700 ml-1">{exceedCount}</strong> / {items.length} 项
                          </span>
                          <span className="text-[11px] text-slate-400">
                            对应函数：plt.{chartType === 'line' ? 'plot' : chartType}()
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="text-sm font-semibold text-slate-900">实时同步 Matplotlib 绘图代码</div>
            <pre
              className="p-3.5 rounded-lg bg-slate-900 text-sky-300 text-xs font-mono leading-relaxed overflow-x-auto"
              style={{ fontVariantLigatures: 'none' }}
            >
              <code>{chartCode}</code>
            </pre>
            <div className="text-xs text-slate-600 leading-relaxed space-y-1.5">
              <p>
                <strong>选考常考区分：</strong>
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <code className="font-mono">plt.plot(x, y)</code> 适合展现时间趋势（如各月 PM2.5 变化）。
                </li>
                <li>
                  <code className="font-mono">plt.bar(x, y)</code> 适合对比各类别大小；<code className="font-mono">plt.barh(x, y)</code> 为水平条形图（注意 x/y 轴标签互换）。
                </li>
                <li>
                  <code className="font-mono">plt.legend()</code> 需配合绘图函数中的 <code className="font-mono">label=...</code> 参数才会显示图例。
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
