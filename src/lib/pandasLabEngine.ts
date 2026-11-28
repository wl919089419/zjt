// Pure simulation engine for Zhejiang High School IT Pandas & Matplotlib Dynamic Laboratory.
// Decoupled from UI so every DataFrame operation, boolean mask, groupby aggregation,
// data cleaning mutation, and chart projection is deterministic and unit-tested.

export type PandasDatasetId = 'air_quality' | 'exam_scores' | 'library_logs';

export type CellValue = string | number | null; // null represents NaN

export interface DataFrameRow {
  index: number;
  cells: Record<string, CellValue>;
}

export interface DataFrameTable {
  columns: string[];
  numericColumns: string[];
  categoryColumns: string[];
  rows: DataFrameRow[];
}

export interface PandasDatasetMeta {
  id: PandasDatasetId;
  name: string;
  csvName: string;
  description: string;
  table: DataFrameTable;
}

export const PANDAS_DATASETS: Record<PandasDatasetId, PandasDatasetMeta> = {
  air_quality: {
    id: 'air_quality',
    name: '城市空气质量监测表（2023真题同源）',
    csvName: 'air_2023.csv',
    description: '记录多个城市在不同月份的 PM2.5、PM10、O3 监测浓度，适合练习布尔筛选、分组均值与超标折线图。',
    table: {
      columns: ['月份', '城市', '类型', '浓度', '达标'],
      numericColumns: ['浓度'],
      categoryColumns: ['月份', '城市', '类型', '达标'],
      rows: [
        { index: 0, cells: { 月份: '1月', 城市: '杭州', 类型: 'PM2.5', 浓度: 46, 达标: '否' } },
        { index: 1, cells: { 月份: '1月', 城市: '宁波', 类型: 'PM2.5', 浓度: 34, 达标: '是' } },
        { index: 2, cells: { 月份: '1月', 城市: '杭州', 类型: 'PM10', 浓度: 72, 达标: '否' } },
        { index: 3, cells: { 月份: '4月', 城市: '杭州', 类型: 'PM2.5', 浓度: 31, 达标: '是' } },
        { index: 4, cells: { 月份: '4月', 城市: '宁波', 类型: 'PM2.5', 浓度: 24, 达标: '是' } },
        { index: 5, cells: { 月份: '7月', 城市: '杭州', 类型: 'PM2.5', 浓度: 21, 达标: '是' } },
        { index: 6, cells: { 月份: '7月', 城市: '宁波', 类型: 'O3', 浓度: 88, 达标: '否' } },
        { index: 7, cells: { 月份: '11月', 城市: '杭州', 类型: 'PM2.5', 浓度: 40, 达标: '否' } },
      ],
    },
  },
  exam_scores: {
    id: 'exam_scores',
    name: '高三技术选考模拟成绩表',
    csvName: 'tech_scores.csv',
    description: '记录 3 个班级学生的信息技术与通用技术模拟成绩，适合练习条件筛选、总分计算与班级分组均分排行。',
    table: {
      columns: ['姓名', '班级', '信息', '通用', '选考'],
      numericColumns: ['信息', '通用'],
      categoryColumns: ['姓名', '班级', '选考'],
      rows: [
        { index: 0, cells: { 姓名: '林舟', 班级: '高三1班', 信息: 46, 通用: 44, 选考: '技术' } },
        { index: 1, cells: { 姓名: '周宁', 班级: '高三1班', 信息: 38, 通用: 42, 选考: '技术' } },
        { index: 2, cells: { 姓名: '陈默', 班级: '高三2班', 信息: 49, 通用: 45, 选考: '技术' } },
        { index: 3, cells: { 姓名: '吴桐', 班级: '高三2班', 信息: 41, 通用: 39, 选考: '技术' } },
        { index: 4, cells: { 姓名: '苏晴', 班级: '高三3班', 信息: 44, 通用: 47, 选考: '技术' } },
        { index: 5, cells: { 姓名: '陆川', 班级: '高三3班', 信息: 35, 通用: 36, 选考: '技术' } },
        { index: 6, cells: { 姓名: '沈言', 班级: '高三1班', 信息: 48, 通用: 43, 选考: '技术' } },
        { index: 7, cells: { 姓名: '许安', 班级: '高三2班', 信息: 43, 通用: 46, 选考: '技术' } },
      ],
    },
  },
  library_logs: {
    id: 'library_logs',
    name: '校园智慧图书馆借阅记录表',
    csvName: 'library.csv',
    description: '记录不同类别图书的借阅天数与借阅册次，适合练习分组求和、降序排名前 K 与可视化图表绘制。',
    table: {
      columns: ['书名', '类别', '借阅次数', '借期天数'],
      numericColumns: ['借阅次数', '借期天数'],
      categoryColumns: ['书名', '类别'],
      rows: [
        { index: 0, cells: { 书名: 'Python编程', 类别: '计算机', 借阅次数: 42, 借期天数: 14 } },
        { index: 1, cells: { 书名: '算法图解', 类别: '计算机', 借阅次数: 36, 借期天数: 12 } },
        { index: 2, cells: { 书名: '三体', 类别: '科幻', 借阅次数: 58, 借期天数: 10 } },
        { index: 3, cells: { 书名: '流浪地球', 类别: '科幻', 借阅次数: 44, 借期天数: 8 } },
        { index: 4, cells: { 书名: '数据结构', 类别: '计算机', 借阅次数: 29, 借期天数: 16 } },
        { index: 5, cells: { 书名: '乡土中国', 类别: '人文', 借阅次数: 33, 借期天数: 15 } },
        { index: 6, cells: { 书名: '红楼梦', 类别: '人文', 借阅次数: 27, 借期天数: 21 } },
      ],
    },
  },
};

export const DIRTY_CLEANING_INITIAL_TABLE: DataFrameTable = {
  columns: ['学号', '姓名', '班级', '信息', '通用'],
  numericColumns: ['信息', '通用'],
  categoryColumns: ['学号', '姓名', '班级'],
  rows: [
    { index: 0, cells: { 学号: 'S01', 姓名: '林舟', 班级: '1班', 信息: 46, 通用: 44 } },
    { index: 1, cells: { 学号: 'S02', 姓名: '周宁', 班级: '1班', 信息: null, 通用: 42 } },
    { index: 2, cells: { 学号: 'S03', 姓名: '陈默', 班级: '2班', 信息: 48, 通用: 45 } },
    { index: 3, cells: { 学号: 'S03', 姓名: '陈默', 班级: '2班', 信息: 48, 通用: 45 } }, // duplicate
    { index: 4, cells: { 学号: 'S04', 姓名: '苏晴', 班级: '2班', 信息: 42, 通用: null } },
    { index: 5, cells: { 学号: 'S05', 姓名: '陆川', 班级: '1班', 信息: 39, 通用: 41 } },
  ],
};

// ============================================================================
// 1. Structure Inspection & Slicing (df[start:end] vs df.loc[start:end])
// ============================================================================
export interface SliceCompareResult {
  ilocSliceRows: DataFrameRow[]; // df[start:end] (position slice, excludes end)
  locSliceRows: DataFrameRow[];  // df.loc[start:end] (label slice, includes end)
  ilocCode: string;
  locCode: string;
}

export function comparePandasRowSlicing(
  table: DataFrameTable,
  start: number,
  end: number
): SliceCompareResult {
  const safeStart = Math.max(0, Math.min(table.rows.length - 1, start));
  const safeEnd = Math.max(safeStart, Math.min(table.rows.length, end));
  const ilocSliceRows = table.rows.slice(safeStart, safeEnd);
  const locSliceRows = table.rows.filter((r) => r.index >= safeStart && r.index <= safeEnd);
  return {
    ilocSliceRows,
    locSliceRows,
    ilocCode: `df[${safeStart}:${safeEnd}]  # 含头不含尾，返回 ${ilocSliceRows.length} 行`,
    locCode: `df.loc[${safeStart}:${safeEnd}]  # 标签切片双闭区间，返回 ${locSliceRows.length} 行`,
  };
}

// ============================================================================
// 2. Boolean Mask Filtering (df[cond] & Compound Conditions)
// ============================================================================
export type FilterOp = '==' | '!=' | '>' | '>=' | '<' | '<=';

export interface FilterClause {
  column: string;
  op: FilterOp;
  value: string;
}

export interface BooleanFilterResult {
  masks: boolean[];
  filteredRows: DataFrameRow[];
  pythonExpr: string;
  fullCode: string;
  matchedCount: number;
  numericSummary: { column: string; mean: number | null; sum: number; max: number | null } | null;
}

function evalClause(cell: CellValue, op: FilterOp, rawValue: string): boolean {
  if (cell === null) return false;
  if (typeof cell === 'number') {
    const num = Number(rawValue);
    if (!Number.isFinite(num)) return false;
    switch (op) {
      case '==':
        return cell === num;
      case '!=':
        return cell !== num;
      case '>':
        return cell > num;
      case '>=':
        return cell >= num;
      case '<':
        return cell < num;
      case '<=':
        return cell <= num;
    }
  }
  const s = String(cell);
  switch (op) {
    case '==':
      return s === rawValue;
    case '!=':
      return s !== rawValue;
    case '>':
      return s > rawValue;
    case '>=':
      return s >= rawValue;
    case '<':
      return s < rawValue;
    case '<=':
      return s <= rawValue;
  }
}

function formatClauseExpr(table: DataFrameTable, clause: FilterClause): string {
  const isNum = table.numericColumns.includes(clause.column);
  const rhs = isNum ? clause.value : `'${clause.value}'`;
  return `df['${clause.column}'] ${clause.op} ${rhs}`;
}

export function applyBooleanFilter(
  table: DataFrameTable,
  primary: FilterClause,
  secondary?: { logic: '&' | '|'; clause: FilterClause } | null,
  summaryNumericCol?: string
): BooleanFilterResult {
  const masks = table.rows.map((row) => {
    const m1 = evalClause(row.cells[primary.column] ?? null, primary.op, primary.value);
    if (!secondary) return m1;
    const m2 = evalClause(
      row.cells[secondary.clause.column] ?? null,
      secondary.clause.op,
      secondary.clause.value
    );
    return secondary.logic === '&' ? m1 && m2 : m1 || m2;
  });

  const filteredRows = table.rows.filter((_, idx) => masks[idx]);
  const e1 = formatClauseExpr(table, primary);
  const pythonExpr = secondary
    ? `(${e1}) ${secondary.logic} (${formatClauseExpr(table, secondary.clause)})`
    : e1;

  const targetNumCol = summaryNumericCol ?? table.numericColumns[0];
  let numericSummary: BooleanFilterResult['numericSummary'] = null;
  if (targetNumCol && table.numericColumns.includes(targetNumCol)) {
    const vals = filteredRows
      .map((r) => r.cells[targetNumCol])
      .filter((v): v is number => typeof v === 'number');
    const sum = vals.reduce((acc, v) => acc + v, 0);
    numericSummary = {
      column: targetNumCol,
      sum: Number(sum.toFixed(2)),
      mean: vals.length > 0 ? Number((sum / vals.length).toFixed(2)) : null,
      max: vals.length > 0 ? Math.max(...vals) : null,
    };
  }

  const fullCode = [
    `cond = ${pythonExpr}`,
    `res = df[cond]`,
    ...(numericSummary
      ? [`avg = res['${numericSummary.column}'].mean()  # -> ${numericSummary.mean ?? 'NaN'}`]
      : []),
  ].join('\n');

  return {
    masks,
    filteredRows,
    pythonExpr,
    fullCode,
    matchedCount: filteredRows.length,
    numericSummary,
  };
}

// ============================================================================
// 3. GroupBy Split-Apply-Combine & sort_values
// ============================================================================
export type AggFunc = 'mean' | 'sum' | 'max' | 'min' | 'count';

export interface GroupBucket {
  groupKey: string;
  rowIndices: number[];
  rawValues: number[];
  aggValue: number;
  formulaText: string;
}

export interface GroupBySortResult {
  groupColumn: string;
  valueColumn: string;
  aggFunc: AggFunc;
  asIndex: boolean;
  ascending: boolean;
  topN: number;
  buckets: GroupBucket[]; // after sorting & head(topN)
  allBuckets: GroupBucket[]; // before head(topN)
  pythonCode: string;
}

export function runGroupByAndSort(
  table: DataFrameTable,
  groupColumn: string,
  valueColumn: string,
  aggFunc: AggFunc,
  asIndex: boolean,
  ascending: boolean,
  topN: number
): GroupBySortResult {
  const map = new Map<string, { rowIndices: number[]; rawValues: number[] }>();
  for (const row of table.rows) {
    const key = String(row.cells[groupColumn] ?? 'NaN');
    const raw = row.cells[valueColumn];
    if (!map.has(key)) {
      map.set(key, { rowIndices: [], rawValues: [] });
    }
    const entry = map.get(key)!;
    entry.rowIndices.push(row.index);
    if (typeof raw === 'number') {
      entry.rawValues.push(raw);
    }
  }

  const allBuckets: GroupBucket[] = Array.from(map.entries()).map(([groupKey, info]) => {
    const vals = info.rawValues;
    let aggValue = 0;
    let formulaText = '';
    if (aggFunc === 'count') {
      aggValue = vals.length;
      formulaText = `共 ${vals.length} 条非空记录`;
    } else if (vals.length === 0) {
      aggValue = 0;
      formulaText = '无数值';
    } else if (aggFunc === 'sum') {
      aggValue = Number(vals.reduce((a, b) => a + b, 0).toFixed(2));
      formulaText = `${vals.join(' + ')} = ${aggValue}`;
    } else if (aggFunc === 'mean') {
      const s = vals.reduce((a, b) => a + b, 0);
      aggValue = Number((s / vals.length).toFixed(2));
      formulaText = `(${vals.join(' + ')}) / ${vals.length} = ${aggValue}`;
    } else if (aggFunc === 'max') {
      aggValue = Math.max(...vals);
      formulaText = `max([${vals.join(', ')}]) = ${aggValue}`;
    } else {
      aggValue = Math.min(...vals);
      formulaText = `min([${vals.join(', ')}]) = ${aggValue}`;
    }
    return {
      groupKey,
      rowIndices: info.rowIndices,
      rawValues: vals,
      aggValue,
      formulaText,
    };
  });

  allBuckets.sort((a, b) =>
    ascending ? a.aggValue - b.aggValue : b.aggValue - a.aggValue
  );

  const clampedTop = Math.max(1, Math.min(allBuckets.length || 1, topN));
  const buckets = allBuckets.slice(0, clampedTop);

  const gExpr = asIndex
    ? `df.groupby('${groupColumn}')['${valueColumn}'].${aggFunc}()`
    : `df.groupby('${groupColumn}', as_index=False)['${valueColumn}'].${aggFunc}()`;
  const sortExpr = asIndex
    ? `res = g.sort_values(ascending=${ascending ? 'True' : 'False'})`
    : `res = g.sort_values(by='${valueColumn}', ascending=${ascending ? 'True' : 'False'})`;
  const headLine =
    clampedTop < allBuckets.length ? `\ntop = res.head(${clampedTop})` : '';

  const pythonCode = `g = ${gExpr}\n${sortExpr}${headLine}`;

  return {
    groupColumn,
    valueColumn,
    aggFunc,
    asIndex,
    ascending,
    topN: clampedTop,
    buckets,
    allBuckets,
    pythonCode,
  };
}

// ============================================================================
// 4. Data Cleaning (dropna, fillna, drop_duplicates, drop axis=0/1, derived col)
// ============================================================================
export type CleanAction =
  | { type: 'dropna' }
  | { type: 'fillna_zero' }
  | { type: 'fillna_mean' }
  | { type: 'drop_duplicates' }
  | { type: 'add_total_col' }
  | { type: 'drop_col'; column: string }
  | { type: 'drop_row'; index: number };

export interface CleanStepResult {
  table: DataFrameTable;
  pythonLine: string;
  explanation: string;
  highlightedCells: Array<{ rowIndex: number; column: string; tone: 'emerald' | 'blue' }>;
  removedRowIndices: number[];
}

export function applyCleanAction(
  table: DataFrameTable,
  action: CleanAction
): CleanStepResult {
  const cloneTable = (t: DataFrameTable): DataFrameTable => ({
    columns: [...t.columns],
    numericColumns: [...t.numericColumns],
    categoryColumns: [...t.categoryColumns],
    rows: t.rows.map((r) => ({ index: r.index, cells: { ...r.cells } })),
  });

  const next = cloneTable(table);
  const highlightedCells: CleanStepResult['highlightedCells'] = [];
  const removedRowIndices: number[] = [];

  switch (action.type) {
    case 'dropna': {
      const kept: DataFrameRow[] = [];
      for (const r of next.rows) {
        const hasNaN = next.columns.some((c) => r.cells[c] === null || r.cells[c] === undefined);
        if (hasNaN) removedRowIndices.push(r.index);
        else kept.push(r);
      }
      next.rows = kept;
      return {
        table: next,
        pythonLine: 'df = df.dropna()',
        explanation:
          removedRowIndices.length > 0
            ? `删除了含缺失值 NaN 的 ${removedRowIndices.length} 行（原行索引：${removedRowIndices.join(', ')}）。注意：原剩余行索引保持不变！`
            : '当前表中已无 NaN 缺失值，行数未发生变化。',
        highlightedCells,
        removedRowIndices,
      };
    }

    case 'fillna_zero': {
      for (const r of next.rows) {
        for (const c of next.columns) {
          if (r.cells[c] === null) {
            r.cells[c] = 0;
            highlightedCells.push({ rowIndex: r.index, column: c, tone: 'emerald' });
          }
        }
      }
      return {
        table: next,
        pythonLine: 'df = df.fillna(0)',
        explanation:
          highlightedCells.length > 0
            ? `将全部 ${highlightedCells.length} 处 NaN 缺失值填充为 0（保留全部数据行）。`
            : '当前表中已无 NaN 缺失值需要填充。',
        highlightedCells,
        removedRowIndices,
      };
    }

    case 'fillna_mean': {
      const filledDesc: string[] = [];
      for (const c of next.numericColumns) {
        const nums = next.rows
          .map((r) => r.cells[c])
          .filter((v): v is number => typeof v === 'number');
        const avg = nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : 0;
        let count = 0;
        for (const r of next.rows) {
          if (r.cells[c] === null) {
            r.cells[c] = avg;
            highlightedCells.push({ rowIndex: r.index, column: c, tone: 'emerald' });
            count += 1;
          }
        }
        if (count > 0) filledDesc.push(`${c}列均值=${avg}`);
      }
      return {
        table: next,
        pythonLine: "df = df.fillna(df.mean(numeric_only=True))",
        explanation:
          filledDesc.length > 0
            ? `按各数值列的列均值自动填补缺失值（${filledDesc.join('，')}），比直接填 0 更不拉低统计均分。`
            : '当前数值列已无缺失值。',
        highlightedCells,
        removedRowIndices,
      };
    }

    case 'drop_duplicates': {
      const seen = new Set<string>();
      const kept: DataFrameRow[] = [];
      for (const r of next.rows) {
        const sig = next.columns.map((c) => String(r.cells[c] ?? '__NaN__')).join('||');
        if (seen.has(sig)) {
          removedRowIndices.push(r.index);
        } else {
          seen.add(sig);
          kept.push(r);
        }
      }
      next.rows = kept;
      return {
        table: next,
        pythonLine: 'df = df.drop_duplicates()',
        explanation:
          removedRowIndices.length > 0
            ? `默认保留首次出现的记录（keep='first'），删除重复行索引：${removedRowIndices.join(', ')}。`
            : '当前表中已无完全重复的记录行。',
        highlightedCells,
        removedRowIndices,
      };
    }

    case 'add_total_col': {
      if (!next.columns.includes('信息') || !next.columns.includes('通用')) {
        return {
          table: next,
          pythonLine: "# 需要存在 '信息' 和 '通用' 两列才能相加",
          explanation: '无法计算总分：已删除参与运算的原始列，请先重置数据表。',
          highlightedCells,
          removedRowIndices,
        };
      }
      if (!next.columns.includes('总分')) {
        next.columns.push('总分');
        next.numericColumns.push('总分');
      }
      for (const r of next.rows) {
        const a = r.cells['信息'];
        const b = r.cells['通用'];
        r.cells['总分'] = typeof a === 'number' && typeof b === 'number' ? Number((a + b).toFixed(1)) : null;
        highlightedCells.push({ rowIndex: r.index, column: '总分', tone: 'blue' });
      }
      return {
        table: next,
        pythonLine: "df['总分'] = df['信息'] + df['通用']",
        explanation:
          '向量化按列相加新增「总分」列；注意：若某行「信息」或「通用」仍为 NaN，相加结果也会传播为 NaN！',
        highlightedCells,
        removedRowIndices,
      };
    }

    case 'drop_col': {
      if (next.columns.includes(action.column) && next.columns.length > 2) {
        next.columns = next.columns.filter((c) => c !== action.column);
        next.numericColumns = next.numericColumns.filter((c) => c !== action.column);
        next.categoryColumns = next.categoryColumns.filter((c) => c !== action.column);
        for (const r of next.rows) {
          delete r.cells[action.column];
        }
        return {
          table: next,
          pythonLine: `df = df.drop('${action.column}', axis=1)`,
          explanation: `指定 axis=1 表示按「列」方向删除 '${action.column}' 列（不写 axis=1 默认 axis=0 会按行索引查找并报错 KeyError）。`,
          highlightedCells,
          removedRowIndices,
        };
      }
      return {
        table: next,
        pythonLine: `# 列 '${action.column}' 不存在或表列数已最少`,
        explanation: `列 '${action.column}' 已不在当前表中。`,
        highlightedCells,
        removedRowIndices,
      };
    }

    case 'drop_row': {
      const exists = next.rows.some((r) => r.index === action.index);
      if (exists && next.rows.length > 1) {
        next.rows = next.rows.filter((r) => r.index !== action.index);
        removedRowIndices.push(action.index);
        return {
          table: next,
          pythonLine: `df = df.drop(${action.index}, axis=0)`,
          explanation: `按行索引标签删除 index=${action.index} 的整行（axis=0 可省略，为默认方向）。`,
          highlightedCells,
          removedRowIndices,
        };
      }
      return {
        table: next,
        pythonLine: `# 索引 ${action.index} 不存在`,
        explanation: `索引 ${action.index} 已被删除。`,
        highlightedCells,
        removedRowIndices,
      };
    }
  }
}

// ============================================================================
// 5. Matplotlib Chart Code Generator (Linked with GroupBy / Dataset)
// ============================================================================
export type MatplotlibChartType = 'line' | 'bar' | 'barh';

export interface MatplotlibSnippetInput {
  chartType: MatplotlibChartType;
  title: string;
  xLabel: string;
  yLabel: string;
  showThreshold: boolean;
  threshold: number;
  showLegend: boolean;
  seriesLabel: string;
}

export function buildMatplotlibCode(input: MatplotlibSnippetInput): string {
  const plotLine =
    input.chartType === 'line'
      ? `plt.plot(x, y, marker='o', label='${input.seriesLabel}')`
      : input.chartType === 'bar'
        ? `plt.bar(x, y, label='${input.seriesLabel}')`
        : `plt.barh(x, y, label='${input.seriesLabel}')`;
  const lines = [
    'import matplotlib.pyplot as plt',
    plotLine,
    ...(input.showThreshold
      ? [
          input.chartType === 'barh'
            ? `plt.axvline(x=${input.threshold}, color='red', linestyle='--')`
            : `plt.axhline(y=${input.threshold}, color='red', linestyle='--')`,
        ]
      : []),
    `plt.title('${input.title}')`,
    `plt.xlabel('${input.chartType === 'barh' ? input.yLabel : input.xLabel}')`,
    `plt.ylabel('${input.chartType === 'barh' ? input.xLabel : input.yLabel}')`,
    ...(input.showLegend ? ['plt.legend()'] : []),
    'plt.show()',
  ];
  return lines.join('\n');
}
