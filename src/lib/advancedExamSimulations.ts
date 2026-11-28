// Pure simulation engines for the 3 newly completed interactive exam labs:
// 1) Two Pointers, Sliding Window & Interval Scheduling
// 2) Recursion Call Tree, Tournament Method & Debounce State Machine
// 3) String Processing, Reverse In-Place Encryption & Pandas Data Analysis

// ============================================================================
// 1. TWO POINTERS, SLIDING WINDOW & INTERVAL SCHEDULING
// ============================================================================

export interface Window60Step {
  step: number;
  line: number;
  i: number;
  j: number;
  s: number;
  span: number | null;
  loopCount: number;
  exceeded: boolean;
  finished: boolean;
  action: 'init' | 'expand' | 'shrink' | 'exceed' | 'done';
  message: string;
}

export function parsePairArray(raw: string, fallback: [number, number][]): [number, number][] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned: [number, number][] = [];
      for (const item of parsed) {
        if (Array.isArray(item) && item.length >= 2) {
          const a = Number(item[0]);
          const b = Number(item[1]);
          if (Number.isFinite(a) && Number.isFinite(b)) {
            cleaned.push([a, b]);
          }
        }
      }
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // Fallback below
  }
  return fallback;
}

export function generateSlidingWindow60Steps(
  reqs: [number, number][],
  limitM: number,
  windowSpan = 60
): Window60Step[] {
  const steps: Window60Step[] = [
    {
      step: 0,
      line: 1,
      i: 0,
      j: 0,
      s: 0,
      span: reqs.length > 0 ? 0 : null,
      loopCount: 0,
      exceeded: false,
      finished: false,
      action: 'init',
      message: `初始化 i = 0, j = 0, s = 0，时间窗跨度 < ${windowSpan} 分钟，超限阈值 m = ${limitM}`,
    },
  ];

  let i = 0;
  let j = 0;
  let s = 0;
  let loopCount = 0;
  const maxGuard = Math.max(20, reqs.length * 3 + 5);

  while (j < reqs.length && loopCount < maxGuard) {
    loopCount += 1;
    const span = reqs[j][0] - reqs[i][0];
    if (span < windowSpan) {
      s += reqs[j][1];
      if (s > limitM) {
        steps.push({
          step: steps.length,
          line: 5,
          i,
          j,
          s,
          span,
          loopCount,
          exceeded: true,
          finished: true,
          action: 'exceed',
          message: `第 ${loopCount} 轮：跨度 ${reqs[j][0]} - ${reqs[i][0]} = ${span} < ${windowSpan}，累加 reqs[${j}][1] = ${reqs[j][1]} 后 s = ${s} > ${limitM}，提前返回 True！`,
        });
        return steps;
      }
      const addedIdx = j;
      j += 1;
      steps.push({
        step: steps.length,
        line: 6,
        i,
        j,
        s,
        span,
        loopCount,
        exceeded: false,
        finished: false,
        action: 'expand',
        message: `第 ${loopCount} 轮：跨度 ${reqs[addedIdx][0]} - ${reqs[i][0]} = ${span} < ${windowSpan}，纳入 [${reqs[addedIdx][0]}, ${reqs[addedIdx][1]}]，s = ${s} <= ${limitM}，右指针 j 推进至 ${j}`,
      });
    } else {
      const removedIdx = i;
      s -= reqs[i][1];
      i += 1;
      steps.push({
        step: steps.length,
        line: 9,
        i,
        j,
        s,
        span,
        loopCount,
        exceeded: false,
        finished: false,
        action: 'shrink',
        message: `第 ${loopCount} 轮：跨度 ${reqs[j][0]} - ${reqs[removedIdx][0]} = ${span} >= ${windowSpan}，移出左端 [${reqs[removedIdx][0]}, ${reqs[removedIdx][1]}]，s = ${s}，左指针 i 推进至 ${i}`,
      });
    }
  }

  steps.push({
    step: steps.length,
    line: 10,
    i,
    j,
    s,
    span: null,
    loopCount,
    exceeded: false,
    finished: true,
    action: 'done',
    message: `循环结束未超限，返回 False。while 循环体共执行 ${loopCount} 次（理论最坏 2n - 1 = ${Math.max(0, 2 * reqs.length - 1)} 次）`,
  });

  return steps;
}

export interface TimelinePoint {
  time: string;
  count: number;
}

export interface BookingRequest {
  id: number;
  start: string;
  end: string;
}

export interface ReservationStep {
  step: number;
  line: number;
  bookingIndex: number;
  currentBooking: BookingRequest | null;
  timeline: TimelinePoint[];
  p1: number | null;
  p2: number | null;
  conflictIdx: number | null;
  outcomes: Array<'pending' | 'accepted' | 'conflict'>;
  message: string;
}

export function parseBookingList(raw: string, fallback: [string, string][]): BookingRequest[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const out: BookingRequest[] = [];
      parsed.forEach((item, idx) => {
        if (Array.isArray(item) && item.length >= 2) {
          const s = String(item[0]).trim();
          const e = String(item[1]).trim();
          if (s && e && s < e) {
            out.push({ id: idx + 1, start: s, end: e });
          }
        }
      });
      if (out.length > 0) return out;
    }
  } catch {
    // Fallback below
  }
  return fallback.map(([start, end], idx) => ({ id: idx + 1, start, end }));
}

export function timeStrToMinutes(t: string): number {
  const digits = t.replace(/\D/g, '');
  if (digits.length === 4) {
    return Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4));
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
}

export function generateReservationTimelineSteps(
  bookings: BookingRequest[],
  capacityM: number
): ReservationStep[] {
  const timeline: TimelinePoint[] = [];
  const outcomes: Array<'pending' | 'accepted' | 'conflict'> = bookings.map(() => 'pending');

  const cloneTimeline = () => timeline.map((pt) => ({ ...pt }));

  const steps: ReservationStep[] = [
    {
      step: 0,
      line: 1,
      bookingIndex: -1,
      currentBooking: null,
      timeline: [],
      p1: null,
      p2: null,
      conflictIdx: null,
      outcomes: [...outcomes],
      message: `初始化空时间轴 a = []，实验室可用仪器台数上限 m = ${capacityM}，待处理 ${bookings.length} 条预约`,
    },
  ];

  for (let bIdx = 0; bIdx < bookings.length; bIdx += 1) {
    const req = bookings[bIdx];

    // Find insertion index p1 for req.start (first point with time >= start)
    let p1 = 0;
    while (p1 < timeline.length && timeline[p1].time < req.start) {
      p1 += 1;
    }

    let flag = true;
    let conflictIdx: number | null = null;

    // Check active count immediately preceding req.start (at p1 - 1) if time < start
    if (p1 > 0 && timeline[p1 - 1].count >= capacityM) {
      flag = false;
      conflictIdx = p1 - 1;
    }

    let p2 = p1;
    if (flag) {
      while (p2 < timeline.length && timeline[p2].time < req.end) {
        if (timeline[p2].count >= capacityM) {
          flag = false;
          conflictIdx = p2;
          break;
        }
        p2 += 1;
      }
    }

    steps.push({
      step: steps.length,
      line: flag ? 2 : 4,
      bookingIndex: bIdx,
      currentBooking: req,
      timeline: cloneTimeline(),
      p1,
      p2,
      conflictIdx,
      outcomes: [...outcomes],
      message: flag
        ? `检验预约 #${req.id} [${req.start}–${req.end}]：定位 p1=${p1}, p2=${p2}，时段内并发数均 < ${capacityM}，允许预约！`
        : `检验预约 #${req.id} [${req.start}–${req.end}]：在时间点 a[${conflictIdx}]=["${timeline[conflictIdx!].time}", ${timeline[conflictIdx!].count}] 处已达上限 m=${capacityM}，触发冲突（flag = False）！`,
    });

    if (!flag) {
      outcomes[bIdx] = 'conflict';
      steps.push({
        step: steps.length,
        line: 4,
        bookingIndex: bIdx,
        currentBooking: req,
        timeline: cloneTimeline(),
        p1,
        p2,
        conflictIdx,
        outcomes: [...outcomes],
        message: `预约 #${req.id} [${req.start}–${req.end}] 因仪器满载被拒绝，时间轴 a 保持不变`,
      });
      continue;
    }

    // Apply exact Zhejiang exam update logic:
    // 1. Increment intermediate points [p1, p2)
    for (let k = p1; k < p2; k += 1) {
      timeline[k].count += 1;
    }

    // 2. Handle exact match or insert end point at p2, then start point at p1
    const endExistsAtP2 = p2 < timeline.length && timeline[p2].time === req.end;
    const startExistsAtP1 = p1 < timeline.length && timeline[p1].time === req.start;

    if (!endExistsAtP2) {
      timeline.splice(p2, 0, { time: req.end, count: 0 });
    }
    let endFinalIdx = p2;
    if (!startExistsAtP1) {
      timeline.splice(p1, 0, { time: req.start, count: 1 });
      endFinalIdx = p2 + 1;
      if (p1 > 0) {
        timeline[p1].count = timeline[p1 - 1].count + 1;
      }
    }
    if (!endExistsAtP2) {
      timeline[endFinalIdx].count = timeline[endFinalIdx - 1].count - 1;
    }

    outcomes[bIdx] = 'accepted';
    steps.push({
      step: steps.length,
      line: 10,
      bookingIndex: bIdx,
      currentBooking: req,
      timeline: cloneTimeline(),
      p1,
      p2: endFinalIdx,
      conflictIdx: null,
      outcomes: [...outcomes],
      message: `预约 #${req.id} [${req.start}–${req.end}] 成功入轴：先插结束点再插开始点，更新区间占用 +1，时间轴现含 ${timeline.length} 个状态点`,
    });
  }

  return steps;
}

export interface GreedyIntervalStep {
  step: number;
  line: number;
  i: number;
  t: number;
  c: number;
  selectedIndices: number[];
  skippedIndices: number[];
  currentDecision: 'init' | 'select' | 'skip' | 'done';
  message: string;
}

export function generateGreedyIntervalsSteps(
  intervals: [number, number][],
  initialC = -1
): GreedyIntervalStep[] {
  const sorted = [...intervals].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const selected: number[] = [];
  const skipped: number[] = [];
  let c = initialC;
  let t = 0;

  const steps: GreedyIntervalStep[] = [
    {
      step: 0,
      line: 2,
      i: 0,
      t,
      c,
      selectedIndices: [],
      skippedIndices: [],
      currentDecision: 'init',
      message: `按结束时间升序排列共 ${sorted.length} 个区间，初始化 c = ${initialC}（注意初值！）, t = 0, i = 0`,
    },
  ];

  for (let i = 0; i < sorted.length; i += 1) {
    const [start, end] = sorted[i];
    if (start >= t) {
      c += 1;
      t = end;
      selected.push(i);
      steps.push({
        step: steps.length,
        line: 5,
        i,
        t,
        c,
        selectedIndices: [...selected],
        skippedIndices: [...skipped],
        currentDecision: 'select',
        message: `区间 [${start}, ${end}]：起点 ${start} >= 上一终点 -> 选中！c 变为 ${c}，截止时间 t 更新为 ${t}`,
      });
    } else {
      skipped.push(i);
      steps.push({
        step: steps.length,
        line: 4,
        i,
        t,
        c,
        selectedIndices: [...selected],
        skippedIndices: [...skipped],
        currentDecision: 'skip',
        message: `区间 [${start}, ${end}]：起点 ${start} < 当前截止时间 t=${t} -> 与已选活动重叠，跳过`,
      });
    }
  }

  steps.push({
    step: steps.length,
    line: 6,
    i: sorted.length,
    t,
    c,
    selectedIndices: [...selected],
    skippedIndices: [...skipped],
    currentDecision: 'done',
    message: `遍历完成！共选中 ${selected.length} 个互不重叠活动，但因初值 c = ${initialC}，最终输出 c = ${c}`,
  });

  return steps;
}

export interface FixedWindowStep {
  step: number;
  line: number;
  left: number;
  right: number;
  windowSum: number;
  maxSum: number;
  maxRange: [number, number];
  addedVal: number | null;
  removedVal: number | null;
  message: string;
}

export function generateFixedWindowSteps(nums: number[], k: number): FixedWindowStep[] {
  const safeK = Math.max(1, Math.min(k, Math.max(1, nums.length)));
  if (nums.length === 0) return [];

  let sum = 0;
  for (let i = 0; i < safeK; i += 1) sum += nums[i];
  let maxSum = sum;
  let maxRange: [number, number] = [0, safeK - 1];

  const steps: FixedWindowStep[] = [
    {
      step: 0,
      line: 1,
      left: 0,
      right: safeK - 1,
      windowSum: sum,
      maxSum,
      maxRange,
      addedVal: null,
      removedVal: null,
      message: `初始化首个定长窗口 [0..${safeK - 1}]（长度 k=${safeK}），初始和 s = ${sum}`,
    },
  ];

  for (let r = safeK; r < nums.length; r += 1) {
    const outVal = nums[r - safeK];
    const inVal = nums[r];
    sum = sum + inVal - outVal;
    const l = r - safeK + 1;
    let updatedMax = false;
    if (sum > maxSum) {
      maxSum = sum;
      maxRange = [l, r];
      updatedMax = true;
    }
    steps.push({
      step: steps.length,
      line: updatedMax ? 4 : 3,
      left: l,
      right: r,
      windowSum: sum,
      maxSum,
      maxRange: [...maxRange] as [number, number],
      addedVal: inVal,
      removedVal: outVal,
      message: `窗口右移至 [${l}..${r}]：加新元素 +${inVal}，减滑出元素 -${outVal}，当前和 s = ${sum}${updatedMax ? `（刷新最大值 ${maxSum}！）` : ''}`,
    });
  }

  return steps;
}

// ============================================================================
// 2. RECURSION CALL TREE, TOURNAMENT METHOD & DEBOUNCE STATE MACHINE
// ============================================================================

export interface RecTreeNode {
  id: number;
  arg: number;
  parentId: number | null;
  depth: number;
  isBase: boolean;
  returnValue: number;
  x: number; // normalized [0, 1]
  y: number; // depth row
}

export interface RecTreeStep {
  step: number;
  line: number;
  action: 'init' | 'call' | 'base' | 'return' | 'done';
  activeNodeId: number | null;
  visitedIds: number[];
  returnedIds: number[];
  callStackIds: number[];
  totalCallsSoFar: number;
  finalReturn: number | null;
  message: string;
}

export interface RecTreeSimulation {
  nodes: RecTreeNode[];
  edges: Array<{ from: number; to: number }>;
  steps: RecTreeStep[];
  totalCalls: number;
  returnValue: number;
}

export function generateRecursionTreeSteps(initialN: number): RecTreeSimulation {
  const n = Math.max(0, Math.min(8, Math.round(initialN)));
  const nodes: RecTreeNode[] = [];
  const edges: Array<{ from: number; to: number }> = [];
  const steps: RecTreeStep[] = [];
  const visited: number[] = [];
  const returned: number[] = [];
  const stack: number[] = [];

  steps.push({
    step: 0,
    line: 1,
    action: 'init',
    activeNodeId: null,
    visitedIds: [],
    returnedIds: [],
    callStackIds: [],
    totalCallsSoFar: 0,
    finalReturn: null,
    message: `准备调用入口 rf(${n})：若 n < 3 直接返回 n，否则分叉调用 rf(n-1) + rf(n-3)`,
  });

  // Build tree & trace exact DFS call/return steps
  let nextId = 0;
  function build(arg: number, parentId: number | null, depth: number): { id: number; val: number } {
    const id = nextId++;
    const isBase = arg < 3;
    const node: RecTreeNode = {
      id,
      arg,
      parentId,
      depth,
      isBase,
      returnValue: 0,
      x: 0.5,
      y: depth,
    };
    nodes.push(node);
    if (parentId !== null) {
      edges.push({ from: parentId, to: id });
    }

    visited.push(id);
    stack.push(id);

    steps.push({
      step: steps.length,
      line: 1,
      action: 'call',
      activeNodeId: id,
      visitedIds: [...visited],
      returnedIds: [...returned],
      callStackIds: [...stack],
      totalCallsSoFar: visited.length,
      finalReturn: null,
      message: `第 ${visited.length} 次调用：进入 rf(${arg})（当前调用栈深 ${stack.length}）`,
    });

    let val: number;
    if (isBase) {
      val = arg;
      node.returnValue = val;
      returned.push(id);
      stack.pop();
      steps.push({
        step: steps.length,
        line: 3,
        action: 'base',
        activeNodeId: id,
        visitedIds: [...visited],
        returnedIds: [...returned],
        callStackIds: [...stack],
        totalCallsSoFar: visited.length,
        finalReturn: null,
        message: `触发基线条件 ${arg} < 3：rf(${arg}) 直接回溯返回 ${val}`,
      });
    } else {
      const left = build(arg - 1, id, depth + 1);
      const right = build(arg - 3, id, depth + 1);
      val = left.val + right.val;
      node.returnValue = val;
      returned.push(id);
      stack.pop();
      steps.push({
        step: steps.length,
        line: 4,
        action: 'return',
        activeNodeId: id,
        visitedIds: [...visited],
        returnedIds: [...returned],
        callStackIds: [...stack],
        totalCallsSoFar: visited.length,
        finalReturn: null,
        message: `回溯合并：rf(${arg}) = rf(${arg - 1})(${left.val}) + rf(${arg - 3})(${right.val}) = ${val}`,
      });
    }

    return { id, val };
  }

  const root = build(n, null, 0);

  // Assign clean leaf-order x positions for SVG tree layout
  const childrenMap = new Map<number, number[]>();
  for (const edge of edges) {
    const arr = childrenMap.get(edge.from) ?? [];
    arr.push(edge.to);
    childrenMap.set(edge.from, arr);
  }

  let leafCounter = 0;
  const leafCount = nodes.filter((nd) => (childrenMap.get(nd.id)?.length ?? 0) === 0).length;

  function assignX(nodeId: number): number {
    const kids = childrenMap.get(nodeId) ?? [];
    const nd = nodes[nodeId];
    if (kids.length === 0) {
      const pos = leafCount <= 1 ? 0.5 : (leafCounter + 0.5) / leafCount;
      leafCounter += 1;
      nd.x = pos;
      return pos;
    }
    const xs = kids.map((kid) => assignX(kid));
    const avg = xs.reduce((a, b) => a + b, 0) / xs.length;
    nd.x = avg;
    return avg;
  }
  if (nodes.length > 0) assignX(0);

  steps.push({
    step: steps.length,
    line: 4,
    action: 'done',
    activeNodeId: 0,
    visitedIds: [...visited],
    returnedIds: [...returned],
    callStackIds: [],
    totalCallsSoFar: nodes.length,
    finalReturn: root.val,
    message: `执行完成！rf(${n}) 共被调用 ${nodes.length} 次（树节点总数），最终返回值为 ${root.val}`,
  });

  return {
    nodes,
    edges,
    steps,
    totalCalls: nodes.length,
    returnValue: root.val,
  };
}

export interface RecStringStep {
  step: number;
  phase: 'init' | 'descend' | 'unwind' | 'done';
  t: number;
  stackFrames: Array<{ t: number; ch: string }>;
  recResult: string;
  iterHeadResult: string;
  iterTailWrongResult: string;
  message: string;
}

export function generateRecursionVsIterStringSteps(rawStr: string): RecStringStep[] {
  const s = (rawStr.trim() || 'ABCDEFG').slice(0, 12);
  const steps: RecStringStep[] = [
    {
      step: 0,
      phase: 'init',
      t: 0,
      stackFrames: [],
      recResult: '',
      iterHeadResult: '',
      iterTailWrongResult: '',
      message: `输入字符串 s = "${s}"，对比递归回溯 f(s, t+2) + s[t] 与迭代头插 r = s[i] + r`,
    },
  ];

  const frames: Array<{ t: number; ch: string }> = [];
  for (let t = 0; t < s.length; t += 2) {
    frames.push({ t, ch: s[t] });
    steps.push({
      step: steps.length,
      phase: 'descend',
      t,
      stackFrames: [...frames],
      recResult: '',
      iterHeadResult: '',
      iterTailWrongResult: '',
      message: `递推压栈：调用 f(s, ${t})，暂存待拼接字符 s[${t}] = "${s[t]}"，继续深入 f(s, ${t + 2})`,
    });
  }

  let recResult = '';
  let iterHead = '';
  let iterTailWrong = '';

  // Unwind from deepest frame back to t=0; simultaneously advance iterative equivalent
  const indices = frames.map((f) => f.t);
  for (let k = frames.length - 1; k >= 0; k -= 1) {
    const frame = frames[k];
    const iterIdx = indices[frames.length - 1 - k];
    recResult = recResult + frame.ch;
    iterHead = s[iterIdx] + iterHead;
    iterTailWrong = iterTailWrong + s[iterIdx];

    steps.push({
      step: steps.length,
      phase: 'unwind',
      t: frame.t,
      stackFrames: frames.slice(0, k),
      recResult,
      iterHeadResult: iterHead,
      iterTailWrongResult: iterTailWrong,
      message: `回溯出栈 f(s, ${frame.t})：尾部拼接 "${frame.ch}" -> "${recResult}"；等价迭代第 ${frames.length - k} 步头插 s[${iterIdx}]="${s[iterIdx]}" -> "${iterHead}"`,
    });
  }

  steps.push({
    step: steps.length,
    phase: 'done',
    t: 0,
    stackFrames: [],
    recResult,
    iterHeadResult: iterHead,
    iterTailWrongResult: iterTailWrong,
    message: `对比结论：递归回溯结果 "${recResult}" == 迭代头插 "${iterHead}"（而迭代尾插错误结果是 "${iterTailWrong}"）`,
  });

  return steps;
}

export interface TournamentStep {
  step: number;
  line: number;
  i: number;
  m: number;
  r: number;
  branch: 'init' | 'lose' | 'win' | 'done';
  message: string;
}

export interface TournamentInequalityCheck {
  label: string;
  expr: string;
  holds: boolean | null;
  reason: string;
}

export function generateTournamentSteps(nums: number[]): TournamentStep[] {
  if (nums.length === 0) return [];
  let m = 0;
  let r = 0;
  const steps: TournamentStep[] = [
    {
      step: 0,
      line: 1,
      i: 0,
      m: 0,
      r: 0,
      branch: 'init',
      message: `初始化擂主 m = 0 (a[0] = ${nums[0]})，最后落败位 r = 0`,
    },
  ];

  for (let i = 0; i < nums.length; i += 1) {
    if (nums[i] < nums[m]) {
      r = i;
      steps.push({
        step: steps.length,
        line: 4,
        i,
        m,
        r,
        branch: 'lose',
        message: `i = ${i}：a[${i}] = ${nums[i]} < 当前擂主 a[${m}] = ${nums[m]} -> 落败，更新 r = ${i}（擂主 m 仍为 ${m}）`,
      });
    } else {
      m = i;
      steps.push({
        step: steps.length,
        line: 6,
        i,
        m,
        r,
        branch: 'win',
        message: `i = ${i}：a[${i}] = ${nums[i]} >= 当前擂主 -> 夺擂成功，更新擂主 m = ${i}（r 仍为 ${r}）`,
      });
    }
  }

  steps.push({
    step: steps.length,
    line: 6,
    i: nums.length - 1,
    m,
    r,
    branch: 'done',
    message: `遍历结束：最终擂主 m = ${m} (a[${m}]=${nums[m]})，末次落败位 r = ${r} (a[${r}]=${nums[r]})`,
  });

  return steps;
}

export function evaluateTournamentInequalities(nums: number[], r: number): TournamentInequalityCheck[] {
  const inBounds = (idx: number) => idx >= 0 && idx < nums.length;
  return [
    {
      label: `a[0] < a[${r}]`,
      expr: inBounds(r) ? `${nums[0]} < ${nums[r]}` : '越界',
      holds: inBounds(r) ? nums[0] < nums[r] : null,
      reason: '不一定成立！若 a[0] 本身就是最大值，则 a[0] > a[r]（例如本数组）。',
    },
    {
      label: `a[${r}] < a[${r - 1}]`,
      expr: inBounds(r) && inBounds(r - 1) ? `${nums[r]} < ${nums[r - 1]}` : '无前一项',
      holds: inBounds(r) && inBounds(r - 1) ? nums[r] < nums[r - 1] : null,
      reason: '不一定成立！r 只是小于历史全局最大值 a[m]，完全可能大于相邻前一项 a[r-1]。',
    },
    {
      label: `a[${r}] < a[${r + 1}]`,
      expr: inBounds(r) && inBounds(r + 1) ? `${nums[r]} < ${nums[r + 1]}` : 'r 为末位',
      holds: inBounds(r) && inBounds(r + 1) ? nums[r] < nums[r + 1] : null,
      reason: '必然成立（当 r < n-1）！因为 i=r 时 a[r] < a[m]，而 i=r+1 未更新 r 说明走 else 分支 a[r+1] >= a[m]，传递得 a[r] < a[m] <= a[r+1]。',
    },
  ];
}

export interface DebounceStep {
  step: number;
  line: number;
  index: number;
  code: number | null;
  last: number;
  cnt: number;
  sent: number;
  triggered: boolean;
  sendCount: number;
  sentIndices: number[];
  message: string;
}

export function generateDebounceSteps(
  codes: number[],
  k: number,
  initialSent = 1
): DebounceStep[] {
  const safeK = Math.max(2, Math.min(5, Math.round(k)));
  let sent = initialSent;
  let last = -1;
  let cnt = 0;
  let sendCount = 0;
  const sentIndices: number[] = [];

  const steps: DebounceStep[] = [
    {
      step: 0,
      line: 1,
      index: -1,
      code: null,
      last,
      cnt,
      sent,
      triggered: false,
      sendCount: 0,
      sentIndices: [],
      message: `初始化防抖状态机：连续阈值 k = ${safeK}，最近已发送状态 sent = ${initialSent}，last = -1，cnt = 0`,
    },
  ];

  for (let i = 0; i < codes.length; i += 1) {
    const code = codes[i];
    let triggered = false;
    let line = 4;

    if (code !== sent) {
      if (code !== last) {
        cnt = 1;
        line = 5;
      } else {
        cnt += 1;
        line = 7;
        if (cnt === safeK) {
          sent = code;
          sendCount += 1;
          sentIndices.push(i);
          triggered = true;
          line = 8;
        }
      }
    } else {
      cnt = 0;
      line = 4;
    }

    const prevLast = last;
    last = code;

    steps.push({
      step: steps.length,
      line,
      index: i,
      code,
      last,
      cnt,
      sent,
      triggered,
      sendCount,
      sentIndices: [...sentIndices],
      message: triggered
        ? `时刻 t=${i}（状态码 ${code}）：与 sent 异值且连续达到 k=${safeK} 次 -> 触发第 ${sendCount} 次发送！更新 sent = ${sent}`
        : code === sent
          ? `时刻 t=${i}（状态码 ${code}）：与已发送状态 sent=${sent} 相同，无需重复发送`
          : code !== prevLast
            ? `时刻 t=${i}（状态码 ${code}）：异于 sent=${sent} 且与上一状态 last=${prevLast} 不同，重置连续计数 cnt = 1`
            : `时刻 t=${i}（状态码 ${code}）：连续相同计数累加至 cnt = ${cnt}（未满 k=${safeK}，继续防抖等待）`,
    });
  }

  return steps;
}

// ============================================================================
// 3. STRING PROCESSING, REVERSE ENCRYPTION & PANDAS DATA ANALYSIS
// ============================================================================

export interface SegItem {
  lenOrZero: number; // >0 means matched pattern length; 0 means raw untouched segment
  start: number;
  end: number;
}

export interface ReverseEncryptStep {
  step: number;
  line: number;
  phase: 'init' | 'expand' | 'write-val' | 'write-tag' | 'done';
  segIdx: number;
  j: number | null;
  p: number | null;
  arrayState: Array<number | null>;
  writtenIndices: number[];
  tagIndices: number[];
  message: string;
}

export interface ReverseEncryptSimulation {
  original: number[];
  patterns: number[][];
  segs: SegItem[];
  matchedCount: number;
  steps: ReverseEncryptStep[];
  finalArray: number[];
}

export function parsePatternRules(raw: string): number[][] {
  return raw
    .split(/[;；\n]+/)
    .map((part) =>
      part
        .split(/[,，\s]+/)
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n))
    )
    .filter((arr) => arr.length > 0);
}

export function generateSegsReverseEncryptSteps(
  original: number[],
  patterns: number[][]
): ReverseEncryptSimulation {
  // Phase 1: Scan original array left-to-right to build segs = [[len/0, start, end], ...]
  const segs: SegItem[] = [];
  let i = 0;
  let h = 0; // start of unmatched segment
  let matchedCount = 0;

  while (i < original.length) {
    let matchedLen = 0;
    for (const r of patterns) {
      if (i + r.length <= original.length) {
        let ok = true;
        for (let k = 0; k < r.length; k += 1) {
          if (r[k] !== original[i + k]) {
            ok = false;
            break;
          }
        }
        if (ok) {
          matchedLen = r.length;
          break;
        }
      }
    }

    if (matchedLen > 0) {
      if (h < i) {
        segs.push({ lenOrZero: 0, start: h, end: i - 1 });
      }
      segs.push({ lenOrZero: matchedLen, start: i, end: i + matchedLen - 1 });
      matchedCount += 1;
      i += matchedLen;
      h = i;
    } else {
      i += 1;
    }
  }
  if (h < original.length) {
    segs.push({ lenOrZero: 0, start: h, end: original.length - 1 });
  }

  const expanded: number[] = [...original, ...new Array(matchedCount).fill(0)];
  const written: number[] = [];
  const tags: number[] = [];

  const steps: ReverseEncryptStep[] = [
    {
      step: 0,
      line: 1,
      phase: 'init',
      segIdx: -1,
      j: null,
      p: null,
      arrayState: [...original],
      writtenIndices: [],
      tagIndices: [],
      message: `离线分段完成：共识别 ${segs.length} 段（其中 ${matchedCount} 个匹配规则段），准备在末尾补 ${matchedCount} 个 0 扩容`,
    },
    {
      step: 1,
      line: 1,
      phase: 'expand',
      segIdx: segs.length - 1,
      j: original.length - 1,
      p: expanded.length - 1,
      arrayState: [...expanded],
      writtenIndices: [],
      tagIndices: [],
      message: `末尾补 ${matchedCount} 个 0 扩容至长度 ${expanded.length}，写指针 p = ${expanded.length - 1} 从右向左逆序回填`,
    },
  ];

  let p = expanded.length - 1;
  for (let sIdx = segs.length - 1; sIdx >= 0; sIdx -= 1) {
    const seg = segs[sIdx];
    for (let j = seg.end; j >= seg.start; j -= 1) {
      const srcVal = original[j];
      expanded[p] = srcVal + seg.lenOrZero;
      written.push(p);
      steps.push({
        step: steps.length,
        line: 3,
        phase: 'write-val',
        segIdx: sIdx,
        j,
        p,
        arrayState: [...expanded],
        writtenIndices: [...written],
        tagIndices: [...tags],
        message: `处理 segs[${sIdx}]=[${seg.lenOrZero},${seg.start},${seg.end}]：读 data[${j}]=${srcVal}，写入 data[${p}] = ${srcVal} + ${seg.lenOrZero} = ${expanded[p]}，p 减 1`,
      });
      p -= 1;
    }
    if (seg.lenOrZero > 0) {
      expanded[p] = 127 + seg.lenOrZero;
      written.push(p);
      tags.push(p);
      steps.push({
        step: steps.length,
        line: 6,
        phase: 'write-tag',
        segIdx: sIdx,
        j: seg.start,
        p,
        arrayState: [...expanded],
        writtenIndices: [...written],
        tagIndices: [...tags],
        message: `匹配段前插入长度标记：data[${p}] = 127 + ${seg.lenOrZero} = ${expanded[p]}，p 减 1`,
      });
      p -= 1;
    }
  }

  steps.push({
    step: steps.length,
    line: 7,
    phase: 'done',
    segIdx: -1,
    j: null,
    p,
    arrayState: [...expanded],
    writtenIndices: [...written],
    tagIndices: [...tags],
    message: `逆向原地加密完成！最终数组长度 ${expanded.length}，所有未读原始数据均未被覆盖`,
  });

  return {
    original,
    patterns,
    segs,
    matchedCount,
    steps,
    finalArray: expanded,
  };
}

export interface WordFreqStep {
  step: number;
  line: number;
  i: number;
  word: string;
  skippedSpace: boolean;
  counts: Record<string, number>;
  message: string;
}

export interface WordRankGroup {
  rank: number;
  freq: number;
  words: string[];
}

export interface WordFreqSimulation {
  text: string;
  wlen: number;
  steps: WordFreqStep[];
  finalCounts: Record<string, number>;
  topRankGroups: WordRankGroup[];
}

export function generateWordFreqSteps(
  text: string,
  wlen: number,
  topN = 2
): WordFreqSimulation {
  const safeWlen = Math.max(1, Math.min(4, Math.round(wlen)));
  const safeText = text || '红烧肉甜咸适中 鱼汤鲜美 新鲜蔬菜鲜美';
  const counts: Record<string, number> = {};

  const steps: WordFreqStep[] = [
    {
      step: 0,
      line: 1,
      i: -1,
      word: '',
      skippedSpace: false,
      counts: {},
      message: `准备对长度 ${safeText.length} 的文本按 wlen = ${safeWlen} 进行切片 line[i:i+${safeWlen}] 统计词频`,
    },
  ];

  const limit = Math.max(0, safeText.length - safeWlen + 1);
  for (let i = 0; i < limit; i += 1) {
    const word = safeText.slice(i, i + safeWlen);
    const hasSpace = word.includes(' ');
    if (!hasSpace) {
      counts[word] = (counts[word] ?? 0) + 1;
      steps.push({
        step: steps.length,
        line: 4,
        i,
        word,
        skippedSpace: false,
        counts: { ...counts },
        message: `i=${i}：切片 "${word}" 不含空格 -> dic["${word}"] 累计为 ${counts[word]}`,
      });
    } else {
      steps.push({
        step: steps.length,
        line: 3,
        i,
        word,
        skippedSpace: true,
        counts: { ...counts },
        message: `i=${i}：切片 "${word}" 包含空格，跳过不计入词典`,
      });
    }
  }

  // Compute rank groups (supporting ties just like Zhejiang exam's findmax with m2 < freq < m1)
  const uniqueFreqs = Array.from(new Set(Object.values(counts))).sort((a, b) => b - a);
  const topRankGroups: WordRankGroup[] = uniqueFreqs.slice(0, Math.max(1, topN)).map((freq, idx) => ({
    rank: idx + 1,
    freq,
    words: Object.entries(counts)
      .filter(([, f]) => f === freq)
      .map(([w]) => w),
  }));

  return {
    text: safeText,
    wlen: safeWlen,
    steps,
    finalCounts: counts,
    topRankGroups,
  };
}

export interface ModCryptoItem {
  index: number;
  plain: number;
  encrypted: number;
  decrypted: number;
  encFormula: string;
  decFormula: string;
}

export function generateModCryptoSteps(values: number[], key: number): ModCryptoItem[] {
  const safeKey = ((Math.round(key) % 256) + 256) % 256;
  return values.map((v, idx) => {
    const plain = ((Math.round(v) % 256) + 256) % 256;
    const encrypted = (plain + safeKey) % 256;
    const decrypted = (encrypted + 256 - safeKey) % 256;
    return {
      index: idx,
      plain,
      encrypted,
      decrypted,
      encFormula: `(${plain} + ${safeKey}) % 256 = ${encrypted}`,
      decFormula: `(${encrypted} + 256 - ${safeKey}) % 256 = ${decrypted}`,
    };
  });
}

export type PollutantType = 'PM2.5' | 'PM10' | 'SO2' | 'NO2';
export type CityKey = '城市A' | '城市B';

export interface AirSampleRow {
  date: string;
  type: PollutantType;
  '城市A': number;
  '城市B': number;
}

// Deterministic 12-month air quality dataset calibrated so City A PM2.5 at threshold 34.6 has exact 5 months exceeding (matching 2023-01-T14)
export const AIR_QUALITY_MONTHLY: Record<PollutantType, Record<CityKey, number[]>> = {
  'PM2.5': {
    '城市A': [48.2, 41.5, 36.8, 31.2, 27.4, 22.1, 19.6, 21.8, 25.9, 32.4, 39.7, 45.8],
    '城市B': [42.0, 38.4, 33.1, 29.5, 25.0, 20.4, 18.2, 20.1, 24.3, 30.8, 36.2, 41.6],
  },
  PM10: {
    '城市A': [74.5, 68.0, 62.3, 55.1, 48.6, 39.2, 35.8, 38.4, 44.0, 54.6, 65.2, 71.9],
    '城市B': [69.1, 63.2, 57.4, 51.0, 44.3, 36.5, 33.1, 35.9, 41.2, 49.8, 60.4, 66.8],
  },
  SO2: {
    '城市A': [18.4, 16.2, 14.5, 12.1, 10.8, 9.4, 8.9, 9.2, 10.6, 13.0, 15.8, 17.9],
    '城市B': [16.0, 14.8, 13.2, 11.4, 10.1, 8.8, 8.2, 8.7, 9.9, 12.1, 14.4, 16.2],
  },
  NO2: {
    '城市A': [46.3, 39.1, 37.8, 33.5, 29.2, 25.4, 23.1, 24.8, 30.4, 36.9, 42.5, 47.2],
    '城市B': [41.5, 35.2, 34.0, 30.1, 26.8, 23.0, 21.4, 22.9, 27.5, 33.8, 38.6, 43.1],
  },
};

export const SAMPLE_DAY_CSV: AirSampleRow[] = [
  { date: '2022-01-01 08:00', type: 'PM2.5', '城市A': 46, '城市B': 40 },
  { date: '2022-01-01 08:00', type: 'PM10', '城市A': 72, '城市B': 66 },
  { date: '2022-01-01 08:00', type: 'SO2', '城市A': 18, '城市B': 15 },
  { date: '2022-01-01 12:00', type: 'PM2.5', '城市A': 50, '城市B': 44 },
  { date: '2022-01-01 12:00', type: 'NO2', '城市A': 45, '城市B': 41 },
  { date: '2022-01-01 16:00', type: 'PM2.5', '城市A': 49, '城市B': 42 },
];

export interface AirQualityStats {
  pollutant: PollutantType;
  city: CityKey;
  threshold: number;
  monthlyValues: number[];
  annualMean: number;
  exceedingMonths: number[]; // 1-indexed months (1..12)
  exceedingCount: number;
  filteredRows: AirSampleRow[];
  filteredMean: number;
}

export function computeAirQualityStats(
  pollutant: PollutantType,
  city: CityKey,
  threshold: number
): AirQualityStats {
  const monthlyValues = AIR_QUALITY_MONTHLY[pollutant][city];
  const sum = monthlyValues.reduce((a, b) => a + b, 0);
  const annualMean = Number((sum / monthlyValues.length).toFixed(1));
  const exceedingMonths: number[] = [];
  monthlyValues.forEach((v, idx) => {
    if (v > threshold) exceedingMonths.push(idx + 1);
  });

  const filteredRows = SAMPLE_DAY_CSV.filter((row) => row.type === pollutant);
  const filteredMean =
    filteredRows.length > 0
      ? Number(
          (
            filteredRows.reduce((acc, r) => acc + r[city], 0) / filteredRows.length
          ).toFixed(1)
        )
      : 0;

  return {
    pollutant,
    city,
    threshold,
    monthlyValues,
    annualMean,
    exceedingMonths,
    exceedingCount: exceedingMonths.length,
    filteredRows,
    filteredMean,
  };
}
