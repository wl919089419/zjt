// Pure simulation engines for Python Syntax & Core Data Structures Lab (浙江高中信息技术 Python 核心专题)

// ============================================================================
// 1. Exact Python Slicing Visualizer (s[start:end:step])
// ============================================================================

export interface PythonSliceResult {
  expression: string;
  indices: number[];
  selectedItems: string[];
  resultDisplay: string;
  direction: 'forward' | 'backward' | 'invalid';
  explanation: string;
  error?: string;
}

export function evaluatePythonSlice(
  items: string[],
  start: number | null,
  end: number | null,
  step: number,
  isString = true
): PythonSliceResult {
  const startStr = start === null ? '' : String(start);
  const endStr = end === null ? '' : String(end);
  const stepStr = step === 1 ? '' : `:${step}`;
  const varName = isString ? 's' : 'lst';
  const expression = `${varName}[${startStr}:${endStr}${stepStr}]`;

  if (step === 0) {
    return {
      expression: `${varName}[${startStr}:${endStr}:0]`,
      indices: [],
      selectedItems: [],
      resultDisplay: 'ValueError: slice step cannot be zero',
      direction: 'invalid',
      explanation: 'Python 切片的步长 step 绝对不能为 0，否则会直接抛出 ValueError 异常！',
      error: 'ValueError: slice step cannot be zero',
    };
  }

  const len = items.length;
  const indices: number[] = [];

  if (step > 0) {
    let s = start === null ? 0 : start < 0 ? Math.max(0, start + len) : Math.min(len, start);
    let e = end === null ? len : end < 0 ? Math.max(0, end + len) : Math.min(len, end);
    for (let i = s; i < e; i += step) {
      indices.push(i);
    }
    const selectedItems = indices.map((i) => items[i]);
    const resultDisplay = isString
      ? `"${selectedItems.join('')}"`
      : `[${selectedItems.join(', ')}]`;
    const explanation =
      indices.length === 0
        ? `正向切片（step = ${step} > 0）：解析后起点 ${s} >= 终点 ${e}，区间为空，返回空${isString ? '字符串 ""' : '列表 []'}。`
        : `正向切片（step = ${step} > 0）：从下标 ${s} 出发，每次 +${step}，取到小于 ${e} 为止（含头不含尾），共选出 ${indices.length} 个元素。`;
    return {
      expression,
      indices,
      selectedItems,
      resultDisplay,
      direction: 'forward',
      explanation,
    };
  } else {
    let s =
      start === null
        ? len - 1
        : start < 0
          ? Math.max(-1, start + len)
          : Math.min(len - 1, start);
    let e =
      end === null
        ? -1
        : end < 0
          ? Math.max(-1, end + len)
          : Math.min(len - 1, end);
    for (let i = s; i > e; i += step) {
      indices.push(i);
    }
    const selectedItems = indices.map((i) => items[i]);
    const resultDisplay = isString
      ? `"${selectedItems.join('')}"`
      : `[${selectedItems.join(', ')}]`;
    const explanation =
      indices.length === 0
        ? `反向切片（step = ${step} < 0）：起点 ${s} 必须大于终点 ${e} 才能向左截取，当前区间为空。`
        : `反向切片（step = ${step} < 0）：从右向左！起点下标 ${s}，每次 ${step}，取到大于 ${e} 为止（同样含头不含尾），共选出 ${indices.length} 个元素。`;
    return {
      expression,
      indices,
      selectedItems,
      resultDisplay,
      direction: 'backward',
      explanation,
    };
  }
}

// ============================================================================
// 2. Python Arithmetic Pitfalls (//, %, /, **) & ord()/chr() Caesar Shift
// ============================================================================

export interface PythonArithmeticResult {
  trueDiv: string;
  floorDiv: string;
  modulo: string;
  power: string;
  identityCheck: string;
  pitfallNote: string;
}

export function evaluatePythonArithmetic(a: number, b: number): PythonArithmeticResult {
  const safePow =
    Math.abs(b) > 10 || Math.abs(a) > 20
      ? '数值过大（略）'
      : Number.isInteger(Math.pow(a, b))
        ? String(Math.pow(a, b))
        : Math.pow(a, b).toFixed(4);

  if (b === 0) {
    return {
      trueDiv: 'ZeroDivisionError',
      floorDiv: 'ZeroDivisionError',
      modulo: 'ZeroDivisionError',
      power: safePow,
      identityCheck: '除数 b 不能为 0',
      pitfallNote: '当 b == 0 时，/、// 和 % 均会抛出 ZeroDivisionError 异常。',
    };
  }

  const floorVal = Math.floor(a / b);
  const modVal = a - floorVal * b;
  const trueVal = Number.isInteger(a / b) ? `${a / b}.0` : (a / b).toFixed(3);

  const hasNeg = a < 0 || b < 0;
  const pitfallNote = hasNeg
    ? `高频易错！Python 的 // 总是向负无穷方向向下取整（${a} / ${b} = ${(a / b).toFixed(2)} -> 向下取整为 ${floorVal}），且余数符号与除数 b 一致（${a} % ${b} = ${modVal}）。`
    : `在 Python 中，/ 永远返回浮点数（${trueVal}），// 返回整数商（${floorVal}），% 返回余数（${modVal}）。`;

  return {
    trueDiv: trueVal,
    floorDiv: String(floorVal),
    modulo: String(modVal),
    power: safePow,
    identityCheck: `${floorVal} * (${b}) + (${modVal}) == ${a}`,
    pitfallNote,
  };
}

export interface CaesarCharResult {
  inputChar: string;
  asciiCode: number;
  baseChar: string;
  baseCode: number;
  offset: number;
  shiftedOffset: number;
  outputCode: number;
  outputChar: string;
  formula: string;
}

export function evaluateCaesarChar(ch: string, shift: number): CaesarCharResult {
  const raw = ch.length > 0 ? ch[0] : 'A';
  const code = raw.charCodeAt(0);
  const isUpper = code >= 65 && code <= 90;
  const isLower = code >= 97 && code <= 122;

  if (!isUpper && !isLower) {
    return {
      inputChar: raw,
      asciiCode: code,
      baseChar: raw,
      baseCode: code,
      offset: 0,
      shiftedOffset: 0,
      outputCode: code,
      outputChar: raw,
      formula: `非英文字母 '${raw}' (ASCII ${code}) 保持原样不变`,
    };
  }

  const baseChar = isUpper ? 'A' : 'a';
  const baseCode = isUpper ? 65 : 97;
  const offset = code - baseCode;
  const shiftedOffset = (((offset + shift) % 26) + 26) % 26;
  const outputCode = baseCode + shiftedOffset;
  const outputChar = String.fromCharCode(outputCode);

  return {
    inputChar: raw,
    asciiCode: code,
    baseChar,
    baseCode,
    offset,
    shiftedOffset,
    outputCode,
    outputChar,
    formula: `chr((ord('${raw}') - ord('${baseChar}') + (${shift})) % 26 + ord('${baseChar}')) == '${outputChar}'`,
  };
}

// ============================================================================
// 3. Dict Frequency Counter & Set Operations
// ============================================================================

export interface DictFreqStep {
  stepIndex: number;
  charIndex: number;
  currentChar: string | null;
  counts: Record<string, number>;
  note: string;
}

export function buildDictFrequencySteps(rawText: string): DictFreqStep[] {
  const text = rawText.slice(0, 18);
  const steps: DictFreqStep[] = [
    {
      stepIndex: 0,
      charIndex: -1,
      currentChar: null,
      counts: {},
      note: '初始化空字典 d = {}，准备逐个扫描字符进行“桶计数”。',
    },
  ];
  const counts: Record<string, number> = {};
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const existed = ch in counts;
    counts[ch] = (counts[ch] ?? 0) + 1;
    steps.push({
      stepIndex: i + 1,
      charIndex: i,
      currentChar: ch,
      counts: { ...counts },
      note: existed
        ? `字符 '${ch}' 已在字典中：d.get('${ch}', 0) 返回 ${counts[ch] - 1}，加 1 后更新为 d['${ch}'] = ${counts[ch]}。`
        : `首次遇到字符 '${ch}'：d.get('${ch}', 0) 返回默认值 0，新建键值对 '${ch}': 1。`,
    });
  }
  return steps;
}

export interface SetOpsResult {
  setA: string[];
  setB: string[];
  union: string[];
  intersection: string[];
  diffAB: string[];
  diffBA: string[];
  symDiff: string[];
}

export function evaluateSetOps(listA: string[], listB: string[]): SetOpsResult {
  const setA = Array.from(new Set(listA));
  const setB = Array.from(new Set(listB));
  const bHas = new Set(setB);
  const aHas = new Set(setA);

  const union = Array.from(new Set([...setA, ...setB]));
  const intersection = setA.filter((x) => bHas.has(x));
  const diffAB = setA.filter((x) => !bHas.has(x));
  const diffBA = setB.filter((x) => !aHas.has(x));
  const symDiff = [...diffAB, ...diffBA];

  return { setA, setB, union, intersection, diffAB, diffBA, symDiff };
}

// ============================================================================
// 4. 2D List / Matrix Traversal Tracer
// ============================================================================

export interface MatrixStep {
  stepIndex: number;
  row: number;
  col: number;
  value: number;
  runningSum: number;
  visited: [number, number][];
  note: string;
}

export function generateMatrixTraversalSteps(
  matrix: number[][],
  order: 'row-major' | 'col-major'
): MatrixStep[] {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const steps: MatrixStep[] = [];
  const visited: [number, number][] = [];
  let runningSum = 0;

  if (order === 'row-major') {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const val = matrix[i][j];
        runningSum += val;
        visited.push([i, j]);
        steps.push({
          stepIndex: steps.length,
          row: i,
          col: j,
          value: val,
          runningSum,
          visited: visited.map(([r, c]) => [r, c]),
          note: `外层行 i = ${i}，内层列 j = ${j} -> 访问 a[${i}][${j}] = ${val}，当前累计和 s = ${runningSum}。`,
        });
      }
    }
  } else {
    for (let j = 0; j < cols; j++) {
      for (let i = 0; i < rows; i++) {
        const val = matrix[i][j];
        runningSum += val;
        visited.push([i, j]);
        steps.push({
          stepIndex: steps.length,
          row: i,
          col: j,
          value: val,
          runningSum,
          visited: visited.map(([r, c]) => [r, c]),
          note: `外层列 j = ${j}，内层行 i = ${i} -> 按列访问 a[${i}][${j}] = ${val}，当前累计和 s = ${runningSum}。`,
        });
      }
    }
  }
  return steps;
}

// ============================================================================
// 5. Control Flow: range(), if/elif vs multi-if, break vs continue, list comp
// ============================================================================

export interface RangeResult {
  expression: string;
  values: number[];
  truncated: boolean;
  error?: string;
  explanation: string;
}

export function generateRangeValues(start: number, stop: number, step: number): RangeResult {
  const expression = `list(range(${start}, ${stop}, ${step}))`;
  if (step === 0) {
    return {
      expression,
      values: [],
      truncated: false,
      error: 'ValueError: range() arg 3 must not be zero',
      explanation: 'range() 的步长 step 不能为 0，否则报错 ValueError。',
    };
  }

  const values: number[] = [];
  let truncated = false;
  if (step > 0) {
    for (let i = start; i < stop; i += step) {
      if (values.length >= 24) {
        truncated = true;
        break;
      }
      values.push(i);
    }
  } else {
    for (let i = start; i > stop; i += step) {
      if (values.length >= 24) {
        truncated = true;
        break;
      }
      values.push(i);
    }
  }

  const explanation =
    values.length === 0
      ? `步长方向与起止区间不匹配（start=${start}, stop=${stop}, step=${step}），生成空序列 []。`
      : `从 ${start} 开始，每次变化 ${step > 0 ? `+${step}` : step}，严格停在 ${stop} 之前（不含 ${stop}），共生成 ${values.length}${truncated ? '+' : ''} 个整数。`;

  return { expression, values, truncated, explanation };
}

export interface BranchComparisonResult {
  score: number;
  elifResult: string;
  elifHitIndex: number; // 0: >=90, 1: >=80, 2: >=60, 3: else
  multiIfResult: string;
  multiIfHits: number[];
  differs: boolean;
  explanation: string;
}

export function evaluateBranchComparison(score: number): BranchComparisonResult {
  let elifResult = '不及格';
  let elifHitIndex = 3;
  if (score >= 90) {
    elifResult = '优秀';
    elifHitIndex = 0;
  } else if (score >= 80) {
    elifResult = '良好';
    elifHitIndex = 1;
  } else if (score >= 60) {
    elifResult = '及格';
    elifHitIndex = 2;
  }

  let multiIfResult = '不及格';
  const multiIfHits: number[] = [];
  if (score >= 90) {
    multiIfResult = '优秀';
    multiIfHits.push(0);
  }
  if (score >= 80) {
    multiIfResult = '良好';
    multiIfHits.push(1);
  }
  if (score >= 60) {
    multiIfResult = '及格';
    multiIfHits.push(2);
  }
  if (multiIfHits.length === 0) {
    multiIfHits.push(3);
  }

  const differs = elifResult !== multiIfResult;
  const explanation = differs
    ? `触发经典陷阱！score = ${score} 在独立 if 写法中连续满足了 ${multiIfHits.length} 个条件，后面的“及格”把前面的“${elifResult}”覆盖掉了！而 if-elif-else 命中第一条后立即跳出。`
    : `当前 score = ${score} 两种写法结果相同（均为“${elifResult}”），试着把分数调到 80 分以上观察覆盖陷阱！`;

  return {
    score,
    elifResult,
    elifHitIndex,
    multiIfResult,
    multiIfHits,
    differs,
    explanation,
  };
}

export interface LoopControlItem {
  value: number;
  status: 'processed' | 'skipped' | 'stopped' | 'unreached';
}

export interface BreakContinueResult {
  mode: 'break' | 'continue';
  items: LoopControlItem[];
  output: number[];
  explanation: string;
}

export function generateBreakContinueTrace(
  nums: number[],
  triggerVal: number,
  mode: 'break' | 'continue'
): BreakContinueResult {
  const items: LoopControlItem[] = [];
  const output: number[] = [];
  let broken = false;

  for (const x of nums) {
    if (broken) {
      items.push({ value: x, status: 'unreached' });
      continue;
    }
    if (x === triggerVal) {
      if (mode === 'break') {
        items.push({ value: x, status: 'stopped' });
        broken = true;
      } else {
        items.push({ value: x, status: 'skipped' });
      }
    } else {
      items.push({ value: x, status: 'processed' });
      output.push(x);
    }
  }

  const explanation =
    mode === 'break'
      ? `遇到 x == ${triggerVal} 时执行 break，立即彻底终止整个循环，后续元素全部不再访问，输出 [${output.join(', ')}]。`
      : `遇到 x == ${triggerVal} 时执行 continue，仅跳过本轮循环剩余语句，继续执行下一轮循环，输出 [${output.join(', ')}]。`;

  return { mode, items, output, explanation };
}

export type CompFilterMode = 'all' | 'odd' | 'even' | 'gt5';
export type CompTransformMode = 'x' | 'double' | 'square';

export interface ListCompStageItem {
  source: number;
  passed: boolean;
  mapped: number | null;
}

export interface ListCompResult {
  expression: string;
  items: ListCompStageItem[];
  output: number[];
}

export function evaluateListComprehension(
  nums: number[],
  filterMode: CompFilterMode,
  transformMode: CompTransformMode
): ListCompResult {
  const filterCode =
    filterMode === 'all'
      ? ''
      : filterMode === 'odd'
        ? ' if x % 2 == 1'
        : filterMode === 'even'
          ? ' if x % 2 == 0'
          : ' if x > 5';
  const transCode =
    transformMode === 'x' ? 'x' : transformMode === 'double' ? 'x * 2' : 'x ** 2';

  const items: ListCompStageItem[] = nums.map((x) => {
    const passed =
      filterMode === 'all'
        ? true
        : filterMode === 'odd'
          ? Math.abs(x % 2) === 1
          : filterMode === 'even'
            ? x % 2 === 0
            : x > 5;
    const mapped = passed
      ? transformMode === 'x'
        ? x
        : transformMode === 'double'
          ? x * 2
          : x * x
      : null;
    return { source: x, passed, mapped };
  });

  const output = items.filter((it) => it.passed && it.mapped !== null).map((it) => it.mapped!);

  return {
    expression: `[${transCode} for x in nums${filterCode}]`,
    items,
    output,
  };
}

// ============================================================================
// 6. Recursion Call Stack Visualizer (fac, fib, dec2bin)
// ============================================================================

export type RecursionKind = 'fac' | 'fib' | 'dec2bin';

export interface RecursionFrame {
  id: number;
  label: string;
  waitingExpr: string;
  returnValue: string | null;
}

export interface RecursionStep {
  stepIndex: number;
  activeLine: number;
  action: 'call' | 'base' | 'return';
  frames: RecursionFrame[];
  description: string;
  finalResult: string | null;
}

export const RECURSION_TEMPLATES: Record<
  RecursionKind,
  { name: string; minN: number; maxN: number; defaultN: number; codeLines: string[] }
> = {
  fac: {
    name: '阶乘 fac(n)',
    minN: 1,
    maxN: 6,
    defaultN: 4,
    codeLines: [
      'def fac(n):',
      '    if n <= 1:',
      '        return 1',
      '    return n * fac(n - 1)',
    ],
  },
  fib: {
    name: '斐波那契 fib(n)',
    minN: 1,
    maxN: 5,
    defaultN: 4,
    codeLines: [
      'def fib(n):',
      '    if n <= 2:',
      '        return 1',
      '    return fib(n - 1) + fib(n - 2)',
    ],
  },
  dec2bin: {
    name: '十进制转二进制 dec2bin(n)',
    minN: 1,
    maxN: 25,
    defaultN: 13,
    codeLines: [
      'def dec2bin(n):',
      '    if n < 2:',
      '        return str(n)',
      '    return dec2bin(n // 2) + str(n % 2)',
    ],
  },
};

export function generateRecursionSteps(kind: RecursionKind, rawN: number): RecursionStep[] {
  const tpl = RECURSION_TEMPLATES[kind];
  const n = Math.max(tpl.minN, Math.min(tpl.maxN, Math.round(rawN)));
  const steps: RecursionStep[] = [];
  const stack: RecursionFrame[] = [];
  let nextId = 1;

  const snap = (
    activeLine: number,
    action: 'call' | 'base' | 'return',
    description: string,
    finalResult: string | null = null
  ) => {
    steps.push({
      stepIndex: steps.length,
      activeLine,
      action,
      frames: stack.map((f) => ({ ...f })),
      description,
      finalResult,
    });
  };

  if (kind === 'fac') {
    const run = (k: number): number => {
      const frame: RecursionFrame = {
        id: nextId++,
        label: `fac(${k})`,
        waitingExpr: k <= 1 ? '触发结束条件 -> 返回 1' : `等待 ${k} * fac(${k - 1})`,
        returnValue: null,
      };
      stack.push(frame);
      snap(0, 'call', `调用 fac(${k})，将新栈帧压入调用栈（当前深度 ${stack.length}）。`);

      if (k <= 1) {
        frame.returnValue = '1';
        snap(2, 'base', `n == ${k} <= 1 命中基线条件（结束条件），不再递推，直接返回 1。`);
        stack.pop();
        return 1;
      }

      snap(3, 'call', `fac(${k}) 暂停等待，先向下递归计算 fac(${k - 1})。`);
      const sub = run(k - 1);
      const ans = k * sub;
      frame.waitingExpr = `${k} * ${sub} == ${ans}`;
      frame.returnValue = String(ans);
      const isRoot = stack.length === 1;
      snap(
        3,
        'return',
        `回溯至 fac(${k})：收到 fac(${k - 1}) = ${sub}，计算 ${k} * ${sub} = ${ans} 并出栈返回。`,
        isRoot ? String(ans) : null
      );
      stack.pop();
      return ans;
    };
    run(n);
  } else if (kind === 'fib') {
    const run = (k: number): number => {
      const frame: RecursionFrame = {
        id: nextId++,
        label: `fib(${k})`,
        waitingExpr: k <= 2 ? '命中基线 -> 返回 1' : `等待 fib(${k - 1}) + fib(${k - 2})`,
        returnValue: null,
      };
      stack.push(frame);
      snap(0, 'call', `压栈调用 fib(${k})（当前栈深 ${stack.length}）。`);

      if (k <= 2) {
        frame.returnValue = '1';
        snap(2, 'base', `n == ${k} <= 2 命中基线条件，返回 1 并出栈。`);
        stack.pop();
        return 1;
      }

      const left = run(k - 1);
      frame.waitingExpr = `左支已得 ${left}，等待 + fib(${k - 2})`;
      snap(3, 'call', `fib(${k}) 获得左支 fib(${k - 1}) = ${left}，继续调用右支 fib(${k - 2})。`);
      const right = run(k - 2);
      const ans = left + right;
      frame.waitingExpr = `${left} + ${right} == ${ans}`;
      frame.returnValue = String(ans);
      const isRoot = stack.length === 1;
      snap(
        3,
        'return',
        `回溯至 fib(${k})：${left} + ${right} = ${ans}，返回给上层并出栈。`,
        isRoot ? String(ans) : null
      );
      stack.pop();
      return ans;
    };
    run(n);
  } else {
    const run = (k: number): string => {
      const q = Math.floor(k / 2);
      const r = k % 2;
      const frame: RecursionFrame = {
        id: nextId++,
        label: `dec2bin(${k})`,
        waitingExpr: k < 2 ? `基线 -> 返回 "${k}"` : `等待 dec2bin(${q}) + "${r}"`,
        returnValue: null,
      };
      stack.push(frame);
      snap(0, 'call', `压栈调用 dec2bin(${k})（余数 ${r} 暂存栈帧中，体现“除2取余逆序”）。`);

      if (k < 2) {
        frame.returnValue = `"${k}"`;
        snap(2, 'base', `n == ${k} < 2 命中基线条件，返回最高位 "${k}"。`);
        stack.pop();
        return String(k);
      }

      const sub = run(q);
      const ans = sub + String(r);
      frame.waitingExpr = `"${sub}" + "${r}" == "${ans}"`;
      frame.returnValue = `"${ans}"`;
      const isRoot = stack.length === 1;
      snap(
        3,
        'return',
        `回溯拼接：dec2bin(${q}) 返回 "${sub}"，末尾拼上本层余数 "${r}" -> "${ans}"。`,
        isRoot ? `"${ans}"` : null
      );
      stack.pop();
      return ans;
    };
    run(n);
  }

  return steps;
}
