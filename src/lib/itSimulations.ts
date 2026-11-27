// Pure simulation engines for Zhejiang High School Information Technology (信息技术)

export interface BaseConversionResult {
  decimal: number;
  binary: string;
  bits: number[]; // 8-bit MSB to LSB
  hex: string;
  octal: string;
  weightsSum: string;
}

export function convertFromDecimal(value: number): BaseConversionResult {
  const clamped = Math.max(0, Math.min(255, Math.floor(Number.isFinite(value) ? value : 0)));
  const binary = clamped.toString(2).padStart(8, '0');
  const bits = binary.split('').map((b) => Number(b));
  const hex = clamped.toString(16).toUpperCase().padStart(2, '0');
  const octal = clamped.toString(8);

  const activeTerms: string[] = [];
  bits.forEach((bit, idx) => {
    if (bit === 1) {
      const power = 7 - idx;
      activeTerms.push(`2^${power}`);
    }
  });

  return {
    decimal: clamped,
    binary,
    bits,
    hex,
    octal,
    weightsSum: activeTerms.length > 0 ? activeTerms.join(' + ') : '0',
  };
}

export function toggleBitAt(currentDecimal: number, bitIndexFromMsb: number): number {
  const clamped = Math.max(0, Math.min(255, Math.floor(currentDecimal)));
  if (bitIndexFromMsb < 0 || bitIndexFromMsb > 7) return clamped;
  const mask = 1 << (7 - bitIndexFromMsb);
  return clamped ^ mask;
}

export interface MediaStorageResult {
  totalBits: number;
  totalBytes: number;
  kb: number;
  mb: number;
  formulaText: string;
}

export function calculateImageStorage(
  width: number,
  height: number,
  colorDepthBits: number
): MediaStorageResult {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const d = Math.max(1, Math.floor(colorDepthBits));
  const totalBits = w * h * d;
  const totalBytes = totalBits / 8;
  const kb = totalBytes / 1024;
  const mb = kb / 1024;
  return {
    totalBits,
    totalBytes,
    kb,
    mb,
    formulaText: `${w} × ${h} × ${d} bit ÷ 8 ÷ 1024 = ${kb.toFixed(2)} KB`,
  };
}

export function calculateAudioStorage(
  sampleRateHz: number,
  bitDepth: number,
  channels: number,
  durationSec: number
): MediaStorageResult {
  const sr = Math.max(1000, Math.floor(sampleRateHz));
  const bd = Math.max(8, Math.floor(bitDepth));
  const ch = Math.max(1, Math.floor(channels));
  const dur = Math.max(1, Math.floor(durationSec));
  const totalBits = sr * bd * ch * dur;
  const totalBytes = totalBits / 8;
  const kb = totalBytes / 1024;
  const mb = kb / 1024;
  return {
    totalBits,
    totalBytes,
    kb,
    mb,
    formulaText: `${sr} Hz × ${bd} bit × ${ch} 声道 × ${dur} s ÷ 8 ÷ 1024 = ${kb.toFixed(2)} KB`,
  };
}

// ============================================================================
// Algorithm Step-Trace Generators (Binary Search, Bubble Sort, Selection Sort)
// ============================================================================

export interface AlgorithmStep {
  array: number[];
  codeLine: number; // 1-indexed line matching Python snippet
  description: string;
  pointers: Record<string, number>; // e.g., { i: 0, j: 7, m: 3 }
  highlightedIndices: number[];
  sortedIndices: number[];
  foundIndex: number | null;
  comparisons: number;
  swaps: number;
  done: boolean;
}

export function generateBinarySearchSteps(sortedArr: number[], key: number): AlgorithmStep[] {
  const arr = [...sortedArr].sort((a, b) => a - b);
  const steps: AlgorithmStep[] = [];
  let i = 0;
  let j = arr.length - 1;
  let comparisons = 0;

  steps.push({
    array: [...arr],
    codeLine: 1,
    description: `初始化查找区间：i = 0，j = ${j}，目标值 key = ${key}`,
    pointers: { i, j },
    highlightedIndices: [],
    sortedIndices: [],
    foundIndex: null,
    comparisons,
    swaps: 0,
    done: false,
  });

  while (i <= j) {
    const m = Math.floor((i + j) / 2);
    steps.push({
      array: [...arr],
      codeLine: 3,
      description: `计算中点 m = (${i} + ${j}) // 2 = ${m}，当前 d[m] = ${arr[m]}`,
      pointers: { i, j, m },
      highlightedIndices: [m],
      sortedIndices: [],
      foundIndex: null,
      comparisons,
      swaps: 0,
      done: false,
    });

    comparisons += 1;
    if (arr[m] === key) {
      steps.push({
        array: [...arr],
        codeLine: 5,
        description: `命中目标！d[${m}] == ${key}，共比较 ${comparisons} 次，结束查找`,
        pointers: { i, j, m },
        highlightedIndices: [m],
        sortedIndices: [],
        foundIndex: m,
        comparisons,
        swaps: 0,
        done: true,
      });
      return steps;
    } else if (key < arr[m]) {
      const nextJ = m - 1;
      steps.push({
        array: [...arr],
        codeLine: 7,
        description: `key (${key}) < d[${m}] (${arr[m]})，目标在左半区，更新 j = m - 1 = ${nextJ}`,
        pointers: { i, j: nextJ, m },
        highlightedIndices: [m],
        sortedIndices: [],
        foundIndex: null,
        comparisons,
        swaps: 0,
        done: false,
      });
      j = nextJ;
    } else {
      const nextI = m + 1;
      steps.push({
        array: [...arr],
        codeLine: 9,
        description: `key (${key}) > d[${m}] (${arr[m]})，目标在右半区，更新 i = m + 1 = ${nextI}`,
        pointers: { i: nextI, j, m },
        highlightedIndices: [m],
        sortedIndices: [],
        foundIndex: null,
        comparisons,
        swaps: 0,
        done: false,
      });
      i = nextI;
    }
  }

  steps.push({
    array: [...arr],
    codeLine: 10,
    description: `此时 i (${i}) > j (${j})，查找区间为空，未找到 ${key}（共比较 ${comparisons} 次）`,
    pointers: { i, j },
    highlightedIndices: [],
    sortedIndices: [],
    foundIndex: null,
    comparisons,
    swaps: 0,
    done: true,
  });

  return steps;
}

export function generateBubbleSortSteps(initialArr: number[]): AlgorithmStep[] {
  const arr = [...initialArr];
  const n = arr.length;
  const steps: AlgorithmStep[] = [];
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;

  steps.push({
    array: [...arr],
    codeLine: 1,
    description: `准备对 ${n} 个元素进行冒泡排序（升序，每趟将最小值向前冒泡至位置 i）`,
    pointers: {},
    highlightedIndices: [],
    sortedIndices: [],
    foundIndex: null,
    comparisons,
    swaps,
    done: false,
  });

  // Zhejiang exam classic bottom-up bubble sort: i from 0 to n-2, j from n-1 down to i+1
  for (let i = 0; i < n - 1; i++) {
    for (let j = n - 1; j > i; j--) {
      comparisons += 1;
      steps.push({
        array: [...arr],
        codeLine: 3,
        description: `第 ${i + 1} 趟：比较 d[${j}] (${arr[j]}) 与 d[${j - 1}] (${arr[j - 1]})`,
        pointers: { i, j },
        highlightedIndices: [j, j - 1],
        sortedIndices: [...sorted],
        foundIndex: null,
        comparisons,
        swaps,
        done: false,
      });

      if (arr[j] < arr[j - 1]) {
        const tmp = arr[j];
        arr[j] = arr[j - 1];
        arr[j - 1] = tmp;
        swaps += 1;
        steps.push({
          array: [...arr],
          codeLine: 4,
          description: `d[${j}] < d[${j - 1}]，交换相邻两元素（累计交换 ${swaps} 次）`,
          pointers: { i, j },
          highlightedIndices: [j, j - 1],
          sortedIndices: [...sorted],
          foundIndex: null,
          comparisons,
          swaps,
          done: false,
        });
      }
    }
    sorted.push(i);
  }
  sorted.push(n - 1);

  steps.push({
    array: [...arr],
    codeLine: 5,
    description: `冒泡排序完成！共比较 ${comparisons} 次，交换 ${swaps} 次`,
    pointers: {},
    highlightedIndices: [],
    sortedIndices: sorted,
    foundIndex: null,
    comparisons,
    swaps,
    done: true,
  });

  return steps;
}

export function generateSelectionSortSteps(initialArr: number[]): AlgorithmStep[] {
  const arr = [...initialArr];
  const n = arr.length;
  const steps: AlgorithmStep[] = [];
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;

  steps.push({
    array: [...arr],
    codeLine: 1,
    description: `准备进行选择排序：每趟在未排序区找最小值下标 k，再与 i 交换`,
    pointers: {},
    highlightedIndices: [],
    sortedIndices: [],
    foundIndex: null,
    comparisons,
    swaps,
    done: false,
  });

  for (let i = 0; i < n - 1; i++) {
    let k = i;
    steps.push({
      array: [...arr],
      codeLine: 2,
      description: `第 ${i + 1} 趟开始：假设最小元素下标 k = ${i} (值 ${arr[k]})`,
      pointers: { i, k },
      highlightedIndices: [k],
      sortedIndices: [...sorted],
      foundIndex: null,
      comparisons,
      swaps,
      done: false,
    });

    for (let j = i + 1; j < n; j++) {
      comparisons += 1;
      steps.push({
        array: [...arr],
        codeLine: 4,
        description: `比较 d[${j}] (${arr[j]}) 与当前最小值 d[${k}] (${arr[k]})`,
        pointers: { i, k, j },
        highlightedIndices: [k, j],
        sortedIndices: [...sorted],
        foundIndex: null,
        comparisons,
        swaps,
        done: false,
      });

      if (arr[j] < arr[k]) {
        k = j;
        steps.push({
          array: [...arr],
          codeLine: 5,
          description: `发现更小值！更新最小值下标 k = ${k} (值 ${arr[k]})`,
          pointers: { i, k, j },
          highlightedIndices: [k],
          sortedIndices: [...sorted],
          foundIndex: null,
          comparisons,
          swaps,
          done: false,
        });
      }
    }

    if (k !== i) {
      const tmp = arr[i];
      arr[i] = arr[k];
      arr[k] = tmp;
      swaps += 1;
      steps.push({
        array: [...arr],
        codeLine: 7,
        description: `k (${k}) != i (${i})，交换 d[${i}] 与 d[${k}]`,
        pointers: { i, k },
        highlightedIndices: [i, k],
        sortedIndices: [...sorted],
        foundIndex: null,
        comparisons,
        swaps,
        done: false,
      });
    }
    sorted.push(i);
  }
  sorted.push(n - 1);

  steps.push({
    array: [...arr],
    codeLine: 8,
    description: `选择排序完成！共比较 ${comparisons} 次，交换 ${swaps} 次`,
    pointers: {},
    highlightedIndices: [],
    sortedIndices: sorted,
    foundIndex: null,
    comparisons,
    swaps,
    done: true,
  });

  return steps;
}

// ============================================================================
// Data Structures: Array-Simulated Linked List, Stack LIFO Validator, Queue
// ============================================================================

export interface LinkedListNode {
  data: string;
  next: number; // -1 represents None / end of list
}

export interface ArrayLinkedListState {
  nodes: LinkedListNode[];
  head: number;
}

export function traverseArrayLinkedList(state: ArrayLinkedListState): number[] {
  const order: number[] = [];
  const visited = new Set<number>();
  let curr = state.head;
  while (curr !== -1 && curr >= 0 && curr < state.nodes.length && !visited.has(curr)) {
    visited.add(curr);
    order.push(curr);
    curr = state.nodes[curr].next;
  }
  return order;
}

export function insertAfterNode(
  state: ArrayLinkedListState,
  targetIdx: number,
  newValue: string
): ArrayLinkedListState {
  if (targetIdx < 0 || targetIdx >= state.nodes.length) return state;
  const newIndex = state.nodes.length;
  const nextNodes = state.nodes.map((n) => ({ ...n }));
  const oldNext = nextNodes[targetIdx].next;
  nextNodes.push({ data: newValue, next: oldNext });
  nextNodes[targetIdx].next = newIndex;
  return {
    head: state.head,
    nodes: nextNodes,
  };
}

export function deleteNodeByIndex(
  state: ArrayLinkedListState,
  targetIdx: number
): ArrayLinkedListState {
  if (state.head === -1) return state;
  const nextNodes = state.nodes.map((n) => ({ ...n }));
  if (state.head === targetIdx) {
    return {
      head: nextNodes[targetIdx].next,
      nodes: nextNodes,
    };
  }
  let curr = state.head;
  const visited = new Set<number>();
  while (curr !== -1 && !visited.has(curr)) {
    visited.add(curr);
    if (nextNodes[curr].next === targetIdx) {
      nextNodes[curr].next = nextNodes[targetIdx].next;
      break;
    }
    curr = nextNodes[curr].next;
  }
  return {
    head: state.head,
    nodes: nextNodes,
  };
}

export interface StackValidationStep {
  action: string;
  stack: string[];
  output: string[];
  remainingInput: string[];
}

export interface StackValidationResult {
  valid: boolean;
  reason: string;
  steps: StackValidationStep[];
}

export function validateStackPopSequence(
  pushOrder: string[],
  targetPopOrder: string[]
): StackValidationResult {
  if (pushOrder.length !== targetPopOrder.length) {
    return {
      valid: false,
      reason: '出栈序列长度与入栈序列不一致',
      steps: [],
    };
  }

  const stack: string[] = [];
  const output: string[] = [];
  const steps: StackValidationStep[] = [];
  let pushIdx = 0;

  for (const target of targetPopOrder) {
    while ((stack.length === 0 || stack[stack.length - 1] !== target) && pushIdx < pushOrder.length) {
      const item = pushOrder[pushIdx++];
      stack.push(item);
      steps.push({
        action: `元素 ${item} 入栈 (push)`,
        stack: [...stack],
        output: [...output],
        remainingInput: pushOrder.slice(pushIdx),
      });
    }

    if (stack[stack.length - 1] === target) {
      stack.pop();
      output.push(target);
      steps.push({
        action: `栈顶匹配 ${target}，出栈 (pop)`,
        stack: [...stack],
        output: [...output],
        remainingInput: pushOrder.slice(pushIdx),
      });
    } else {
      return {
        valid: false,
        reason: `期望出栈 "${target}"，但所有元素已入栈且当前栈顶为 "${stack[stack.length - 1]}"，违背后进先出(LIFO)规律`,
        steps,
      };
    }
  }

  return {
    valid: true,
    reason: '完全符合栈的“后进先出 (LIFO)”规律，是合法的出栈序列！',
    steps,
  };
}

// ============================================================================
// Binary Tree Engine (1-D Array Representation, Traversals & Metrics)
// ============================================================================

export interface BinaryTreeMetrics {
  totalNodes: number;
  leafNodes: number;
  degree1Nodes: number;
  degree2Nodes: number;
  height: number;
  isComplete: boolean;
  preorder: number[];
  inorder: number[];
  postorder: number[];
  levelorder: number[];
}

export function analyzeBinaryTree(nodes: (string | null)[]): BinaryTreeMetrics {
  const exists = (idx: number) => idx < nodes.length && nodes[idx] !== null;

  const preorder: number[] = [];
  const inorder: number[] = [];
  const postorder: number[] = [];
  const levelorder: number[] = [];

  function dfsPre(idx: number) {
    if (!exists(idx)) return;
    preorder.push(idx);
    dfsPre(2 * idx + 1);
    dfsPre(2 * idx + 2);
  }
  function dfsIn(idx: number) {
    if (!exists(idx)) return;
    dfsIn(2 * idx + 1);
    inorder.push(idx);
    dfsIn(2 * idx + 2);
  }
  function dfsPost(idx: number) {
    if (!exists(idx)) return;
    dfsPost(2 * idx + 1);
    dfsPost(2 * idx + 2);
    postorder.push(idx);
  }

  if (exists(0)) {
    dfsPre(0);
    dfsIn(0);
    dfsPost(0);

    const queue = [0];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      levelorder.push(curr);
      if (exists(2 * curr + 1)) queue.push(2 * curr + 1);
      if (exists(2 * curr + 2)) queue.push(2 * curr + 2);
    }
  }

  let totalNodes = 0;
  let leafNodes = 0;
  let degree1Nodes = 0;
  let degree2Nodes = 0;
  let maxDepth = 0;

  for (const idx of levelorder) {
    totalNodes += 1;
    const left = exists(2 * idx + 1);
    const right = exists(2 * idx + 2);
    if (!left && !right) leafNodes += 1;
    else if (left && right) degree2Nodes += 1;
    else degree1Nodes += 1;

    const depth = Math.floor(Math.log2(idx + 1)) + 1;
    if (depth > maxDepth) maxDepth = depth;
  }

  // Complete binary tree check: every index from 0 .. totalNodes - 1 must exist
  let isComplete = totalNodes > 0;
  for (let i = 0; i < totalNodes; i++) {
    if (!exists(i)) {
      isComplete = false;
      break;
    }
  }

  return {
    totalNodes,
    leafNodes,
    degree1Nodes,
    degree2Nodes,
    height: maxDepth,
    isComplete,
    preorder,
    inorder,
    postorder,
    levelorder,
  };
}

// ============================================================================
// IPv4 & Subnet Mask Network Address Calculator
// ============================================================================

export interface SubnetCalcResult {
  valid: boolean;
  ipBinary: string;
  maskBinary: string;
  networkAddress: string;
  networkBinary: string;
  sameSubnetWithPeer?: boolean;
}

export function parseIpv4(ip: string): number[] | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => {
    if (!/^\d{1,3}$/.test(p)) return NaN;
    return Number(p);
  });
  if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
  return nums;
}

export function calculateSubnet(ipStr: string, maskStr: string, peerIpStr?: string): SubnetCalcResult {
  const ip = parseIpv4(ipStr);
  const mask = parseIpv4(maskStr);
  if (!ip || !mask) {
    return {
      valid: false,
      ipBinary: '',
      maskBinary: '',
      networkAddress: '格式无效',
      networkBinary: '',
    };
  }

  const net = ip.map((octet, idx) => octet & mask[idx]);
  let sameSubnetWithPeer: boolean | undefined;

  if (peerIpStr) {
    const peer = parseIpv4(peerIpStr);
    if (peer) {
      const peerNet = peer.map((octet, idx) => octet & mask[idx]);
      sameSubnetWithPeer = peerNet.every((v, idx) => v === net[idx]);
    }
  }

  return {
    valid: true,
    ipBinary: ip.map((n) => n.toString(2).padStart(8, '0')).join('.'),
    maskBinary: mask.map((n) => n.toString(2).padStart(8, '0')).join('.'),
    networkAddress: net.join('.'),
    networkBinary: net.map((n) => n.toString(2).padStart(8, '0')).join('.'),
    sameSubnetWithPeer,
  };
}

// ============================================================================
// 6 Exam-Standard Array-Simulated Linked List Algorithms (插入/删除/去重/合并计数/归并/排序)
// ============================================================================

export type LinkedListAlgoType = 'insert' | 'delete' | 'dedup' | 'combine' | 'merge' | 'sort';

export interface NumericListNode {
  data: number;
  next: number;
  count?: number;
}

export interface LinkedListAlgoHead {
  label: string;
  index: number;
  color: 'blue' | 'teal' | 'purple';
}

export interface LinkedListAlgoStep {
  nodes: NumericListNode[];
  heads: LinkedListAlgoHead[];
  pointers: Record<string, number>;
  modifiedIndices: number[];
  removedIndices: number[];
  codeLine: number;
  description: string;
  done: boolean;
}

export interface LinkedListAlgoTemplate {
  id: LinkedListAlgoType;
  title: string;
  shortTitle: string;
  examFreq: string;
  examPitfall: string;
  codeLines: string[];
}

export const LINKED_LIST_ALGO_TEMPLATES: Record<LinkedListAlgoType, LinkedListAlgoTemplate> = {
  insert: {
    id: 'insert',
    title: '有序链表按值插入（含头插边界）',
    shortTitle: '1. 有序插入',
    examFreq: '高频必考 · 选必1综合题',
    examPitfall: '先找前驱 q 和后继 p；一定先连新节点后继 a[new][1]=p，再改前驱 a[q][1]=new！若插在表头须更新 head。',
    codeLines: [
      'p, q = head, -1                      # p指向当前节点，q记录前驱',
      'while p != -1 and a[p][0] < x:       # 寻找第一个 >= x 的位置',
      '    q, p = p, a[p][1]                # 双指针同步后移',
      'a.append([x, p])                     # 追加新节点并指向后继 p',
      'new_idx = len(a) - 1                 # 新节点物理下标',
      'if p == head: head = new_idx         # 情况1：插在头节点之前',
      'else: a[q][1] = new_idx              # 情况2：前驱 q 指向新节点',
    ],
  },
  delete: {
    id: 'delete',
    title: '链表按值删除（双指针断链）',
    shortTitle: '2. 节点删除',
    examFreq: '高频必考 · 选必1综合题',
    examPitfall: '删除并不是把数组元素 pop 掉，而是把前驱指针改为 a[q][1] = a[p][1] 跳过 p！删头节点时改为 head = a[head][1]。',
    codeLines: [
      'p, q = head, -1                      # p遍历查找，q始终是p的前驱',
      'while p != -1 and a[p][0] != x:      # 查找值为 x 的目标节点',
      '    q, p = p, a[p][1]                # 未命中则同步后移',
      'if p != -1:                          # 找到待删除节点 p',
      '    if p == head: head = a[p][1]     # 删头节点：更新 head',
      '    else: a[q][1] = a[p][1]          # 删中间/尾节点：前驱跳过 p',
    ],
  },
  dedup: {
    id: 'dedup',
    title: '有序链表去重（相邻节点比较）',
    shortTitle: '3. 有序去重',
    examFreq: '浙江选考压轴高频题型',
    examPitfall: '极易出错！当发现 a[p][0] == a[nxt][0] 并删除 nxt 后，指针 p 绝对不能后移（应对连续 3 个相同值）！只有不相等时才 p = a[p][1]。',
    codeLines: [
      'p = head                             # 从有序链表表头出发',
      'while p != -1 and a[p][1] != -1:     # 确保 p 和后继节点均存在',
      '    nxt = a[p][1]                    # 取出下一个节点下标',
      '    if a[p][0] == a[nxt][0]:         # 若与后继值重复',
      '        a[p][1] = a[nxt][1]          # 跳过 nxt，p 保持不动继续查！',
      '    else:',
      '        p = a[p][1]                  # 不重复才后移指针 p',
    ],
  },
  combine: {
    id: 'combine',
    title: '有序链表相同数据合并计数（值 + 个数累加）',
    shortTitle: '4. 相同数据合并',
    examFreq: '浙江选考高频 · 频次统计/行程压缩',
    examPitfall:
      '节点采用三元组 a[i] = [数据值, 个数, next指针]！发现 a[p][0] == a[nxt][0] 时，先累加个数 a[p][1] += a[nxt][1]，再断链跳过 a[p][2] = a[nxt][2]，且指针 p 保持不动继续检查后续是否还有相同值！',
    codeLines: [
      'p = head                         # 节点: [值, 个数, next]',
      'while p != -1 and a[p][2] != -1: # p和后继均存在',
      '    nxt = a[p][2]                # 取后继物理下标',
      '    if a[p][0] == a[nxt][0]:     # 相邻数据值相同',
      '        a[p][1] += a[nxt][1]     # 累加个数到节点 p',
      '        a[p][2] = a[nxt][2]      # 断链跳过，p 不后移!',
      '    else:',
      '        p = a[p][2]              # 值不同才后移指针 p',
    ],
  },
  merge: {
    id: 'merge',
    title: '两条有序链表归并（二路归并）',
    shortTitle: '5. 有序归并',
    examFreq: '浙江近年压轴编程大题',
    examPitfall: '用虚拟尾指针或先定新表头，每次比较 a[p1][0] 与 a[p2][0] 取较小者接到 tail 后面；循环结束后把未空的那条链整段挂上！',
    codeLines: [
      'p1, p2 = h1, h2                      # 双指针分别指向两表表头',
      'h3 = tail = -1                       # 新链表头尾指针初始化为空',
      'while p1 != -1 and p2 != -1:         # 两条链均未遍历完',
      '    if a[p1][0] <= a[p2][0]:         # 选较小节点摘下',
      '        pick, p1 = p1, a[p1][1]',
      '    else:',
      '        pick, p2 = p2, a[p2][1]',
      '    if h3 == -1: h3 = tail = pick    # 首个节点定为新表头',
      '    else: a[tail][1], tail = pick, pick',
      'rest = p1 if p1 != -1 else p2        # 拼接剩余未走完的链表',
      'if tail != -1: a[tail][1] = rest',
    ],
  },
  sort: {
    id: 'sort',
    title: '链表直接插入排序（重建有序指针）',
    shortTitle: '6. 链表排序',
    examFreq: '浙江选考高分拉分题型',
    examPitfall: '切忌在循环中覆盖 cur 的后继！必须先暂存 nxt = a[cur][1]，再把 cur 摘下插入有序链 sorted_h，最后令 cur = nxt。',
    codeLines: [
      'sorted_h, cur = -1, head             # 已排序链为空，cur扫原链表',
      'while cur != -1:',
      '    nxt = a[cur][1]                  # 先保存原链表下一个节点！',
      '    p, q = sorted_h, -1              # 在有序链中找插入位置',
      '    while p != -1 and a[p][0] < a[cur][0]:',
      '        q, p = p, a[p][1]',
      '    a[cur][1] = p                    # cur 指向后继 p',
      '    if q == -1: sorted_h = cur       # 插到有序链最前面',
      '    else: a[q][1] = cur              # 插到 q 之后',
      '    cur = nxt                        # 继续处理原链表下一节点',
    ],
  },
};

function cloneNodes(nodes: NumericListNode[]): NumericListNode[] {
  return nodes.map((n) => ({ ...n }));
}

export function traverseNumericChain(nodes: NumericListNode[], head: number): number[] {
  const res: number[] = [];
  const seen = new Set<number>();
  let curr = head;
  while (curr !== -1 && curr >= 0 && curr < nodes.length && !seen.has(curr)) {
    seen.add(curr);
    res.push(curr);
    curr = nodes[curr].next;
  }
  return res;
}

export function generateLinkedListAlgoSteps(algo: LinkedListAlgoType): LinkedListAlgoStep[] {
  const steps: LinkedListAlgoStep[] = [];

  if (algo === 'insert') {
    // Sorted chain: 12(0) -> 25(2) -> 40(1) -> 58(3), insert x = 32
    const nodes: NumericListNode[] = [
      { data: 12, next: 2 },
      { data: 40, next: 3 },
      { data: 25, next: 1 },
      { data: 58, next: -1 },
    ];
    let head = 0;
    const x = 32;
    let p = head;
    let q = -1;

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p, q },
      modifiedIndices: [],
      removedIndices: [],
      codeLine: 1,
      description: `目标：向升序链表插入 x = ${x}。初始化 p = head(${head})，前驱 q = -1`,
      done: false,
    });

    while (p !== -1 && nodes[p].data < x) {
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [{ label: 'head', index: head, color: 'blue' }],
        pointers: { p, q },
        modifiedIndices: [],
        removedIndices: [],
        codeLine: 2,
        description: `比较 a[${p}][0] = ${nodes[p].data} < ${x}，未到插入点，准备继续后移`,
        done: false,
      });
      q = p;
      p = nodes[p].next;
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [{ label: 'head', index: head, color: 'blue' }],
        pointers: { p, q },
        modifiedIndices: [],
        removedIndices: [],
        codeLine: 3,
        description: `双指针后移：前驱 q = ${q} (值 ${nodes[q].data})，当前 p = ${p}${p !== -1 ? ` (值 ${nodes[p].data})` : ''}`,
        done: false,
      });
    }

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p, q },
      modifiedIndices: [],
      removedIndices: [],
      codeLine: 2,
      description: `发现 a[${p}][0] = ${nodes[p].data} >= ${x}，循环结束！确定插入在 q(${q}) 与 p(${p}) 之间`,
      done: false,
    });

    const newIdx = nodes.length;
    nodes.push({ data: x, next: p });
    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p, q, new: newIdx },
      modifiedIndices: [newIdx],
      removedIndices: [],
      codeLine: 4,
      description: `先连后：在数组末尾追加新节点 [${newIdx}] = [${x}, ${p}]，指向后继节点 ${p}`,
      done: false,
    });

    if (p === head) {
      head = newIdx;
    } else {
      nodes[q].next = newIdx;
    }
    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { q, new: newIdx, p },
      modifiedIndices: [q, newIdx],
      removedIndices: [],
      codeLine: 7,
      description: `再断前：令前驱 a[${q}][1] = ${newIdx}！物理数组其它元素纹丝不动，插入完成！`,
      done: true,
    });

    return steps;
  }

  if (algo === 'delete') {
    // Chain: 15(0) -> 28(3) -> 36(1) -> 50(2), delete x = 36 (idx 1)
    const nodes: NumericListNode[] = [
      { data: 15, next: 3 },
      { data: 36, next: 2 },
      { data: 50, next: -1 },
      { data: 28, next: 1 },
    ];
    const head = 0;
    const x = 36;
    let p = head;
    let q = -1;

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p, q },
      modifiedIndices: [],
      removedIndices: [],
      codeLine: 1,
      description: `目标：删除值为 x = ${x} 的节点。初始化 p = head(0)，前驱 q = -1`,
      done: false,
    });

    while (p !== -1 && nodes[p].data !== x) {
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [{ label: 'head', index: head, color: 'blue' }],
        pointers: { p, q },
        modifiedIndices: [],
        removedIndices: [],
        codeLine: 2,
        description: `检查 a[${p}][0] = ${nodes[p].data} != ${x}，不是目标节点`,
        done: false,
      });
      q = p;
      p = nodes[p].next;
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [{ label: 'head', index: head, color: 'blue' }],
        pointers: { p, q },
        modifiedIndices: [],
        removedIndices: [],
        codeLine: 3,
        description: `指针后移：q = ${q} (值 ${nodes[q].data})，p = ${p} (值 ${nodes[p].data})`,
        done: false,
      });
    }

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p, q },
      modifiedIndices: [p],
      removedIndices: [],
      codeLine: 4,
      description: `命中目标！a[${p}][0] == ${x}，前驱为 q = ${q}，准备执行断链跳过`,
      done: false,
    });

    const skippedNext = nodes[p].next;
    nodes[q].next = skippedNext;
    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { q, p },
      modifiedIndices: [q],
      removedIndices: [p],
      codeLine: 6,
      description: `核心断链：a[${q}][1] = a[${p}][1] = ${skippedNext}！下标 [${p}] 仍留在数组中，但已从逻辑链表移除！`,
      done: true,
    });

    return steps;
  }

  if (algo === 'dedup') {
    // Sorted chain with consecutive triple duplicate: 10(0) -> 20(1) -> 20(2) -> 20(4) -> 35(3)
    const nodes: NumericListNode[] = [
      { data: 10, next: 1 },
      { data: 20, next: 2 },
      { data: 20, next: 4 },
      { data: 35, next: -1 },
      { data: 20, next: 3 },
    ];
    const head = 0;
    const removed: number[] = [];
    let p = head;

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p },
      modifiedIndices: [],
      removedIndices: [],
      codeLine: 1,
      description: '有序链表含连续重复值 20→20→20！初始化指针 p = head(0)',
      done: false,
    });

    while (p !== -1 && nodes[p].next !== -1) {
      const nxt = nodes[p].next;
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [{ label: 'head', index: head, color: 'blue' }],
        pointers: { p, nxt },
        modifiedIndices: [],
        removedIndices: [...removed],
        codeLine: 3,
        description: `比较当前节点 a[${p}][0]=${nodes[p].data} 与后继 nxt=[${nxt}] 值 ${nodes[nxt].data}`,
        done: false,
      });

      if (nodes[p].data === nodes[nxt].data) {
        nodes[p].next = nodes[nxt].next;
        removed.push(nxt);
        steps.push({
          nodes: cloneNodes(nodes),
          heads: [{ label: 'head', index: head, color: 'blue' }],
          pointers: { p },
          modifiedIndices: [p],
          removedIndices: [...removed],
          codeLine: 5,
          description: `相等去重！修改 a[${p}][1] = ${nodes[p].next} 跳过重复节点 [${nxt}]，注意 p 留在 [${p}] 不后移！`,
          done: false,
        });
      } else {
        p = nodes[p].next;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: [{ label: 'head', index: head, color: 'blue' }],
          pointers: { p },
          modifiedIndices: [],
          removedIndices: [...removed],
          codeLine: 7,
          description: `值不相等，安全后移指针 p = ${p} (值 ${nodes[p].data})`,
          done: false,
        });
      }
    }

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p },
      modifiedIndices: [],
      removedIndices: [...removed],
      codeLine: 2,
      description: '已达链表尾部，有序链表去重完成！结果：10 → 20 → 35（连续 3 个 20 仅留 1 个）',
      done: true,
    });

    return steps;
  }

  if (algo === 'combine') {
    // Sorted chain with consecutive runs: 1(×1) -> 1(×1) -> 1(×1) -> 3(×1) -> 3(×1) -> 5(×1)
    // Logical order: [0](1,1) -> [2](1,1) -> [1](1,1) -> [4](3,1) -> [5](3,1) -> [3](5,1)
    const nodes: NumericListNode[] = [
      { data: 1, count: 1, next: 2 },
      { data: 1, count: 1, next: 4 },
      { data: 1, count: 1, next: 1 },
      { data: 5, count: 1, next: -1 },
      { data: 3, count: 1, next: 5 },
      { data: 3, count: 1, next: 3 },
    ];
    const head = 0;
    const removed: number[] = [];
    let p = head;

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p },
      modifiedIndices: [],
      removedIndices: [],
      codeLine: 1,
      description: '初始链表含连续相同数据：1(×1)→1(×1)→1(×1)→3(×1)→3(×1)→5(×1)。初始化指针 p = head(0)',
      done: false,
    });

    while (p !== -1 && nodes[p].next !== -1) {
      const nxt = nodes[p].next;
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [{ label: 'head', index: head, color: 'blue' }],
        pointers: { p, nxt },
        modifiedIndices: [],
        removedIndices: [...removed],
        codeLine: 3,
        description: `比较当前节点 a[${p}][0]=${nodes[p].data} (个数 ${nodes[p].count}) 与后继 nxt=[${nxt}] 值 ${nodes[nxt].data} (个数 ${nodes[nxt].count})`,
        done: false,
      });

      if (nodes[p].data === nodes[nxt].data) {
        const prevCount = nodes[p].count ?? 1;
        const addCount = nodes[nxt].count ?? 1;
        nodes[p].count = prevCount + addCount;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: [{ label: 'head', index: head, color: 'blue' }],
          pointers: { p, nxt },
          modifiedIndices: [p],
          removedIndices: [...removed],
          codeLine: 5,
          description: `数据相同（均为 ${nodes[p].data}）！先累加个数：a[${p}][1] = ${prevCount} + ${addCount} = ${nodes[p].count}`,
          done: false,
        });

        nodes[p].next = nodes[nxt].next;
        removed.push(nxt);
        steps.push({
          nodes: cloneNodes(nodes),
          heads: [{ label: 'head', index: head, color: 'blue' }],
          pointers: { p },
          modifiedIndices: [p],
          removedIndices: [...removed],
          codeLine: 6,
          description: `再断链跳过重复节点 [${nxt}]：令 a[${p}][2] = ${nodes[p].next}，注意 p 留在 [${p}] 不后移以继续合并后续相同值！`,
          done: false,
        });
      } else {
        p = nodes[p].next;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: [{ label: 'head', index: head, color: 'blue' }],
          pointers: { p },
          modifiedIndices: [],
          removedIndices: [...removed],
          codeLine: 8,
          description: `相邻值不相同，当前数值合并完毕，安全后移指针 p = ${p} (值 ${nodes[p].data})`,
          done: false,
        });
      }
    }

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: 'head', index: head, color: 'blue' }],
      pointers: { p },
      modifiedIndices: [],
      removedIndices: [...removed],
      codeLine: 2,
      description: '已达链表尾部，相同数据合并计数完成！结果：1(个数3) → 3(个数2) → 5(个数1)！',
      done: true,
    });

    return steps;
  }

  if (algo === 'merge') {
    // Two sorted lists sharing one physical 2D array `a`:
    // List 1 (h1 = 0): 10(0) -> 28(1) -> 45(2)
    // List 2 (h2 = 3): 16(3) -> 32(4) -> 50(5)
    const nodes: NumericListNode[] = [
      { data: 10, next: 1 },
      { data: 28, next: 2 },
      { data: 45, next: -1 },
      { data: 16, next: 4 },
      { data: 32, next: 5 },
      { data: 50, next: -1 },
    ];
    let p1 = 0;
    let p2 = 3;
    let h3 = -1;
    let tail = -1;

    const makeHeads = (): LinkedListAlgoHead[] => {
      const list: LinkedListAlgoHead[] = [];
      if (h3 !== -1) list.push({ label: '合并链 h3', index: h3, color: 'purple' });
      if (p1 !== -1) list.push({ label: '剩余链1 (p1)', index: p1, color: 'blue' });
      if (p2 !== -1) list.push({ label: '剩余链2 (p2)', index: p2, color: 'teal' });
      return list;
    };

    steps.push({
      nodes: cloneNodes(nodes),
      heads: [
        { label: '链1 (h1)', index: 0, color: 'blue' },
        { label: '链2 (h2)', index: 3, color: 'teal' },
      ],
      pointers: { p1, p2 },
      modifiedIndices: [],
      removedIndices: [],
      codeLine: 1,
      description: '二路归并开始：链1 = 10→28→45，链2 = 16→32→50，双指针 p1=0、p2=3 就位',
      done: false,
    });

    while (p1 !== -1 && p2 !== -1) {
      const v1 = nodes[p1].data;
      const v2 = nodes[p2].data;
      let pick: number;
      if (v1 <= v2) {
        pick = p1;
        p1 = nodes[p1].next;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: makeHeads(),
          pointers: { pick, p1, p2, ...(tail !== -1 ? { tail } : {}) },
          modifiedIndices: [pick],
          removedIndices: [],
          codeLine: 5,
          description: `比较 ${v1} <= ${v2}，摘下链1节点 [${pick}](${v1})，p1 后移至 ${p1}`,
          done: false,
        });
      } else {
        pick = p2;
        p2 = nodes[p2].next;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: makeHeads(),
          pointers: { pick, p1, p2, ...(tail !== -1 ? { tail } : {}) },
          modifiedIndices: [pick],
          removedIndices: [],
          codeLine: 7,
          description: `比较 ${v1} > ${v2}，摘下链2节点 [${pick}](${v2})，p2 后移至 ${p2}`,
          done: false,
        });
      }

      nodes[pick].next = -1;
      if (h3 === -1) {
        h3 = pick;
        tail = pick;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: makeHeads(),
          pointers: { tail, p1, p2 },
          modifiedIndices: [pick],
          removedIndices: [],
          codeLine: 8,
          description: `首个摘下节点 [${pick}](${nodes[pick].data}) 成为合并链表头 h3 = tail = ${pick}`,
          done: false,
        });
      } else {
        const prevTail = tail;
        nodes[tail].next = pick;
        tail = pick;
        steps.push({
          nodes: cloneNodes(nodes),
          heads: makeHeads(),
          pointers: { tail, p1, p2 },
          modifiedIndices: [prevTail, tail],
          removedIndices: [],
          codeLine: 9,
          description: `尾插连接：令 a[${prevTail}][1] = ${pick}，尾指针 tail 更新为 ${pick} (${nodes[pick].data})`,
          done: false,
        });
      }
    }

    const rest = p1 !== -1 ? p1 : p2;
    if (tail !== -1) {
      nodes[tail].next = rest;
    }
    steps.push({
      nodes: cloneNodes(nodes),
      heads: [{ label: '合并完成 h3', index: h3, color: 'purple' }],
      pointers: { tail, rest },
      modifiedIndices: tail !== -1 ? [tail] : [],
      removedIndices: [],
      codeLine: 11,
      description: `一条链已空！直接将剩余节点 [${rest}](${rest !== -1 ? nodes[rest].data : ''}) 整段挂在 tail(${tail}) 后，归并完成：10→16→28→32→45→50！`,
      done: true,
    });

    return steps;
  }

  // algo === 'sort': Insertion sort by relinking pointers
  // Unsorted chain: 38(0) -> 15(1) -> 42(2) -> 24(3)
  const nodes: NumericListNode[] = [
    { data: 38, next: 1 },
    { data: 15, next: 2 },
    { data: 42, next: 3 },
    { data: 24, next: -1 },
  ];
  let sortedH = -1;
  let cur = 0;

  const makeSortHeads = (): LinkedListAlgoHead[] => {
    const list: LinkedListAlgoHead[] = [];
    if (sortedH !== -1) list.push({ label: '有序链 sorted_h', index: sortedH, color: 'teal' });
    if (cur !== -1) list.push({ label: '待排链 cur', index: cur, color: 'blue' });
    return list;
  };

  steps.push({
    nodes: cloneNodes(nodes),
    heads: [{ label: '待排原链 head', index: 0, color: 'blue' }],
    pointers: { cur },
    modifiedIndices: [],
    removedIndices: [],
    codeLine: 1,
    description: '链表直接插入排序开始：原链 38→15→42→24，有序链初始为空 (sorted_h = -1)',
    done: false,
  });

  while (cur !== -1) {
    const nxt = nodes[cur].next;
    steps.push({
      nodes: cloneNodes(nodes),
      heads: makeSortHeads(),
      pointers: { cur, nxt },
      modifiedIndices: [cur],
      removedIndices: [],
      codeLine: 3,
      description: `取出待排节点 cur=[${cur}](${nodes[cur].data})，先用 nxt=${nxt} 保存原链后继防止断链！`,
      done: false,
    });

    let p = sortedH;
    let q = -1;
    while (p !== -1 && nodes[p].data < nodes[cur].data) {
      q = p;
      p = nodes[p].next;
    }

    nodes[cur].next = p;
    if (q === -1) {
      sortedH = cur;
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [
          { label: '有序链 sorted_h', index: sortedH, color: 'teal' },
          ...(nxt !== -1 ? [{ label: '待排链 nxt', index: nxt, color: 'blue' as const }] : []),
        ],
        pointers: { cur, nxt },
        modifiedIndices: [cur],
        removedIndices: [],
        codeLine: 8,
        description: `节点 [${cur}](${nodes[cur].data}) 比有序链所有值都小，头插成为新 sorted_h = ${cur}，a[${cur}][1] = ${p}`,
        done: false,
      });
    } else {
      nodes[q].next = cur;
      steps.push({
        nodes: cloneNodes(nodes),
        heads: [
          { label: '有序链 sorted_h', index: sortedH, color: 'teal' },
          ...(nxt !== -1 ? [{ label: '待排链 nxt', index: nxt, color: 'blue' as const }] : []),
        ],
        pointers: { q, cur, nxt },
        modifiedIndices: [q, cur],
        removedIndices: [],
        codeLine: 9,
        description: `把 [${cur}](${nodes[cur].data}) 插入 q=[${q}](${nodes[q].data}) 之后：a[${cur}][1]=${p}，a[${q}][1]=${cur}`,
        done: false,
      });
    }
    cur = nxt;
  }

  steps.push({
    nodes: cloneNodes(nodes),
    heads: [{ label: '排序完成 sorted_h', index: sortedH, color: 'teal' }],
    pointers: {},
    modifiedIndices: [],
    removedIndices: [],
    codeLine: 10,
    description: '链表插入排序完成！全程未交换任何数据域 a[i][0]，仅通过重连指针得到升序链：15→24→38→42！',
    done: true,
  });

  return steps;
}

// ============================================================================
// Binary Tree Contour "划线法" (Euler Tour Outline) Trace Generator
// ============================================================================

export type ContourSide = 'left' | 'bottom' | 'right';

export interface ContourStep {
  nodeIdx: number;
  label: string;
  side: ContourSide;
  emitted: boolean;
  emittedSoFar: number[];
  explanation: string;
}

export function generateContourTraceSteps(
  nodes: (string | null)[],
  orderMode: 'preorder' | 'inorder' | 'postorder'
): ContourStep[] {
  const exists = (idx: number) => idx < nodes.length && nodes[idx] !== null;
  const targetSide: ContourSide =
    orderMode === 'preorder' ? 'left' : orderMode === 'inorder' ? 'bottom' : 'right';
  const modeName =
    orderMode === 'preorder' ? '前序（看左划线）' : orderMode === 'inorder' ? '中序（看下划线）' : '后序（看右划线）';
  const sideName: Record<ContourSide, string> = {
    left: '左侧（第1次经过）',
    bottom: '正下方（第2次经过）',
    right: '右侧（第3次经过）',
  };

  const steps: ContourStep[] = [];
  const emittedSoFar: number[] = [];

  function walk(idx: number) {
    if (!exists(idx)) return;
    const label = nodes[idx]!;

    // 1. Left side encounter (Preorder)
    const emitLeft = targetSide === 'left';
    if (emitLeft) emittedSoFar.push(idx);
    steps.push({
      nodeIdx: idx,
      label,
      side: 'left',
      emitted: emitLeft,
      emittedSoFar: [...emittedSoFar],
      explanation: emitLeft
        ? `画笔绕至节点 ${label} ${sideName.left}：命中${modeName}标记 → 输出 ${label}！`
        : `画笔绕至节点 ${label} ${sideName.left}：当前求${modeName}，此处跳过，继续沿左侧向下`,
    });

    walk(2 * idx + 1);

    // 2. Bottom side encounter (Inorder)
    const emitBottom = targetSide === 'bottom';
    if (emitBottom) emittedSoFar.push(idx);
    steps.push({
      nodeIdx: idx,
      label,
      side: 'bottom',
      emitted: emitBottom,
      emittedSoFar: [...emittedSoFar],
      explanation: emitBottom
        ? `画笔绕至节点 ${label} ${sideName.bottom}：命中${modeName}标记 → 输出 ${label}！`
        : `画笔绕至节点 ${label} ${sideName.bottom}：当前求${modeName}，此处跳过，转向右子树`,
    });

    walk(2 * idx + 2);

    // 3. Right side encounter (Postorder)
    const emitRight = targetSide === 'right';
    if (emitRight) emittedSoFar.push(idx);
    steps.push({
      nodeIdx: idx,
      label,
      side: 'right',
      emitted: emitRight,
      emittedSoFar: [...emittedSoFar],
      explanation: emitRight
        ? `画笔绕至节点 ${label} ${sideName.right}：命中${modeName}标记 → 输出 ${label}！`
        : `画笔绕至节点 ${label} ${sideName.right}：当前求${modeName}，此处跳过，沿右侧返回父节点`,
    });
  }

  if (exists(0)) walk(0);
  return steps;
}
