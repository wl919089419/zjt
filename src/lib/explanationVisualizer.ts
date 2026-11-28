import type { ExamModuleId, ExamQuestion } from './examLabEngine';
import type { PracticeQuestion } from './practiceEngine';
import { computeAirQualityStats } from './advancedExamSimulations';
import {
  buildPythonExecutionSequence,
  type TracedVar,
  type TracedArrayPreview,
} from './pythonTracer';

export { buildPythonExecutionSequence };

export type VisualTone = 'blue' | 'amber' | 'emerald' | 'red';

export type VisualPayload =
  | {
      kind: 'linked_list';
      nodes: {
        idx: number;
        val: string;
        next: number;
        state?: 'normal' | 'active' | 'deleted' | 'merged' | 'new';
      }[];
      head: number;
      pointers: { name: string; idx: number; tone: VisualTone }[];
      chainOutput?: string[];
    }
  | {
      kind: 'stack_queue';
      mode: 'stack' | 'queue';
      items: { label: string; state?: 'normal' | 'active' | 'highlight' }[];
      incoming?: string[];
      output?: string[];
      maxDepth?: number;
      actionBadge?: string;
    }
  | {
      kind: 'binary_tree';
      nodes: {
        id: string;
        label: string;
        x: number;
        y: number;
        sub?: string;
        state?: 'normal' | 'active' | 'visited' | 'root' | 'highlight';
      }[];
      edges: { from: string; to: string; highlight?: boolean }[];
      sequence?: { label: string; active?: boolean; accent?: boolean }[];
      seqTitle?: string;
    }
  | {
      kind: 'array_pointers';
      cells: {
        idx: string | number;
        val: string;
        state?: 'normal' | 'active' | 'window' | 'dim' | 'match' | 'error';
      }[];
      pointers?: { name: string; idx: number; tone: VisualTone }[];
      vars?: { name: string; value: string; tone?: VisualTone }[];
    }
  | {
      kind: 'timeline_bars';
      layout: 'intervals' | 'bars';
      items: {
        label: string;
        sub?: string;
        start?: number;
        end?: number;
        value: number;
        maxVal?: number;
        state?: 'normal' | 'selected' | 'conflict' | 'active' | 'exceed';
      }[];
      threshold?: { value: number; label: string };
      vars?: { name: string; value: string; tone?: VisualTone }[];
    }
  | {
      kind: 'bits_storage';
      mode: 'bits' | 'formula';
      bits?: { bit: 0 | 1; weight: number; active?: boolean; group?: string }[];
      formulaBlocks?: { label: string; expr: string; result: string; active?: boolean }[];
      summary?: string;
    }
  | {
      kind: 'memory_refs';
      vars: { name: string; targetId: string; tone: VisualTone }[];
      objects: {
        id: string;
        type: string;
        value: string;
        highlight?: boolean;
        shared?: boolean;
      }[];
    }
  | {
      kind: 'circuit_signal';
      blocks: {
        id: string;
        label: string;
        sub?: string;
        level?: 'high' | 'low' | 'mid' | 'active' | 'off';
      }[];
      activeLinkIdx?: number;
      meters?: { label: string; value: string; tone?: VisualTone }[];
    }
  | {
      kind: 'geometry_force';
      mode: 'threeview' | 'force';
      views?: { name: string; desc: string; active?: boolean; hasHidden?: boolean }[];
      forceType?: 'tension' | 'compression' | 'bending' | 'shear' | 'torsion';
      forceLabel?: string;
      arrows?: string;
      activePhase?: number;
    }
  | {
      kind: 'python_exec';
      codeLines: string[];
      activeLine: number;
      filledLines?: number[];
      actionTag: string;
      variables: TracedVar[];
      arrayPreview?: TracedArrayPreview;
      callStack?: string[];
      stdout: string[];
      branchEval?: string;
    };

export interface ExplanationVisualStep {
  title: string;
  caption: string;
  formula?: string;
  visual: VisualPayload;
}

export interface ExplanationVisualSequence {
  themeTitle: string;
  subtitle: string;
  steps: ExplanationVisualStep[];
}

// ============================================================================
// PART 1: Bespoke Visual Animations for ALL 24 Real Exam Questions
// ============================================================================

export function buildExamExplanationSequence(
  question: ExamQuestion,
  moduleId: ExamModuleId
): ExplanationVisualSequence {
  switch (question.id) {
    // -------------------- 1. linked_list --------------------
    case '2026-06-T12':
      return {
        themeTitle: '静态链表条件删除（头删 vs 中删）动态演示',
        subtitle: '追踪 head、前驱指针 q 与扫描指针 p 在删除负数节点时的指针重连',
        steps: [
          {
            title: '第 1 步：初始态，准备检查表头节点 p = 0（值 -12 < 0）',
            caption: '初始 p = head = 0，前驱 q = -1（说明 p 目前没有前驱，就是头节点）。d[0][0] = -12 < 0 需删除。',
            formula: 'q == -1 => 执行 ① head = d[p][1] = 1（新表头改指向下标 1）',
            visual: {
              kind: 'linked_list',
              head: 0,
              nodes: [
                { idx: 0, val: '-12', next: 1, state: 'deleted' },
                { idx: 1, val: '6', next: 2, state: 'active' },
                { idx: 2, val: '-7', next: 3 },
                { idx: 3, val: '9', next: 4 },
                { idx: 4, val: '8', next: 5 },
                { idx: 5, val: '-6', next: -1 },
              ],
              pointers: [
                { name: 'head', idx: 0, tone: 'blue' },
                { name: 'p', idx: 0, tone: 'red' },
              ],
              chainOutput: ['-12', '6', '-7', '9', '8', '-6'],
            },
          },
          {
            title: '第 2 步：保留正数节点 p = 1（值 6 >= 0），推进前驱 q',
            caption: 'head 已更新为 1，p 移至 1。因为 d[1][0] = 6 >= 0 不删除，必须执行 ③ q = p 将前驱停留在 1。',
            formula: '不删除分支 => ③ q = p (q 变为 1)，随后 p = d[1][1] = 2',
            visual: {
              kind: 'linked_list',
              head: 1,
              nodes: [
                { idx: 0, val: '-12', next: 1, state: 'deleted' },
                { idx: 1, val: '6', next: 2, state: 'active' },
                { idx: 2, val: '-7', next: 3 },
                { idx: 3, val: '9', next: 4 },
                { idx: 4, val: '8', next: 5 },
                { idx: 5, val: '-6', next: -1 },
              ],
              pointers: [
                { name: 'head', idx: 1, tone: 'blue' },
                { name: 'q=p', idx: 1, tone: 'emerald' },
              ],
              chainOutput: ['6', '-7', '9', '8', '-6'],
            },
          },
          {
            title: '第 3 步：删除中间负数 p = 2（值 -7 < 0），前驱 q 跨过 p',
            caption: '此时 q = 1 != -1，属于删除非头节点。让前驱的指针域直接指向 p 的后继：d[1][1] = d[2][1] = 3；注意 q 保持 1 不动！',
            formula: 'q != -1 => 执行 ② d[q][1] = d[p][1]（下标 1 直接连到下标 3）',
            visual: {
              kind: 'linked_list',
              head: 1,
              nodes: [
                { idx: 0, val: '-12', next: 1, state: 'deleted' },
                { idx: 1, val: '6', next: 3, state: 'active' },
                { idx: 2, val: '-7', next: 3, state: 'deleted' },
                { idx: 3, val: '9', next: 4, state: 'new' },
                { idx: 4, val: '8', next: 5 },
                { idx: 5, val: '-6', next: -1 },
              ],
              pointers: [
                { name: 'head', idx: 1, tone: 'blue' },
                { name: 'q', idx: 1, tone: 'emerald' },
                { name: 'p', idx: 2, tone: 'red' },
              ],
              chainOutput: ['6', '9', '8', '-6'],
            },
          },
          {
            title: '第 4 步：保留 9、8 并删除尾节点 -6，得到最终链表',
            caption: '扫描完 p = 3(9)、p = 4(8) 后 q 停在 4；p = 5(-6) 触发 ② d[4][1] = -1 封尾。三处依次为选项 D。',
            formula: '最终答案 D：① head = d[p][1]  ② d[q][1] = d[p][1]  ③ q = p',
            visual: {
              kind: 'linked_list',
              head: 1,
              nodes: [
                { idx: 0, val: '-12', next: 1, state: 'deleted' },
                { idx: 1, val: '6', next: 3, state: 'merged' },
                { idx: 2, val: '-7', next: 3, state: 'deleted' },
                { idx: 3, val: '9', next: 4, state: 'merged' },
                { idx: 4, val: '8', next: -1, state: 'merged' },
                { idx: 5, val: '-6', next: -1, state: 'deleted' },
              ],
              pointers: [
                { name: 'head', idx: 1, tone: 'blue' },
                { name: 'q', idx: 4, tone: 'emerald' },
              ],
              chainOutput: ['6', '9', '8'],
            },
          },
        ],
      };

    case '2026-01-T15':
      return {
        themeTitle: '连续区间静态链表择优出库（哑头节点 + 最短满足段）',
        subtitle: '直观展示部分出库右移起点，以及严格小于 < 保证同长选编号最小',
        steps: [
          {
            title: '第 1 步：第(1)问 — 区间 [205, 209] 从头部出库 1 件',
            caption: '连续编号区间包含 205, 206, 207, 208, 209 共 5 件。从头部出库 1 件（205 出库）后，剩余区间变为 [206, 209]。',
            formula: 'lst[p][0] = 205 + 1 = 206  =>  第(1)问答案：206',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: '出库', val: '205', state: 'error' },
                { idx: '新起点', val: '206', state: 'match' },
                { idx: '+1', val: '207', state: 'window' },
                { idx: '+2', val: '208', state: 'window' },
                { idx: '终点', val: '209', state: 'window' },
              ],
              pointers: [{ name: 'lst[p][0]', idx: 1, tone: 'emerald' }],
              vars: [
                { name: '原区间', value: '[205, 209]', tone: 'blue' },
                { name: 'need', value: '1', tone: 'amber' },
                { name: '新起点', value: '206', tone: 'emerald' },
              ],
            },
          },
          {
            title: '第 2 步：片段1 ① — 顺序查找待入库位置推进下标',
            caption: 'while idx < len(ids) and ids[idx] < pid 循环用于跳过所有比 pid 小的编号，循环体内只需推进下标 idx。',
            formula: '空 ①：idx += 1',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '11', state: 'dim' },
                { idx: 1, val: '15', state: 'dim' },
                { idx: 2, val: '19', state: 'active' },
                { idx: 3, val: '22', state: 'normal' },
              ],
              pointers: [{ name: 'idx ->', idx: 2, tone: 'blue' }],
              vars: [
                { name: '目标 pid', value: '19', tone: 'blue' },
                { name: '推进语句', value: 'idx += 1', tone: 'emerald' },
              ],
            },
          },
          {
            title: '第 3 步：片段2 ② — 遍历静态链表择优找最短满足段',
            caption: '链表按起始编号升序（[11,13]长3 -> [15,18]长4 -> [20,22]长3）。若 need=3，先命中 [11,13] 更新 bestnum=3；用严格 < 可防止后方同长的 [20,22] 覆盖它！',
            formula: '空 ②：num >= need and num < bestnum',
            visual: {
              kind: 'linked_list',
              head: 0,
              nodes: [
                { idx: 0, val: '哑头[-1,-1]', next: 2 },
                { idx: 2, val: '[11,13] 长3', next: 1, state: 'merged' },
                { idx: 1, val: '[15,18] 长4', next: 3, state: 'normal' },
                { idx: 3, val: '[20,22] 长3', next: -1, state: 'active' },
              ],
              pointers: [
                { name: 'bestpre', idx: 0, tone: 'emerald' },
                { name: 'p(同长不覆盖)', idx: 3, tone: 'amber' },
              ],
              chainOutput: ['[11,13](最优)', '[15,18]', '[20,22]'],
            },
          },
          {
            title: '第 4 步：片段3 ③ — 部分出库直接右移起始编号',
            caption: '若 bestnum == need 整段删节点；否则该段有剩余，把起始编号右移 need 即可。',
            formula: '空 ③：lst[p][0] += need',
            visual: {
              kind: 'linked_list',
              head: 0,
              nodes: [
                { idx: 0, val: '哑头[-1,-1]', next: 2 },
                { idx: 2, val: '[11+need,13]', next: 1, state: 'new' },
                { idx: 1, val: '[15,18]', next: 3 },
                { idx: 3, val: '[20,22]', next: -1 },
              ],
              pointers: [
                { name: 'bestpre', idx: 0, tone: 'blue' },
                { name: 'p', idx: 2, tone: 'emerald' },
              ],
            },
          },
        ],
      };

    case '2024-01-T12':
      return {
        themeTitle: '绝对值升序链表：正数尾插 + 负数头插动态重排',
        subtitle: '看懂为什么头插必须先 d[p][1] = h 再 h = p（顺序写反会自环死循环！）',
        steps: [
          {
            title: '第 1 步：初始链表按绝对值升序，首节点 2 同时是 h 和 t',
            caption: 'h = 0, t = 0 指向节点 2，扫描指针 p 从 d[0][1] = 1（值 -5）出发。先用 q = d[p][1] = 2 存下后继，防止改指针后丢链。',
            formula: 'q = d[1][1] = 2（暂存节点 7）',
            visual: {
              kind: 'linked_list',
              head: 0,
              nodes: [
                { idx: 0, val: '2', next: 1, state: 'active' },
                { idx: 1, val: '-5', next: 2, state: 'new' },
                { idx: 2, val: '7', next: 3 },
                { idx: 3, val: '-9', next: 4 },
                { idx: 4, val: '12', next: -1 },
              ],
              pointers: [
                { name: 'h=t', idx: 0, tone: 'blue' },
                { name: 'p(-5)', idx: 1, tone: 'amber' },
                { name: 'q', idx: 2, tone: 'emerald' },
              ],
              chainOutput: ['2', '-5', '7', '-9', '12'],
            },
          },
          {
            title: '第 2 步：-5 为负数 -> 执行头插两步曲',
            caption: '先让 -5 指向旧头节点 2（d[p][1] = h，即 d[1][1] = 0），再把新头指针移到 -5（h = p = 1）。若颠倒顺序，h 先变成 1 再写 d[1][1] = 1 就会自己指自己！',
            formula: '① d[p][1] = h; h = p  =>  当前链表：-5 -> 2',
            visual: {
              kind: 'linked_list',
              head: 1,
              nodes: [
                { idx: 1, val: '-5', next: 0, state: 'merged' },
                { idx: 0, val: '2', next: 2, state: 'active' },
                { idx: 2, val: '7', next: 3 },
                { idx: 3, val: '-9', next: 4 },
                { idx: 4, val: '12', next: -1 },
              ],
              pointers: [
                { name: 'h(新头)', idx: 1, tone: 'emerald' },
                { name: 't', idx: 0, tone: 'blue' },
                { name: 'q(下一待处理)', idx: 2, tone: 'amber' },
              ],
              chainOutput: ['-5', '2'],
            },
          },
          {
            title: '第 3 步：正数 7 尾插到 t 后面，负数 -9 头插到 h 前面',
            caption: '7 > 0 挂到 t(2) 后并更新 t=2；随后 -9 < 0 执行 d[3][1]=h(1); h=3 成为最前端新表头。',
            formula: '当前有序链：-9 -> -5 -> 2 -> 7',
            visual: {
              kind: 'linked_list',
              head: 3,
              nodes: [
                { idx: 3, val: '-9', next: 1, state: 'new' },
                { idx: 1, val: '-5', next: 0, state: 'merged' },
                { idx: 0, val: '2', next: 2, state: 'merged' },
                { idx: 2, val: '7', next: 4, state: 'active' },
                { idx: 4, val: '12', next: -1 },
              ],
              pointers: [
                { name: 'h', idx: 3, tone: 'emerald' },
                { name: 't', idx: 2, tone: 'blue' },
                { name: 'p(12)', idx: 4, tone: 'amber' },
              ],
              chainOutput: ['-9', '-5', '2', '7'],
            },
          },
          {
            title: '第 4 步：正数 12 尾插并封口 d[t][1] = -1，完全升序！',
            caption: '12 挂到 7 后面成为新尾 t=4，最后 d[t][1] = -1 封尾。正确答案 C：d[p][1] = h; h = p。',
            formula: '最终升序链表：-9 -> -5 -> 2 -> 7 -> 12（选 C）',
            visual: {
              kind: 'linked_list',
              head: 3,
              nodes: [
                { idx: 3, val: '-9', next: 1, state: 'merged' },
                { idx: 1, val: '-5', next: 0, state: 'merged' },
                { idx: 0, val: '2', next: 2, state: 'merged' },
                { idx: 2, val: '7', next: 4, state: 'merged' },
                { idx: 4, val: '12', next: -1, state: 'merged' },
              ],
              pointers: [
                { name: 'h', idx: 3, tone: 'emerald' },
                { name: 't', idx: 4, tone: 'blue' },
              ],
              chainOutput: ['-9', '-5', '2', '7', '12'],
            },
          },
        ],
      };

    // -------------------- 2. stack_queue --------------------
    case '2026-06-T8':
      return {
        themeTitle: '受约束出栈序列的栈最大深度演化',
        subtitle: '约束：1..7 入栈，末尾最后两个出栈元素固定为 5、2',
        steps: [
          {
            title: '第 1 步：1 必须在 2 入栈前出栈',
            caption: '因为 2 是最后一个出栈的元素，所以 1 绝不能压在 2 下面！必须先 1 入栈再立刻 1 出栈，随后 2 入栈压底。',
            formula: '动作：入 1 -> 出 1 -> 入 2（当前深度 1）',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [{ label: '2（压底最后出）', state: 'highlight' }],
              incoming: ['3', '4', '5', '6', '7'],
              output: ['1'],
              maxDepth: 1,
              actionBadge: '1 先清空，2 稳坐栈底',
            },
          },
          {
            title: '第 2 步：3、4 必须在 5 入栈前全部出栈（防压死）',
            caption: '同理，5 要倒数第二个出栈，3 和 4 不能留在栈里被 5 压住！可先让 3、4 入栈（此时深度达到 3），再全部弹出。',
            formula: '动作：入 3 -> 入 4（深度 3）-> 出 4 -> 出 3',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [
                { label: '2', state: 'normal' },
                { label: '3（待弹出）', state: 'active' },
                { label: '4（待弹出）', state: 'active' },
              ],
              incoming: ['5', '6', '7'],
              output: ['1'],
              maxDepth: 3,
              actionBadge: '若不弹出 3、4，5 会压住它们',
            },
          },
          {
            title: '第 3 步：5、6、7 连续入栈，达到最大深度 4！',
            caption: '3、4 弹出后栈内只剩 [2]，接着 5、6、7 依次压在 2 上方，栈内同时存在 [2, 5, 6, 7] 共 4 个元素！',
            formula: '栈内状态：[2, 5, 6, 7] => 最大深度 = 4',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [
                { label: '2', state: 'normal' },
                { label: '5', state: 'normal' },
                { label: '6', state: 'highlight' },
                { label: '7（栈顶）', state: 'active' },
              ],
              incoming: [],
              output: ['1', '4', '3'],
              maxDepth: 4,
              actionBadge: '峰值深度 = 4（选 B）',
            },
          },
          {
            title: '第 4 步：依次弹出 7, 6, 5, 2，完美满足末尾为 5, 2',
            caption: '依次出栈 7、6、5、2，出栈序列为 [1, 4, 3, 7, 6, 5, 2]，满足题目全部约束，最大同时在栈元素数为 4。',
            formula: '正确答案：B（4）',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [],
              incoming: [],
              output: ['1', '4', '3', '7', '6', '5', '2'],
              maxDepth: 4,
              actionBadge: '验证通过：末尾恰为 5, 2',
            },
          },
        ],
      };

    case '2025-01-T8':
      return {
        themeTitle: '后缀表达式（逆波兰式）运算栈动态求值',
        subtitle: '表达式：1 3 + 2 * 3 + 2 *（遇数入栈，遇符弹两数运算压回）',
        steps: [
          {
            title: '第 1 步：读入 1、3 入栈，遇 "+" 弹出相加得 4',
            caption: '1 和 3 依次入栈，扫描到 + 时弹出右操作数 3 和左操作数 1，计算 1 + 3 = 4 压回栈顶。',
            formula: '1 + 3 = 4  =>  栈：[4]',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [{ label: '4', state: 'active' }],
              incoming: ['2', '*', '3', '+', '2', '*'],
              output: ['1 + 3 = 4'],
              maxDepth: 2,
              actionBadge: '弹出 3, 1 -> 压入 4',
            },
          },
          {
            title: '第 2 步：读入 2 入栈，遇 "*" 计算 4 * 2 = 8',
            caption: '2 入栈形成 [4, 2]，遇到 * 弹出 2 和 4，计算 4 * 2 = 8 压回栈顶。',
            formula: '4 * 2 = 8  =>  栈：[8]',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [{ label: '8', state: 'active' }],
              incoming: ['3', '+', '2', '*'],
              output: ['1+3=4', '4*2=8'],
              maxDepth: 2,
              actionBadge: '弹出 2, 4 -> 压入 8',
            },
          },
          {
            title: '第 3 步：读入 3 入栈，遇 "+" 计算 8 + 3 = 11',
            caption: '3 入栈形成 [8, 3]，遇到 + 弹出 3 和 8，计算 8 + 3 = 11 压回栈顶。',
            formula: '8 + 3 = 11  =>  栈：[11]',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [{ label: '11', state: 'active' }],
              incoming: ['2', '*'],
              output: ['1+3=4', '4*2=8', '8+3=11'],
              maxDepth: 2,
              actionBadge: '弹出 3, 8 -> 压入 11',
            },
          },
          {
            title: '第 4 步：读入 2 入栈，遇 "*" 计算 11 * 2 = 22',
            caption: '2 入栈形成 [11, 2]，遇到最后一个 * 弹出计算 11 * 2 = 22，扫描结束栈顶即为 22！',
            formula: '(((1 + 3) * 2) + 3) * 2 = 22（选 B）',
            visual: {
              kind: 'stack_queue',
              mode: 'stack',
              items: [{ label: '22（最终结果）', state: 'highlight' }],
              incoming: [],
              output: ['4', '8', '11', '22'],
              maxDepth: 2,
              actionBadge: '求值完成：22',
            },
          },
        ],
      };

    case '2026-06-T14':
      return {
        themeTitle: '物联网传感器 FIFO 缓冲队列断网积压与恢复上传',
        subtitle: '8:30–11:30 断网期间的数据排队与 11:30 恢复后的出队顺序',
        steps: [
          {
            title: '第 1 步：8:00 采集 D1，在 8:30 断网前已成功上传',
            caption: '8:00 网络正常，D1 入队后立即上传成功并 pop(0) 移出队列，8:30 断网瞬间缓冲队列 buf 为空。',
            formula: '8:00 D1 已发送 -> 8:30 断网时 buf = []',
            visual: {
              kind: 'stack_queue',
              mode: 'queue',
              items: [],
              incoming: ['9:00 D2', '10:00 D3', '11:00 D4'],
              output: ['D1(8:00已传)'],
              actionBadge: '8:30 断网前 D1 已清空',
            },
          },
          {
            title: '第 2 步：8:30–11:30 断网期间，D2、D3、D4 依次入队积压',
            caption: '9:00、10:00、11:00 整点采集不受重试阻塞，D2、D3、D4 依次进入 FIFO 队列尾部，每次上传失败后扣除 stime -= delay。',
            formula: '断网积压队列：buf = [D2, D3, D4]；空 ③：stime -= delay',
            visual: {
              kind: 'stack_queue',
              mode: 'queue',
              items: [
                { label: 'D2 (9:00)', state: 'active' },
                { label: 'D3 (10:00)', state: 'highlight' },
                { label: 'D4 (11:00)', state: 'normal' },
              ],
              incoming: [],
              output: ['D1'],
              actionBadge: '断网积压 3 条待传数据',
            },
          },
          {
            title: '第 3 步：11:30 恢复网络，按 FIFO 顺序依次上传',
            caption: '循环条件 while stime > 0 and len(buf) > 0（空 ①）；若 state == 1（空 ②）则 buf.pop(0)。第 1 个传出 D2，第 2 个传出 D3！',
            formula: '11:00 后上传顺序：第1个 D2 -> 第2个 D3（第(1)问答案）',
            visual: {
              kind: 'stack_queue',
              mode: 'queue',
              items: [{ label: 'D4 (待传)', state: 'normal' }],
              incoming: [],
              output: ['D1(旧)', 'D2(第1个)', 'D3(第2个!)'],
              actionBadge: '第(1)问：D3',
            },
          },
        ],
      };

    // -------------------- 3. binary_tree --------------------
    case '2026-06-T7':
      return {
        themeTitle: '5 节点完全二叉树形态定位与中序反推根节点',
        subtitle: '先定 5 节点完全二叉树形状（左 3 右 1），再把 STURV 填入中序位置',
        steps: [
          {
            title: '第 1 步：画出 5 个节点的唯一完全二叉树骨架',
            caption: '完全二叉树最后一层叶子必须严格靠左排列：下标 0 为根，左子树含下标 1、3、4（共 3 个节点），右子树仅含下标 2（1 个节点）。',
            formula: '左子树规模 = 3，右子树规模 = 1',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '0', label: '?', x: 180, y: 32, sub: 'idx 0', state: 'root' },
                { id: '1', label: '?', x: 105, y: 92, sub: 'idx 1', state: 'active' },
                { id: '2', label: '?', x: 255, y: 92, sub: 'idx 2' },
                { id: '3', label: '?', x: 65, y: 152, sub: 'idx 3', state: 'active' },
                { id: '4', label: '?', x: 145, y: 152, sub: 'idx 4', state: 'active' },
              ],
              edges: [
                { from: '0', to: '1', highlight: true },
                { from: '0', to: '2' },
                { from: '1', to: '3', highlight: true },
                { from: '1', to: '4', highlight: true },
              ],
              seqTitle: '中序（左-根-右）待填槽位',
              sequence: [
                { label: 'S(左)', active: true },
                { label: 'T(左)', active: true },
                { label: 'U(左)', active: true },
                { label: 'R(根)', accent: true },
                { label: 'V(右)' },
              ],
            },
          },
          {
            title: '第 2 步：按中序「左-根-右」依次填入左子树 S、T、U',
            caption: '中序遍历先访问整个左子树（3 -> 1 -> 4），因此序列前 3 个字符 S、T、U 分别填入节点 3、1、4。',
            formula: '左子树中序：S(3) -> T(1) -> U(4)',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '0', label: '?', x: 180, y: 32, sub: '根?', state: 'root' },
                { id: '1', label: 'T', x: 105, y: 92, sub: 'idx 1', state: 'visited' },
                { id: '2', label: '?', x: 255, y: 92, sub: 'idx 2' },
                { id: '3', label: 'S', x: 65, y: 152, sub: 'idx 3', state: 'visited' },
                { id: '4', label: 'U', x: 145, y: 152, sub: 'idx 4', state: 'visited' },
              ],
              edges: [
                { from: '0', to: '1' },
                { from: '0', to: '2' },
                { from: '1', to: '3', highlight: true },
                { from: '1', to: '4', highlight: true },
              ],
              seqTitle: '中序遍历填充进度',
              sequence: [
                { label: 'S', active: true },
                { label: 'T', active: true },
                { label: 'U', active: true },
                { label: 'R' },
                { label: 'V' },
              ],
            },
          },
          {
            title: '第 3 步：第 4 个字符 R 落位根节点，第 5 个 V 落位右孩子',
            caption: '左子树全部遍历完成后轮到根节点，所以第 4 位字符 R 就是根节点，最后 V 填入右孩子下标 2！',
            formula: '根节点 = 第 4 位字符 R（选 C）',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '0', label: 'R', x: 180, y: 32, sub: '根节点!', state: 'highlight' },
                { id: '1', label: 'T', x: 105, y: 92, sub: 'idx 1', state: 'visited' },
                { id: '2', label: 'V', x: 255, y: 92, sub: 'idx 2', state: 'visited' },
                { id: '3', label: 'S', x: 65, y: 152, sub: 'idx 3', state: 'visited' },
                { id: '4', label: 'U', x: 145, y: 152, sub: 'idx 4', state: 'visited' },
              ],
              edges: [
                { from: '0', to: '1', highlight: true },
                { from: '0', to: '2', highlight: true },
                { from: '1', to: '3' },
                { from: '1', to: '4' },
              ],
              seqTitle: '完整中序遍历验证',
              sequence: [
                { label: 'S' },
                { label: 'T' },
                { label: 'U' },
                { label: 'R', accent: true },
                { label: 'V' },
              ],
            },
          },
        ],
      };

    case '2026-01-T9':
      return {
        themeTitle: '由中序(abcd) + 后序(dcba) 逐层切分还原二叉树',
        subtitle: '后序最后一位定根，中序切左右子树',
        steps: [
          {
            title: '第 1 步：后序 dcba 最后一位是 a -> 确定总根为 a',
            caption: '在中序 abcd 中找到 a：a 左侧为空（无左子树），右侧 bcd 全部属于 a 的右子树！',
            formula: '根 = a | 左子树 = 空 | 右子树 = {b, c, d}',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: 'a', label: 'a', x: 110, y: 28, sub: '总根', state: 'highlight' },
                { id: 'bcd', label: 'bcd', x: 210, y: 84, sub: '右子树', state: 'active' },
              ],
              edges: [{ from: 'a', to: 'bcd', highlight: true }],
              seqTitle: '后序定根（末尾）',
              sequence: [
                { label: 'd' },
                { label: 'c' },
                { label: 'b' },
                { label: 'a', accent: true },
              ],
            },
          },
          {
            title: '第 2 步：右子树后序 dcb 末尾为 b -> b 是 a 的右孩子',
            caption: '在中序 bcd 中 b 左侧仍为空，说明 b 也没有左孩子，cd 全在 b 的右子树中。',
            formula: 'a 的右孩子 = b | b 的右子树 = {c, d}',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: 'a', label: 'a', x: 95, y: 28, state: 'visited' },
                { id: 'b', label: 'b', x: 165, y: 74, sub: '右孩子', state: 'highlight' },
                { id: 'cd', label: 'cd', x: 235, y: 122, sub: '右子树', state: 'active' },
              ],
              edges: [
                { from: 'a', to: 'b', highlight: true },
                { from: 'b', to: 'cd', highlight: true },
              ],
              seqTitle: '中序切分（全向右）',
              sequence: [
                { label: 'a' },
                { label: 'b', accent: true },
                { label: 'c', active: true },
                { label: 'd', active: true },
              ],
            },
          },
          {
            title: '第 3 步：同理定 c、d -> 得到单边右斜树（选 C）',
            caption: 'dc 末尾是 c，故 c 为 b 右孩子、d 为 c 右孩子。整棵树是 a -> 右b -> 右c -> 右d 的单边右斜树！',
            formula: '中序 abcd + 后序 dcba => 单边右斜树（选 C）',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: 'a', label: 'a', x: 75, y: 24, state: 'visited' },
                { id: 'b', label: 'b', x: 140, y: 66, state: 'visited' },
                { id: 'c', label: 'c', x: 205, y: 108, state: 'visited' },
                { id: 'd', label: 'd', x: 270, y: 150, state: 'highlight' },
              ],
              edges: [
                { from: 'a', to: 'b', highlight: true },
                { from: 'b', to: 'c', highlight: true },
                { from: 'c', to: 'd', highlight: true },
              ],
              seqTitle: '验证后序（左-右-根）',
              sequence: [
                { label: 'd', active: true },
                { label: 'c', active: true },
                { label: 'b', active: true },
                { label: 'a', accent: true },
              ],
            },
          },
        ],
      };

    case '2024-06-T8':
      return {
        themeTitle: '5 节点完全二叉树根在后序(x)与中序(y)的位置差',
        subtitle: '分别演示后序与中序遍历，精准数出根节点 0 的位置序号',
        steps: [
          {
            title: '第 1 步：后序遍历（左-右-根）-> 根节点必排最后 x = 5',
            caption: '无论什么形态的二叉树，后序遍历最后才访问根。5 节点完全二叉树后序为 3 -> 4 -> 1 -> 2 -> 0，根 0 在第 5 位。',
            formula: '后序序列：[3, 4, 1, 2, 0]  =>  x = 5',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '0', label: '0', x: 180, y: 32, sub: '第5位!', state: 'highlight' },
                { id: '1', label: '1', x: 105, y: 92, sub: '第3位', state: 'visited' },
                { id: '2', label: '2', x: 255, y: 92, sub: '第4位', state: 'visited' },
                { id: '3', label: '3', x: 65, y: 152, sub: '第1位', state: 'visited' },
                { id: '4', label: '4', x: 145, y: 152, sub: '第2位', state: 'visited' },
              ],
              edges: [
                { from: '0', to: '1' },
                { from: '0', to: '2' },
                { from: '1', to: '3' },
                { from: '1', to: '4' },
              ],
              seqTitle: '后序序列（位置 1..5）',
              sequence: [
                { label: '1: 3' },
                { label: '2: 4' },
                { label: '3: 1' },
                { label: '4: 2' },
                { label: '5: 0(根)', accent: true },
              ],
            },
          },
          {
            title: '第 2 步：中序遍历（左-根-右）-> 左子树有 3 个节点，根排 y = 4',
            caption: '中序先遍历左子树 3 -> 1 -> 4（共 3 个节点），第 4 个才轮到根节点 0，最后访问右孩子 2。',
            formula: '中序序列：[3, 1, 4, 0, 2]  =>  y = 4',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '0', label: '0', x: 180, y: 32, sub: '第4位!', state: 'highlight' },
                { id: '1', label: '1', x: 105, y: 92, sub: '第2位', state: 'active' },
                { id: '2', label: '2', x: 255, y: 92, sub: '第5位' },
                { id: '3', label: '3', x: 65, y: 152, sub: '第1位', state: 'active' },
                { id: '4', label: '4', x: 145, y: 152, sub: '第3位', state: 'active' },
              ],
              edges: [
                { from: '0', to: '1', highlight: true },
                { from: '0', to: '2' },
                { from: '1', to: '3', highlight: true },
                { from: '1', to: '4', highlight: true },
              ],
              seqTitle: '中序序列（位置 1..5）',
              sequence: [
                { label: '1: 3', active: true },
                { label: '2: 1', active: true },
                { label: '3: 4', active: true },
                { label: '4: 0(根)', accent: true },
                { label: '5: 2' },
              ],
            },
          },
          {
            title: '第 3 步：作差得 x - y = 5 - 4 = 1（即右子树节点数）',
            caption: '规律总结：根在后序排最后（n），在中序排在右子树之前（n - 右子树数），所以 x - y 恒等于右子树节点数 = 1！',
            formula: 'x - y = 5 - 4 = 1（选 B）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: '左子树', val: '3 个', state: 'dim' },
                { idx: 'y(中序位)', val: '第 4 位', state: 'window' },
                { idx: '右子树', val: '1 个', state: 'active' },
                { idx: 'x(后序位)', val: '第 5 位', state: 'match' },
              ],
              vars: [
                { name: 'x', value: '5', tone: 'blue' },
                { name: 'y', value: '4', tone: 'amber' },
                { name: 'x - y', value: '1', tone: 'emerald' },
              ],
            },
          },
        ],
      };

    // -------------------- 4. binary_search --------------------
    case '2026-06-T9':
      return {
        themeTitle: '三次二分比较路径（10 -> 15 -> 12）反推 key 区间',
        subtitle: '每一步向右收缩下界、向左收缩上界，立判哪个下标已出局',
        steps: [
          {
            title: '第 1 次比较：i = 0, j = 20 -> m = 10，随后转向 15（右半区）',
            caption: '因为第 2 次比较落到 m = 15 > 10，说明第 1 次比较一定满足 key > a[10]，左边界右移为 i = 11，a[0..10] 全部排除！',
            formula: 'm1 = 10 -> 向右走 => 必有 key > a[10]（有效区间 [11, 20]）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: '0..9', val: '排除', state: 'dim' },
                { idx: 10, val: 'a[10]', state: 'active' },
                { idx: 11, val: 'a[11]', state: 'window' },
                { idx: 12, val: 'a[12]', state: 'window' },
                { idx: 13, val: 'a[13]', state: 'window' },
                { idx: 14, val: 'a[14]', state: 'window' },
                { idx: 15, val: 'a[15]', state: 'window' },
                { idx: 16, val: 'a[16]', state: 'window' },
                { idx: '17..20', val: '候选', state: 'window' },
              ],
              pointers: [{ name: 'm1=10', idx: 1, tone: 'blue' }],
              vars: [{ name: '可行区间', value: '[11, 20]', tone: 'blue' }],
            },
          },
          {
            title: '第 2 次比较：i = 11, j = 20 -> m = 15，随后转向 12（左半区）',
            caption: '因为第 3 次比较落到 m = 12 < 15，说明第 2 次一定满足 key < a[15]，右边界左移为 j = 14，a[15..20]（含 a[16]）全部排除！',
            formula: 'm2 = 15 -> 向左走 => 必有 key < a[15]（有效区间 [11, 14]）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: '0..10', val: '已排除', state: 'dim' },
                { idx: 11, val: 'a[11]', state: 'match' },
                { idx: 12, val: 'a[12]', state: 'active' },
                { idx: 13, val: 'a[13]', state: 'match' },
                { idx: 14, val: 'a[14]', state: 'match' },
                { idx: 15, val: 'a[15]', state: 'dim' },
                { idx: 16, val: 'a[16] X', state: 'error' },
                { idx: '17..20', val: '已排除', state: 'dim' },
              ],
              pointers: [
                { name: 'm3=12', idx: 2, tone: 'emerald' },
                { name: 'm2=15', idx: 5, tone: 'amber' },
              ],
              vars: [
                { name: '锁定区间', value: 'a[11]..a[14]', tone: 'emerald' },
                { name: '不可能项', value: 'a[16] (选 D)', tone: 'red' },
              ],
            },
          },
          {
            title: '第 3 次比较：m = (11 + 14) // 2 = 12 -> 区间内皆有可能，唯独 a[16] 已被淘汰',
            caption: '若 key == a[12] 当场命中；若 key < a[12] 下一步可命中 a[11]；若 key > a[12] 后续可命中 a[13] 或 a[14]。唯独 a[16] 不可能！',
            formula: '正确答案：D（a[16]）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 11, val: 'a[11] 可', state: 'match' },
                { idx: 12, val: 'a[12] 可', state: 'match' },
                { idx: 13, val: 'a[13] 可', state: 'match' },
                { idx: 14, val: 'a[14] 可', state: 'match' },
                { idx: 15, val: 'a[15] 否', state: 'dim' },
                { idx: 16, val: 'a[16] 否', state: 'error' },
              ],
              vars: [{ name: '结论', value: '选 D（a[16]）', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2025-06-T12':
      return {
        themeTitle: '邻域三格二分查找（m-1..m+1）漏检反例追踪',
        subtitle: '验证选项 B 数组 [16, 19, 20, 18, 22, 25, 29] 查找 key = 19 为什么会失败',
        steps: [
          {
            title: '第 1 步：i = 0, j = 6 -> m = 3，扫描邻域 [2, 3, 4]',
            caption: '首轮先线性检查下标 2(20)、3(18)、4(22)，里面都没有目标值 key = 19（19 躲在下标 1）！',
            formula: '邻域 [20, 18, 22] 未命中 19',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '16' },
                { idx: 1, val: '19(目标)', state: 'match' },
                { idx: 2, val: '20', state: 'window' },
                { idx: 3, val: '18', state: 'active' },
                { idx: 4, val: '22', state: 'window' },
                { idx: 5, val: '25' },
                { idx: 6, val: '29' },
              ],
              pointers: [{ name: 'm=3', idx: 3, tone: 'blue' }],
              vars: [
                { name: 'key', value: '19', tone: 'emerald' },
                { name: 'data[m]', value: '18', tone: 'amber' },
              ],
            },
          },
          {
            title: '第 2 步：比较 data[3] = 18 < 19 -> 算法误判向右跳跃 i = m + 2 = 5！',
            caption: '因为中间位置 18 比左边下标 1 的 19 还小（局部逆序破坏偏序），程序执行 i = m + 2 = 5，把真正的 19 彻底丢弃在左侧！',
            formula: '18 < 19 => i = 3 + 2 = 5（左半区 [0..4] 被全部舍弃！）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '16', state: 'dim' },
                { idx: 1, val: '19(漏掉!)', state: 'error' },
                { idx: 2, val: '20', state: 'dim' },
                { idx: 3, val: '18', state: 'dim' },
                { idx: 4, val: '22', state: 'dim' },
                { idx: 5, val: '25', state: 'active' },
                { idx: 6, val: '29', state: 'window' },
              ],
              pointers: [{ name: 'i=5', idx: 5, tone: 'red' }],
              vars: [
                { name: '新区间', value: '[5, 6] ([25, 29])', tone: 'red' },
                { name: '结果', value: '返回 -1（漏检！）', tone: 'red' },
              ],
            },
          },
          {
            title: '第 3 步：右半区 [25, 29] 找不到 19 -> 返回 -1，选 B',
            caption: '邻域二分要求：m 左侧远端元素（0, 1）必须小于 data[m]，右侧远端必须大于 data[m]。选项 B 违背该不变式，必然出错。',
            formula: '正确答案：B（[16, 19, 20, 18, 22, 25, 29]）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '16', state: 'dim' },
                { idx: 1, val: '19 > 18!', state: 'error' },
                { idx: 2, val: '20', state: 'dim' },
                { idx: 3, val: '18(枢轴)', state: 'active' },
                { idx: 4, val: '22', state: 'dim' },
                { idx: 5, val: '25', state: 'dim' },
                { idx: 6, val: '29', state: 'dim' },
              ],
              vars: [{ name: '核心规律', value: '远端左侧必须 < data[m]', tone: 'blue' }],
            },
          },
        ],
      };

    case '2024-06-T10':
      return {
        themeTitle: '9 元素扩容至 10 元素后的二分判定树深度变化',
        subtitle: '追踪原比较 <= 2 次的三个候选（22、12、28）在追加 58 后的新次数',
        steps: [
          {
            title: '第 1 步：原 9 元素数组，比较 <= 2 次的仅有 22、12、28',
            caption: 'n = 9 时，第 1 层中点 m = (0+8)//2 = 4(22)；第 2 层左中点 m = 1(12)，右中点 m = 6(28)。因此原 key 只可能是 {22, 12, 28}。',
            formula: '9 元素前 2 层候选：22(1次)、12(2次)、28(2次)',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '22', label: '22', x: 180, y: 34, sub: '1次(idx4)', state: 'highlight' },
                { id: '12', label: '12', x: 100, y: 105, sub: '2次(idx1)', state: 'active' },
                { id: '28', label: '28', x: 260, y: 105, sub: '2次(idx6)', state: 'active' },
              ],
              edges: [
                { from: '22', to: '12', highlight: true },
                { from: '22', to: '28', highlight: true },
              ],
              seqTitle: '原 9 元素 <= 2 次的候选 key',
              sequence: [
                { label: '22 (1次)', accent: true },
                { label: '12 (2次)', active: true },
                { label: '28 (2次)', active: true },
              ],
            },
          },
          {
            title: '第 2 步：末尾追加 58（n = 10），22 与 12 次数不变，右半区中点偏移！',
            caption: 'n = 10（下标 0..9）时，首中点仍为 (0+9)//2 = 4(22)，左半区 [0..3] 中点仍为 1(12)；但右半区变为 [5..9]，中点右移到 (5+9)//2 = 7(35)！',
            formula: '新右半区 [5..9] 中点 = 7 (d[7] = 35)',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 4, val: '22(第1次)', state: 'dim' },
                { idx: 5, val: '25(第3次)', state: 'window' },
                { idx: 6, val: '28(第4次!)', state: 'match' },
                { idx: 7, val: '35(第2次)', state: 'active' },
                { idx: 8, val: '46', state: 'dim' },
                { idx: 9, val: '58(新增)', state: 'dim' },
              ],
              pointers: [
                { name: 'm2=7(35)', idx: 3, tone: 'amber' },
                { name: '目标28', idx: 2, tone: 'emerald' },
              ],
              vars: [
                { name: '查 22', value: '1 次', tone: 'blue' },
                { name: '查 12', value: '2 次', tone: 'blue' },
              ],
            },
          },
          {
            title: '第 3 步：追踪 28 的完整路径 -> 22 -> 35 -> 25 -> 28（共 4 次！）',
            caption: '查 28 依次比较 d[4]=22 -> d[7]=35 -> d[5]=25 -> d[6]=28，直接从 2 次跳到 4 次！所以新次数只可能是 1、2、4，绝不可能是 3 次！',
            formula: '可能次数 = {1, 2, 4}  =>  不可能为 3 次（选 C）',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: '22', label: '22', x: 110, y: 26, sub: '第1次', state: 'visited' },
                { id: '35', label: '35', x: 225, y: 66, sub: '第2次', state: 'visited' },
                { id: '25', label: '25', x: 155, y: 112, sub: '第3次', state: 'visited' },
                { id: '28', label: '28', x: 235, y: 154, sub: '第4次!', state: 'highlight' },
              ],
              edges: [
                { from: '22', to: '35', highlight: true },
                { from: '35', to: '25', highlight: true },
                { from: '25', to: '28', highlight: true },
              ],
              seqTitle: '三个候选的新比较次数',
              sequence: [
                { label: '22 -> 1次' },
                { label: '12 -> 2次' },
                { label: '28 -> 4次', accent: true },
                { label: '3次(不可能!)', active: true },
              ],
            },
          },
        ],
      };

    // -------------------- 5. sorting_partition --------------------
    case '2026-01-T12':
      return {
        themeTitle: '快排单趟分区不变式：左全小于 pivot，右全大于等于 pivot',
        subtitle: '逐个检验结果数组 [2, 4, 3, 5, 6, 9, 7] 中哪些位置可以当基准',
        steps: [
          {
            title: '第 1 步：检验基准 2、5、6 — 均满足「左小右大」',
            caption: '2 在最左（右全 >2）合法；5 左侧 [2,4,3] 全 <5、右侧 [6,9,7] 全 >5 合法；6 左侧 [2,4,3,5] 全 <6、右侧 [9,7] 全 >6 也合法！',
            formula: '注意：分区后左右两侧内部无需有序，只需相对基准满足大小关系',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '2 可', state: 'match' },
                { idx: 1, val: '4' },
                { idx: 2, val: '3' },
                { idx: 3, val: '5 可', state: 'match' },
                { idx: 4, val: '6 可', state: 'match' },
                { idx: 5, val: '9' },
                { idx: 6, val: '7' },
              ],
              vars: [
                { name: '合法基准', value: '2, 5, 6', tone: 'emerald' },
              ],
            },
          },
          {
            title: '第 2 步：检验选项 D（7）— 左侧出现 9 > 7，违背分区不变式！',
            caption: '若初始基准 a[0] = 7，分区归位后 7 左侧所有元素必须都小于 7；但数组里 9 位于 7 左侧（9 > 7），绝对不可能！',
            formula: '9 > 7 且 9 在 7 左侧 => 7 不可能是基准（选 D）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '2', state: 'dim' },
                { idx: 1, val: '4', state: 'dim' },
                { idx: 2, val: '3', state: 'dim' },
                { idx: 3, val: '5', state: 'dim' },
                { idx: 4, val: '6', state: 'dim' },
                { idx: 5, val: '9 (>7!)', state: 'error' },
                { idx: 6, val: '7(基准?)', state: 'active' },
              ],
              pointers: [
                { name: '冲突元素', idx: 5, tone: 'red' },
                { name: '待检基准', idx: 6, tone: 'amber' },
              ],
              vars: [{ name: '结论', value: '选 D（7）', tone: 'red' }],
            },
          },
        ],
      };

    case '2026-06-T15-2':
      return {
        themeTitle: '单元素右移函数 move(lst, 1) 与逆序排序下标纠错',
        subtitle: '追踪 [1,6] 滑过 [4,8] 和 [2,7] 的移位过程',
        steps: [
          {
            title: '第 1 步：暂存 q = lst[1] = [1, 6]，与右侧 [4, 8] 比较',
            caption: 'k = 1，右侧 lst[2][1] = 8 >= 6 成立，将 [4, 8] 左移到下标 1，k 推进到 2。',
            formula: 'q = [1, 6]；8 >= 6 => lst[1] = [4, 8], k = 2',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '[0, 5]' },
                { idx: 1, val: '[4, 8]', state: 'window' },
                { idx: 2, val: '(空位)', state: 'active' },
                { idx: 3, val: '[2, 7]' },
                { idx: 4, val: '[3, 4]' },
              ],
              pointers: [{ name: 'k=2', idx: 2, tone: 'blue' }],
              vars: [{ name: '暂存 q', value: '[1, 6]', tone: 'amber' }],
            },
          },
          {
            title: '第 2 步：再与右侧 [2, 7] 比较，继续移位并在 [3, 4] 前停下',
            caption: '7 >= 6 成立，[2, 7] 左移到下标 2，k 变为 3；下一项 4 < 6 循环结束，把 q = [1, 6] 放入 lst[3]！此时 lst[2][0] = 2！',
            formula: 'lst[2] = [2, 7] => 空 ①：lst[2][0] = 2',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '[0, 5]' },
                { idx: 1, val: '[4, 8]', state: 'window' },
                { idx: 2, val: '[2, 7]', state: 'match' },
                { idx: 3, val: '[1, 6]', state: 'active' },
                { idx: 4, val: '[3, 4]' },
              ],
              pointers: [{ name: 'lst[2][0]=2', idx: 2, tone: 'emerald' }],
              vars: [{ name: '空 ①', value: '2', tone: 'emerald' }],
            },
          },
          {
            title: '第 3 步：fsort 逆序调用范围应为 n-2 到 0（修正空 ②）',
            caption: '当 i 从 0 变到 n-2 时，需要把下标 n-2, n-3, ..., 0 依次向右插入有序区，因此参数应为 n - i - 2。',
            formula: 'i=0 -> n-2；i=n-2 -> 0  =>  空 ②：move(lst, n - i - 2)',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 'i=0', val: 'n-2 (idx 3)', state: 'active' },
                { idx: 'i=1', val: 'n-3 (idx 2)', state: 'window' },
                { idx: 'i=2', val: 'n-4 (idx 1)', state: 'window' },
                { idx: 'i=3', val: '0 (idx 0)', state: 'match' },
              ],
              vars: [{ name: '空 ②', value: 'move(lst, n - i - 2)', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2023-01-T15-2':
      return {
        themeTitle: '逆向归并 while k >= 0 负下标覆写 Bug 演示',
        subtitle: '用选项 A（lst1=[[0,3,2],[4,3,0]], lst2=[[1,1,2]]）暴露 lst2[-1] 覆写灾难',
        steps: [
          {
            title: '第 1 步：扩容后 k = 2，先放较大的 4，再放 1（此时 j 耗尽为 -1）',
            caption: '首轮 4 > 1 放 4 到 k=2（i=0）；次轮 0 < 1 放 1 到 k=1（j=-1）。此时 lst2 已空，但错误条件 while k >= 0 仍继续执行！',
            formula: 'k=2 放 4 -> k=1 放 1 -> 此时 i=0, j=-1, k=0',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '[0,3,2]', state: 'active' },
                { idx: 1, val: '[1,1,2]', state: 'match' },
                { idx: 2, val: '[4,3,0]', state: 'match' },
              ],
              pointers: [
                { name: 'i=0, k=0', idx: 0, tone: 'blue' },
              ],
              vars: [
                { name: 'j', value: '-1 (已耗尽!)', tone: 'red' },
                { name: 'lst2[-1]', value: '[1,1,2]', tone: 'amber' },
              ],
            },
          },
          {
            title: '第 2 步：k = 0 时 Python 不报错，而是取 lst2[-1] 覆写 lst1[0]！',
            caption: '因为 lst1[0][0]=0 不大于 lst2[-1][0]=1，走 else 分支把 lst2[-1] 再次写入 lst1[0]，原本最小的 0 被彻底抹掉！',
            formula: '结果变成 [[1,1,2], [1,1,2], [4,3,0]] -> 暴露错误（选 A）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '[1,1,2] 覆写!', state: 'error' },
                { idx: 1, val: '[1,1,2]', state: 'window' },
                { idx: 2, val: '[4,3,0]', state: 'window' },
              ],
              pointers: [{ name: '0 被覆写', idx: 0, tone: 'red' }],
              vars: [
                { name: 'Bug 原因', value: 'Python 负下标不越界', tone: 'red' },
                { name: '正确答案', value: 'A', tone: 'emerald' },
              ],
            },
          },
        ],
      };

    // -------------------- 6. two_pointers_window_interval --------------------
    case '2026-01-T15-2':
      return {
        themeTitle: '60 分钟变长滑动窗口推进与 2n-1 上界推导',
        subtitle: 'reqs = [[6,1],[19,13],[35,3],[70,2],[75,7]]，m = 20',
        steps: [
          {
            title: '第 1 步：j 依次纳入 [6,1]、[19,13]、[35,3]，窗口和 s = 17',
            caption: '前 3 个时刻跨度 35 - 6 = 29 < 60，均在同一个 60 分钟窗口内，累计需求 s = 1 + 13 + 3 = 17 <= 20。',
            formula: '窗口 [0..2]：跨度 29 < 60，s = 17 <= 20',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: '6分', val: '+1', state: 'window' },
                { idx: '19分', val: '+13', state: 'window' },
                { idx: '35分', val: '+3', state: 'window' },
                { idx: '70分', val: '+2', state: 'active' },
                { idx: '75分', val: '+7' },
              ],
              pointers: [
                { name: 'i=0', idx: 0, tone: 'blue' },
                { name: 'j=3', idx: 3, tone: 'amber' },
              ],
              vars: [
                { name: 's', value: '17 / 20', tone: 'blue' },
                { name: '跨度', value: '70 - 6 = 64 >= 60', tone: 'amber' },
              ],
            },
          },
          {
            title: '第 2 步：70 - 6 = 64 >= 60 触发左缩 -> 移出 [6,1]，再纳入 [70,2]、[75,7]',
            caption: '先减掉 reqs[0][1]=1 且 i 右移到 1（19分），随后 70-19=51<60（s=18）、75-19=56<60（s=18+7=25 > 20）立即返回 True！',
            formula: '空 ①：s = 13 + 3 + 2 + 7 = 25 > 20  =>  返回 True',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: '6分', val: '+1', state: 'dim' },
                { idx: '19分', val: '+13', state: 'match' },
                { idx: '35分', val: '+3', state: 'match' },
                { idx: '70分', val: '+2', state: 'match' },
                { idx: '75分', val: '+7', state: 'error' },
              ],
              pointers: [
                { name: 'i=1', idx: 1, tone: 'blue' },
                { name: 'j=4(超限!)', idx: 4, tone: 'red' },
              ],
              vars: [
                { name: '跨度', value: '75 - 19 = 56 < 60', tone: 'emerald' },
                { name: '累计 s', value: '25 > 20 => True', tone: 'red' },
              ],
            },
          },
          {
            title: '第 3 步：第 ② 问 — 长度 n = 100 返回 False 时最坏循环次数',
            caption: '每执行 1 次循环体，要么 j += 1，要么 i += 1。结束时 j 必前进 100 次；而当 i == j 时差值为 0 < 60 必走 j += 1，所以 i 最多走到 99（99 次）。',
            formula: '空 ②：最坏次数 = 100 + 99 = 2n - 1 = 199 次',
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: [
                { label: '右指针 j 步数', value: 100, maxVal: 199, state: 'selected' },
                { label: '左指针 i 最多步数', value: 99, maxVal: 199, state: 'active' },
                { label: '合计最坏循环次数', value: 199, maxVal: 199, state: 'exceed' },
              ],
              vars: [{ name: '公式', value: '2n - 1 = 199', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2025-06-T15-3':
      return {
        themeTitle: '实验室预约动态时间轴：满载冲突检测与逆序插入',
        subtitle: 'm = 2 台仪器时，4 条预约的时间段占用变化与 insert 下标技巧',
        steps: [
          {
            title: '第 1 步：空 ①② — 先假定可预约 flag = True，扫区间查是否已满载 m',
            caption: '预约 #1 (08:00-08:20) 与 #2 (08:10-08:40) 受理后，08:10–08:20 时段并发数已达到上限 m = 2。',
            formula: '空 ①：flag = True  |  空 ②：a[p2][1] == m',
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: [
                { label: '08:00-08:10', value: 1, maxVal: 3, state: 'selected' },
                { label: '08:10-08:20', value: 2, maxVal: 3, state: 'exceed' },
                { label: '08:20-08:40', value: 1, maxVal: 3, state: 'selected' },
              ],
              threshold: { value: 2, label: '上限 m = 2' },
              vars: [{ name: '预约#3', value: '08:15-08:30 撞满载!', tone: 'red' }],
            },
          },
          {
            title: '第 2 步：预约 #3 冲突被拒；预约 #4 (08:30-08:35) 通过检测并插入',
            caption: '08:30-08:35 期间仅有 1 台占用 < 2，允许插入！先 insert(p2, 08:35) 再 insert(p1, 08:30) 避免 p2 偏移。',
            formula: 'p1 > 0 时开始点继承前一时段台数再 +1 => 空 ③：a[p1][1] = a[p1 - 1][1] + 1',
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: [
                { label: '08:00-08:10', value: 1, maxVal: 3, state: 'selected' },
                { label: '08:10-08:20', value: 2, maxVal: 3, state: 'selected' },
                { label: '08:20-08:30', value: 1, maxVal: 3, state: 'selected' },
                { label: '08:30-08:35(新)', value: 2, maxVal: 3, state: 'active' },
                { label: '08:35-08:40', value: 1, maxVal: 3, state: 'selected' },
              ],
              threshold: { value: 2, label: '上限 m = 2' },
              vars: [{ name: '空 ③', value: 'a[p1][1] = a[p1 - 1][1] + 1', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2026-07-T9':
      return {
        themeTitle: '贪心活动选择区间图与 c = -1 初值陷阱',
        subtitle: 'st = [[1,2.5], [2,5], [3,5], [5,6], [7,9]]（按结束时间升序）',
        steps: [
          {
            title: '第 1 步：选中 [1, 2.5]，跳过冲突的 [2, 5]',
            caption: '初值 c = -1, t = 0。i=0：[1,2.5] 起点 1 >= 0 入选（c 变为 0，t = 2.5）；i=1：[2,5] 起点 2 < 2.5 冲突跳过！',
            formula: '已选 1 场，但因初值 c = -1，此时 c = 0',
            visual: {
              kind: 'timeline_bars',
              layout: 'intervals',
              items: [
                { label: '[1, 2.5]', start: 1, end: 2.5, value: 2.5, maxVal: 10, state: 'selected' },
                { label: '[2, 5] 冲突', start: 2, end: 5, value: 5, maxVal: 10, state: 'conflict' },
                { label: '[3, 5]', start: 3, end: 5, value: 5, maxVal: 10, state: 'normal' },
                { label: '[5, 6]', start: 5, end: 6, value: 6, maxVal: 10, state: 'normal' },
                { label: '[7, 9]', start: 7, end: 9, value: 9, maxVal: 10, state: 'normal' },
              ],
              vars: [
                { name: 't', value: '2.5', tone: 'blue' },
                { name: 'c', value: '0', tone: 'amber' },
              ],
            },
          },
          {
            title: '第 2 步：连续选中 [3, 5]、[5, 6]、[7, 9]',
            caption: '3 >= 2.5 入选（c=1, t=5）；5 >= 5 入选（c=2, t=6）；7 >= 6 入选（c=3, t=9）。共入选 4 场活动，但 c 最终输出 3！',
            formula: 'c = -1 + 4 = 3（选 B，切勿受 4 场误导错选 C）',
            visual: {
              kind: 'timeline_bars',
              layout: 'intervals',
              items: [
                { label: '[1, 2.5] ✓', start: 1, end: 2.5, value: 2.5, maxVal: 10, state: 'selected' },
                { label: '[2, 5] ✗', start: 2, end: 5, value: 5, maxVal: 10, state: 'conflict' },
                { label: '[3, 5] ✓', start: 3, end: 5, value: 5, maxVal: 10, state: 'selected' },
                { label: '[5, 6] ✓', start: 5, end: 6, value: 6, maxVal: 10, state: 'selected' },
                { label: '[7, 9] ✓', start: 7, end: 9, value: 9, maxVal: 10, state: 'selected' },
              ],
              vars: [
                { name: '选中场数', value: '4 场', tone: 'blue' },
                { name: '最终 c', value: '3（选 B）', tone: 'emerald' },
              ],
            },
          },
        ],
      };

    // -------------------- 7. recursion_statemachine_tournament --------------------
    case '2023-01-T11':
      return {
        themeTitle: '分叉递归 rf(5) 调用树展开与总调用次数统计',
        subtitle: 'rf(n) = n (n < 3) 否则 rf(n-1) + rf(n-3)；数清全部节点（别漏算顶层 rf(5)！）',
        steps: [
          {
            title: '第 1 步：入口 rf(5) 首次调用，分叉出 rf(4) 与 rf(2)',
            caption: '5 >= 3，进入递归分支 rf(4) + rf(2)。目前调用树已有 3 个节点。',
            formula: 'rf(5) -> rf(4) + rf(2)（已调用 3 次）',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: 'r5', label: 'rf(5)', x: 180, y: 26, sub: '第1次', state: 'root' },
                { id: 'r4', label: 'rf(4)', x: 115, y: 78, sub: '第2次', state: 'active' },
                { id: 'r2a', label: 'rf(2)', x: 245, y: 78, sub: '返回2', state: 'visited' },
              ],
              edges: [
                { from: 'r5', to: 'r4', highlight: true },
                { from: 'r5', to: 'r2a' },
              ],
            },
          },
          {
            title: '第 2 步：rf(4) 继续分叉出 rf(3) 与 rf(1)，rf(3) 分叉出 rf(2) 与 rf(0)',
            caption: '所有分支直到 n < 3 才触底返回。数一数整棵树上的节点总数：rf(5)、rf(4)、rf(3)、rf(2)、rf(0)、rf(1)、rf(2)，恰好 7 个！',
            formula: '总节点数（总调用次数）= 7 次；返回值 = 2+0+1+2 = 5（选 C）',
            visual: {
              kind: 'binary_tree',
              nodes: [
                { id: 'r5', label: 'rf(5)', x: 195, y: 22, sub: '=5', state: 'highlight' },
                { id: 'r4', label: 'rf(4)', x: 120, y: 70, sub: '=3', state: 'visited' },
                { id: 'r2a', label: 'rf(2)', x: 270, y: 70, sub: '=2', state: 'visited' },
                { id: 'r3', label: 'rf(3)', x: 75, y: 120, sub: '=2', state: 'visited' },
                { id: 'r1', label: 'rf(1)', x: 165, y: 120, sub: '=1', state: 'visited' },
                { id: 'r2b', label: 'rf(2)', x: 40, y: 168, sub: '=2', state: 'active' },
                { id: 'r0', label: 'rf(0)', x: 112, y: 168, sub: '=0', state: 'active' },
              ],
              edges: [
                { from: 'r5', to: 'r4', highlight: true },
                { from: 'r5', to: 'r2a', highlight: true },
                { from: 'r4', to: 'r3', highlight: true },
                { from: 'r4', to: 'r1', highlight: true },
                { from: 'r3', to: 'r2b', highlight: true },
                { from: 'r3', to: 'r0', highlight: true },
              ],
              seqTitle: '调用次数 vs 返回值',
              sequence: [
                { label: '总调用 = 7 次', accent: true },
                { label: '返回值 = 5' },
              ],
            },
          },
        ],
      };

    case '2026-06-T11':
      return {
        themeTitle: '擂台法变式：反例推翻前两项，传递性证明 a[6] < a[7]',
        subtitle: '用构造数组 a = [10, 3, 9, 8, 7, 4, 6, 11, 12, 13]（最终 r = 6）直观验证',
        steps: [
          {
            title: '第 1 步：扫至下标 6，历史擂主 m = 0 (值 10)，a[6] = 6 < 10 更新 r = 6',
            caption: '此时检查前两项：a[0] = 10 不小于 a[6] = 6（反例推翻 a[0] < a[6]）；a[6] = 6 也不小于 a[5] = 4（反例推翻 a[6] < a[5]）！',
            formula: 'a[0] < a[6] (10 < 6 假!)  |  a[6] < a[5] (6 < 4 假!)',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '10(m)', state: 'active' },
                { idx: 1, val: '3', state: 'dim' },
                { idx: 4, val: '7', state: 'dim' },
                { idx: 5, val: '4', state: 'error' },
                { idx: 6, val: '6(r)', state: 'match' },
                { idx: 7, val: '11' },
              ],
              pointers: [
                { name: 'm=0', idx: 0, tone: 'blue' },
                { name: 'r=6', idx: 4, tone: 'emerald' },
              ],
              vars: [
                { name: 'a[0]<a[6]', value: 'False (已推翻)', tone: 'red' },
                { name: 'a[6]<a[5]', value: 'False (已推翻)', tone: 'red' },
              ],
            },
          },
          {
            title: '第 2 步：下标 7 之后 r 未再更新 -> 必然走 else 满足 a[7] >= a[m] > a[6]',
            caption: '因为最终 r 停留在 6，说明 i = 7 时一定没有进 if 分支，即 a[7] >= a[m]。又因为 i = 6 时进了 if 有 a[6] < a[m]，由传递性必有 a[6] < a[7]！',
            formula: 'a[6] < a[m] <= a[7]  =>  仅 1 个一定为 True（选 B）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '10(旧m)', state: 'dim' },
                { idx: 5, val: '4', state: 'dim' },
                { idx: 6, val: '6(r)', state: 'match' },
                { idx: 7, val: '11(新m)', state: 'active' },
                { idx: 8, val: '12', state: 'window' },
                { idx: 9, val: '13', state: 'window' },
              ],
              pointers: [
                { name: 'r=6', idx: 2, tone: 'emerald' },
                { name: 'a[7]>=a[m]', idx: 3, tone: 'blue' },
              ],
              vars: [{ name: 'a[6] < a[7]', value: '恒为 True（选 B）', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2026-01-T14':
      return {
        themeTitle: '传感器连续 k = 3 次防抖状态机脉冲演示',
        subtitle: '初始 sent = 1，输入序列 [0, 0, 0, 2, 0, 0, 1, 1, 1, 0]',
        steps: [
          {
            title: '第 1 步：前 3 个 0 连续达标（且 0 != sent=1）-> 第 1 次触发发送！',
            caption: '下标 0、1、2 连续收到三个 0（低温），cnt 从 1 增至 3 == k，触发第 1 次发送并将已发送状态更新为 sent = 0。',
            formula: '空 ① code = 0 | 空 ② code != sent | 空 ③ cnt += 1',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '0', state: 'window' },
                { idx: 1, val: '0', state: 'window' },
                { idx: 2, val: '0 触发!', state: 'match' },
                { idx: 3, val: '2' },
                { idx: 4, val: '0' },
                { idx: 5, val: '0' },
                { idx: 6, val: '1' },
                { idx: 7, val: '1' },
                { idx: 8, val: '1' },
                { idx: 9, val: '0' },
              ],
              pointers: [{ name: '第1次发送', idx: 2, tone: 'emerald' }],
              vars: [
                { name: 'cnt', value: '3 == k', tone: 'emerald' },
                { name: 'sent', value: '1 -> 0', tone: 'blue' },
              ],
            },
          },
          {
            title: '第 2 步：中间干扰脉冲 2 与重复状态 0, 0 均被防抖过滤',
            caption: '下标 3 的单个 2 未满 3 次被过滤；下标 4、5 的 0 与当前 sent = 0 相同，被 if code != sent 直接拦住，不重复发！',
            formula: '干扰 2 不满 3 次 -> 忽略；0 == sent -> 不重发',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '0', state: 'dim' },
                { idx: 1, val: '0', state: 'dim' },
                { idx: 2, val: '0✓', state: 'dim' },
                { idx: 3, val: '2(滤)', state: 'error' },
                { idx: 4, val: '0(同)', state: 'dim' },
                { idx: 5, val: '0(同)', state: 'dim' },
                { idx: 6, val: '1', state: 'active' },
                { idx: 7, val: '1', state: 'active' },
                { idx: 8, val: '1', state: 'active' },
                { idx: 9, val: '0' },
              ],
              vars: [
                { name: '已发送', value: '1 次', tone: 'blue' },
                { name: 'sent', value: '0', tone: 'amber' },
              ],
            },
          },
          {
            title: '第 3 步：下标 6, 7, 8 连续出现三个 1（!= sent=0）-> 第 2 次触发发送！',
            caption: '1 连续 3 次达标，触发第 2 次发送并更新 sent = 1；末尾单个 0 不满 3 次。全程共发送 2 次！',
            formula: '第(1)问：2 次；第(2)问：① code = 0 ② code != sent ③ cnt += 1',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '0', state: 'dim' },
                { idx: 1, val: '0', state: 'dim' },
                { idx: 2, val: '0✓', state: 'match' },
                { idx: 3, val: '2', state: 'dim' },
                { idx: 4, val: '0', state: 'dim' },
                { idx: 5, val: '0', state: 'dim' },
                { idx: 6, val: '1', state: 'window' },
                { idx: 7, val: '1', state: 'window' },
                { idx: 8, val: '1 触发!', state: 'match' },
                { idx: 9, val: '0', state: 'dim' },
              ],
              pointers: [{ name: '第2次发送', idx: 8, tone: 'emerald' }],
              vars: [{ name: '总发送次数', value: '2 次', tone: 'emerald' }],
            },
          },
        ],
      };

    // -------------------- 8. string_crypto_data --------------------
    case '2024-06-T15':
      return {
        themeTitle: '离线分段 segs + 末尾补 0 逆向原地回填加密',
        subtitle: '看清为什么必须倒序回填（p 从右往左走）以及 8 -> 11 的偏移规律',
        steps: [
          {
            title: '第 1 步：离线扫描 data，逐项比对规则 r[j] != data[i + j]（空 ①）',
            caption: '扫描 [3,5,1,6,3,8,7,5,1,8,7] 命中 3 段：[5,1](长2)、[3,8,7](长3)、[5,1](长2)；若把末尾 8,7 改为 5,1，则会再多命中 1 段共 4 段（第(1)问）！',
            formula: '空 ①：r[j] != data[i + j]  |  空 ②：h = i  |  第(1)问：4',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '3' },
                { idx: 1, val: '5', state: 'window' },
                { idx: 2, val: '1', state: 'window' },
                { idx: 3, val: '6' },
                { idx: 4, val: '3', state: 'match' },
                { idx: 5, val: '8', state: 'active' },
                { idx: 6, val: '7', state: 'match' },
                { idx: 7, val: '5', state: 'window' },
                { idx: 8, val: '1', state: 'window' },
                { idx: 9, val: '8->5' },
                { idx: 10, val: '7->1' },
              ],
              pointers: [{ name: '段长3: 8+3=11', idx: 5, tone: 'emerald' }],
              vars: [
                { name: '第(1)问', value: '4 段', tone: 'blue' },
                { name: '第(2)问', value: '8 + 3 = 11', tone: 'emerald' },
              ],
            },
          },
          {
            title: '第 2 步：末尾补 3 个 0 扩容至 14 格，写指针 p 从最右端 13 倒序回填',
            caption: '未匹配段的 segs[i][0] = 0，匹配段为段长 L，因此无论是否匹配都可统一写成 data[p] = data[j] + segs[i][0]（空 ③），匹配段写完再补前缀标记 127 + L！',
            formula: '空 ③：data[p] = data[j] + segs[i][0]（如 [3,8,7] 变为 [130, 6, 11, 10]）',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 0, val: '3' },
                { idx: 1, val: '129*', state: 'active' },
                { idx: 2, val: '7', state: 'window' },
                { idx: 3, val: '3', state: 'window' },
                { idx: 4, val: '6' },
                { idx: 5, val: '130*', state: 'active' },
                { idx: 6, val: '6', state: 'match' },
                { idx: 7, val: '11', state: 'match' },
                { idx: 8, val: '10', state: 'match' },
                { idx: 9, val: '129*', state: 'active' },
                { idx: 10, val: '7', state: 'window' },
                { idx: 11, val: '3', state: 'window' },
                { idx: 12, val: '8' },
                { idx: 13, val: '7' },
              ],
              pointers: [{ name: '<- p 倒序填完', idx: 7, tone: 'emerald' }],
              vars: [{ name: '8 加密结果', value: '11', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2025-07-T11':
      return {
        themeTitle: '定长切片分词（跳过空格）与分档同频排行',
        subtitle: '语料：“红烧肉甜咸适中 鱼汤鲜美 新鲜蔬菜鲜美”，wlen = 2',
        steps: [
          {
            title: '第 1 步：滑动窗口 line[i : i + wlen] 逐字切片，遇空格自动跳过',
            caption: '切片右边界不含末尾，长度为 wlen 必须写 line[i:i+wlen]（空 (2)）。滑到“中 鱼”时含空格，不计入字典。',
            formula: '空 (2)：line[i:i+wlen]  |  空 (4)：wcount(fname, wlen)',
            visual: {
              kind: 'array_pointers',
              cells: [
                { idx: 8, val: '鱼', state: 'dim' },
                { idx: 9, val: '汤', state: 'dim' },
                { idx: 10, val: '鲜', state: 'match' },
                { idx: 11, val: '美', state: 'match' },
                { idx: 12, val: '␣', state: 'error' },
                { idx: 13, val: '新', state: 'window' },
                { idx: 14, val: '鲜', state: 'window' },
              ],
              pointers: [{ name: 'i:i+2', idx: 10, tone: 'emerald' }],
              vars: [
                { name: 'dic["鲜美"]', value: '2 次', tone: 'emerald' },
                { name: '空格切片', value: '跳过', tone: 'red' },
              ],
            },
          },
          {
            title: '第 2 步：findmax 逐档寻找次大频次，支持同频并列全部输出',
            caption: '外层循环 n 档，内层用 m2 < words[j][1] < m1 找严格小于上一档 m1 的最大频次并更新 m2 = words[j][1]（空 (3)）。',
            formula: '空 (3)：m2 = words[j][1]  |  第(1)问：鲜美 新鲜，频次 2',
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: [
                { label: '鲜美', value: 2, maxVal: 3, state: 'selected' },
                { label: '新鲜', value: 2, maxVal: 3, state: 'selected' },
                { label: '红烧', value: 1, maxVal: 3, state: 'normal' },
                { label: '鱼汤', value: 1, maxVal: 3, state: 'normal' },
              ],
              vars: [{ name: '第 1 档频次', value: '2 (并列输出)', tone: 'emerald' }],
            },
          },
        ],
      };

    case '2023-01-T14': {
      const air = computeAirQualityStats('PM2.5', '城市A', 34.6);
      return {
        themeTitle: 'Pandas 布尔行筛选与 12 个月 PM2.5 超均线统计',
        subtitle: '城市 A 全年月均值 vs 年均参考线 y = 34.6',
        steps: [
          {
            title: '第 1 步：第(1)问 — DataFrame 布尔行筛选必须写 df[条件]',
            caption: 'df["类型"] == "PM2.5" 只生成 True/False 布尔序列，必须传回 df[...] 索引才能得到筛选后的新表（选 D）。',
            formula: '空 (1)：D（df = df[df["类型"] == "PM2.5"]）',
            visual: {
              kind: 'circuit_signal',
              blocks: [
                { id: 'csv', label: '原始 CSV 表', sub: 'PM2.5 / PM10 / O3', level: 'mid' },
                { id: 'mask', label: 'df["类型"]=="PM2.5"', sub: '布尔掩码 True/False', level: 'active' },
                { id: 'df', label: 'df[掩码]', sub: '仅保留 PM2.5 行', level: 'high' },
                { id: 'mean', label: 'df["城市A"].mean()', sub: '求当日均值 sd', level: 'active' },
              ],
              activeLinkIdx: 2,
              meters: [{ name: '第(1)问', value: '选 D', tone: 'emerald' }].map((m) => ({
                label: m.name,
                value: m.value,
                tone: m.tone as VisualTone,
              })),
            },
          },
          {
            title: '第 2 步：第(2)问 — 按 mdays[m] 累加日均值并绘制折线图',
            caption: '外层遍历 12 个月，内层遍历 range(1, mdays[m] + 1)（空 ①），执行 sm += sd（空 ②），算完月均值存入 pm 后 plt.plot(range(1, 13), pm)（空 ③）。',
            formula: '① mdays[m]  ② sm += sd  ③ pm',
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: air.monthlyValues.slice(0, 6).map((v, i) => ({
                label: `${i + 1}月`,
                value: Number(v.toFixed(1)),
                maxVal: 60,
                state: v > 34.6 ? 'exceed' : 'selected',
              })),
              threshold: { value: 34.6, label: '年均线 34.6' },
              vars: [{ name: '上半年超标', value: '1, 2, 3 月 (3个)', tone: 'red' }],
            },
          },
          {
            title: '第 3 步：第(3)问 — 全年 12 个月对照均线 34.6，共 5 个月超标',
            caption: '冬季 1、2、3 月与 11、12 月 PM2.5 浓度明显高于年均参考线 34.6，合计 5 个月超标！',
            formula: '超标月份：1, 2, 3, 11, 12 月 => 第(3)问：5 个月',
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: air.monthlyValues.map((v, i) => ({
                label: `${i + 1}月`,
                value: Number(v.toFixed(1)),
                maxVal: 60,
                state: v > 34.6 ? 'exceed' : 'normal',
              })),
              threshold: { value: 34.6, label: '年均线 34.6' },
              vars: [{ name: '全年超标月数', value: `${air.exceedingCount} 个月`, tone: 'red' }],
            },
          },
        ],
      };
    }

    default:
      return buildPythonExecutionSequence(question, moduleId);
  }
}

// ============================================================================
// PART 2: Smart Visual Animation Builder for ALL 84 Lab Practice Questions
// ============================================================================

function splitClauses(text: string): string[] {
  const raw = text
    .split(/[；。!！]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (raw.length >= 2) return raw.slice(0, 4);
  if (raw.length === 1) {
    const sub = raw[0]
      .split(/[，,]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (sub.length >= 2) {
      const mid = Math.ceil(sub.length / 2);
      return [sub.slice(0, mid).join('，'), sub.slice(mid).join('，')];
    }
    return [raw[0]];
  }
  return ['对照题干条件与公式逐步推演即可得出结论。'];
}

function extractBinaryStr(text: string): string | null {
  const m = text.match(/\b([01]{4,8})\b/);
  return m ? m[1] : null;
}

function extractNumArray(text: string): number[] | null {
  const m = text.match(/\[(\s*-?\d+(?:\s*,\s*-?\d+){2,10}\s*)\]/);
  if (!m) return null;
  const nums = m[1]
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  return nums.length >= 3 ? nums : null;
}

export function buildPracticeExplanationSequence(
  q: PracticeQuestion
): ExplanationVisualSequence {
  const rightOpt = q.options[q.correctIndex] ?? '';
  const rightLetter = String.fromCharCode(65 + q.correctIndex);

  // Bespoke high-impact animations for signature practice questions
  if (q.id === 'enc-b1') {
    const bits = [1, 0, 1, 1, 0] as const;
    const weights = [16, 8, 4, 2, 1];
    return {
      themeTitle: '二进制按权展开动态累加',
      subtitle: '(10110)₂ -> 十进制位权求和',
      steps: [
        {
          title: '第 1 步：从右往左标出各位 2 的幂次位权',
          caption: '5 位二进制从高位到低位的位权依次为 16、8、4、2、1。',
          visual: {
            kind: 'bits_storage',
            mode: 'bits',
            bits: bits.map((b, i) => ({ bit: b, weight: weights[i], active: false })),
            summary: '等待筛选位值为 1 的权重',
          },
        },
        {
          title: '第 2 步：点亮所有为 1 的比特位并累加权重',
          caption: '位值为 1 的位对应权重 16、4、2；位值为 0 的位不计入。',
          formula: '1×16 + 0×8 + 1×4 + 1×2 + 0×1 = 22',
          visual: {
            kind: 'bits_storage',
            mode: 'bits',
            bits: bits.map((b, i) => ({ bit: b, weight: weights[i], active: b === 1 })),
            summary: '16 + 4 + 2 = 22（选 B）',
          },
        },
      ],
    };
  }

  if (q.id === 'enc-i1') {
    const bits = [1, 1, 0, 0, 0, 1, 0, 1] as const;
    const weights = [128, 64, 32, 16, 8, 4, 2, 1];
    return {
      themeTitle: '197 拆解 2 的幂与四位合一转十六进制',
      subtitle: '197 = 128 + 64 + 4 + 1 -> (1100 0101)₂ -> C5H',
      steps: [
        {
          title: '第 1 步：拼凑 2 的幂次得到 8 位二进制 11000101',
          caption: '197 = 128 + 64 + 4 + 1，故最高位与最低位均为 1。',
          formula: '128 + 64 + 4 + 1 = 197',
          visual: {
            kind: 'bits_storage',
            mode: 'bits',
            bits: bits.map((b, i) => ({
              bit: b,
              weight: weights[i],
              active: b === 1,
              group: i < 4 ? '高4位' : '低4位',
            })),
            summary: '(11000101)₂',
          },
        },
        {
          title: '第 2 步：四位一组转十六进制：1100 = C，0101 = 5',
          caption: '高四位 1100 = 8+4 = 12 = C，低四位 0101 = 4+1 = 5，合并得 C5H！',
          formula: '1100(C) | 0101(5) => C5H（选 A）',
          visual: {
            kind: 'bits_storage',
            mode: 'formula',
            formulaBlocks: [
              { label: '高 4 位 1100', expr: '8 + 4 = 12', result: 'C', active: true },
              { label: '低 4 位 0101', expr: '4 + 1 = 5', result: '5', active: true },
              { label: '合并结果', expr: 'C + 5', result: 'C5H', active: true },
            ],
            summary: '最低位 1，最高位 1，十六进制 C5H',
          },
        },
      ],
    };
  }

  if (q.id === 'py-b1') {
    const chars = 'ZheJiang'.split('');
    return {
      themeTitle: 'Python 字符串切片 s[1:5]（含头不含尾）',
      subtitle: 's = "ZheJiang" 索引区间动态标亮',
      steps: [
        {
          title: '第 1 步：标出每个字符的正下标 0..7，定位起点 1 与终点 5',
          caption: '起点下标 1 指向 "h"（包含），终点下标 5 指向 "a"（不包含！）。',
          formula: '起始 = 1 (含) -> 终止 = 5 (不含)',
          visual: {
            kind: 'array_pointers',
            cells: chars.map((ch, idx) => ({
              idx,
              val: ch,
              state: idx === 1 ? 'active' : idx === 5 ? 'error' : 'normal',
            })),
            pointers: [
              { name: 'start=1(含)', idx: 1, tone: 'emerald' },
              { name: 'stop=5(不含)', idx: 5, tone: 'red' },
            ],
          },
        },
        {
          title: '第 2 步：截取下标 1, 2, 3, 4 -> 得到 "heJi"',
          caption: '将高亮区间内的 4 个字符拼接即得结果 "heJi"（选 B）。',
          formula: 's[1:5] == "heJi"',
          visual: {
            kind: 'array_pointers',
            cells: chars.map((ch, idx) => ({
              idx,
              val: ch,
              state: idx >= 1 && idx < 5 ? 'match' : 'dim',
            })),
            vars: [{ name: 's[1:5]', value: '"heJi"', tone: 'emerald' }],
          },
        },
      ],
    };
  }

  if (q.id === 'py-i2' || q.id === 'py-c1') {
    const is2D = q.id === 'py-c1';
    return {
      themeTitle: is2D ? '二维列表 [[0]*3]*2 共享行引用陷阱' : '列表赋值 b = a（浅引用）vs 切片拷贝 c = a[:]',
      subtitle: '内存对象指针图解，一眼看穿“改一个为什么另一个也跟着变”',
      steps: [
        {
          title: is2D ? '第 1 步：[[0]*3]*2 让第 0 行与第 1 行指向同一块内存' : '第 1 步：b = a 共享原对象，c = a[:] 开辟独立新对象',
          caption: is2D
            ? '乘号 * 2 只复制了同一行列表对象的地址引用，两行其实指向同一个 [0, 0, 0]！'
            : '变量 a 和 b 绑定同一份 [1, 2, 3]；而切片 a[:] 在堆内存中复制出全新列表供 c 指向。',
          visual: {
            kind: 'memory_refs',
            vars: is2D
              ? [
                  { name: 'a[0]', targetId: 'row0', tone: 'blue' },
                  { name: 'a[1]', targetId: 'row0', tone: 'red' },
                ]
              : [
                  { name: 'a', targetId: 'list1', tone: 'blue' },
                  { name: 'b', targetId: 'list1', tone: 'amber' },
                  { name: 'c', targetId: 'list2', tone: 'emerald' },
                ],
            objects: is2D
              ? [{ id: 'row0', type: 'list (共享行!)', value: '[0, 0, 0]', shared: true, highlight: true }]
              : [
                  { id: 'list1', type: 'list #1', value: '[1, 2, 3]', shared: true },
                  { id: 'list2', type: 'list #2 (独立)', value: '[1, 2, 3]' },
                ],
          },
        },
        {
          title: is2D ? '第 2 步：改 a[0][0] = 9，共享行同步变 9！' : '第 2 步：b.append(4) 同步改变 a，但 c 毫发无损',
          caption: q.explanation,
          formula: is2D ? 'a[1][0] == 9；正确写法：[[0]*3 for _ in range(2)]' : 'len(a) = 4, len(c) = 3（选 C）',
          visual: {
            kind: 'memory_refs',
            vars: is2D
              ? [
                  { name: 'a[0]', targetId: 'row0', tone: 'blue' },
                  { name: 'a[1]', targetId: 'row0', tone: 'red' },
                ]
              : [
                  { name: 'a', targetId: 'list1', tone: 'blue' },
                  { name: 'b', targetId: 'list1', tone: 'amber' },
                  { name: 'c', targetId: 'list2', tone: 'emerald' },
                ],
            objects: is2D
              ? [{ id: 'row0', type: 'list (被联动修改!)', value: '[9, 0, 0]', shared: true, highlight: true }]
              : [
                  { id: 'list1', type: 'list #1 (len=4)', value: '[1, 2, 3, 4]', shared: true, highlight: true },
                  { id: 'list2', type: 'list #2 (len=3)', value: '[1, 2, 3]' },
                ],
          },
        },
      ],
    };
  }

  // Domain-specific smart visual builders by labId (covers all 14 labs / 84 questions)
  const clauses = splitClauses(q.explanation);
  const fullText = `${q.title} ${q.code ?? ''} ${q.explanation}`;

  switch (q.labId) {
    case 'encoding': {
      const bin = extractBinaryStr(fullText);
      if (bin) {
        const digits = bin.split('').map((c) => (c === '1' ? 1 : 0)) as (0 | 1)[];
        const len = digits.length;
        return {
          themeTitle: '进制与位权可视化推演',
          subtitle: `二进制序列 (${bin})₂ 位权拆解`,
          steps: [
            {
              title: '第 1 步：列出二进制位与对应 2 的幂次位权',
              caption: clauses[0] ?? q.explanation,
              visual: {
                kind: 'bits_storage',
                mode: 'bits',
                bits: digits.map((b, i) => ({ bit: b, weight: 2 ** (len - 1 - i), active: false })),
                summary: `共 ${len} 位二进制`,
              },
            },
            {
              title: '第 2 步：激活有效位并得出结论',
              caption: clauses.slice(1).join('；') || q.explanation,
              formula: `正确答案 ${rightLetter}：${rightOpt}`,
              visual: {
                kind: 'bits_storage',
                mode: 'bits',
                bits: digits.map((b, i) => ({ bit: b, weight: 2 ** (len - 1 - i), active: b === 1 })),
                summary: `结论：${rightOpt}`,
              },
            },
          ],
        };
      }
      return {
        themeTitle: '多媒体容量与编码换算分步图解',
        subtitle: '将存储公式拆解为可读的乘除计算块',
        steps: [
          {
            title: '第 1 步：列出编码与存储换算公式',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'bits_storage',
              mode: 'formula',
              formulaBlocks: [
                { label: '核心规则', expr: clauses[0]?.slice(0, 26) ?? '按存储公式代入', result: '代入参数', active: true },
                { label: '单位换算', expr: '÷ 8 (bit->Byte) / ÷ 1024', result: '对齐单位', active: false },
              ],
            },
          },
          {
            title: '第 2 步：逐步约分得出最终结果',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'bits_storage',
              mode: 'formula',
              formulaBlocks: [
                { label: '参数计算', expr: clauses[0]?.slice(0, 26) ?? '代入计算', result: '完成', active: false },
                { label: '最终结论', expr: `选项 ${rightLetter}`, result: rightOpt.slice(0, 22), active: true },
              ],
              summary: q.explanation,
            },
          },
        ],
      };
    }

    case 'python': {
      const nums = extractNumArray(fullText);
      if (nums) {
        return {
          themeTitle: 'Python 容器与表达式追踪演示',
          subtitle: '动态展示列表元素变化与表达式求值结果',
          steps: [
            {
              title: '第 1 步：初始数据与语法规则定位',
              caption: clauses[0] ?? q.explanation,
              visual: {
                kind: 'array_pointers',
                cells: nums.map((n, i) => ({ idx: i, val: String(n), state: i === 0 ? 'active' : 'normal' })),
                vars: [{ name: '序列长度', value: String(nums.length), tone: 'blue' }],
              },
            },
            {
              title: '第 2 步：执行操作后验证输出',
              caption: clauses.slice(1).join('；') || q.explanation,
              formula: `正确答案 ${rightLetter}：${rightOpt}`,
              visual: {
                kind: 'array_pointers',
                cells: nums.map((n, i) => ({ idx: i, val: String(n), state: 'match' })),
                vars: [{ name: '结果', value: rightOpt.slice(0, 22), tone: 'emerald' }],
              },
            },
          ],
        };
      }
      return {
        themeTitle: 'Python 语义与内存模型分步演示',
        subtitle: '拆解核心对象类型、运算符规则与最终输出',
        steps: [
          {
            title: '第 1 步：分析输入对象与语法特性',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'memory_refs',
              vars: [{ name: '待求值', targetId: 'obj1', tone: 'blue' }],
              objects: [{ id: 'obj1', type: 'Python 规则', value: clauses[0]?.slice(0, 26) ?? q.title.slice(0, 24), highlight: true }],
            },
          },
          {
            title: '第 2 步：得出精确运行结果',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'memory_refs',
              vars: [
                { name: '推演依据', targetId: 'obj1', tone: 'blue' },
                { name: `选 ${rightLetter}`, targetId: 'obj2', tone: 'emerald' },
              ],
              objects: [
                { id: 'obj1', type: '核心原理', value: clauses[0]?.slice(0, 22) ?? '规则校验' },
                { id: 'obj2', type: '最终输出', value: rightOpt.slice(0, 26), highlight: true },
              ],
            },
          },
        ],
      };
    }

    case 'algorithms':
    case 'two_pointers_window_interval':
    case 'string_crypto_data': {
      const nums = extractNumArray(fullText) ?? [3, 9, 15, 22, 31, 45, 58, 72];
      const mid = Math.floor((nums.length - 1) / 2);
      return {
        themeTitle:
          q.labId === 'algorithms'
            ? '查找/排序指针演化分步图解'
            : q.labId === 'two_pointers_window_interval'
              ? '双指针与滑动窗口边界动态图解'
              : '字符串切片与数组回填动态图解',
        subtitle: '同步追踪索引范围、关键指针与推演结论',
        steps: [
          {
            title: '第 1 步：确定初始区间与关键指针位置',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'array_pointers',
              cells: nums.slice(0, 10).map((n, i) => ({
                idx: i,
                val: String(n),
                state: i === mid ? 'active' : 'window',
              })),
              pointers: [
                { name: 'i', idx: 0, tone: 'blue' },
                { name: 'm', idx: mid, tone: 'amber' },
                { name: 'j', idx: Math.min(nums.length, 10) - 1, tone: 'emerald' },
              ],
            },
          },
          {
            title: '第 2 步：依据核心判断条件推进并锁定答案',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'array_pointers',
              cells: nums.slice(0, 10).map((n, i) => ({
                idx: i,
                val: String(n),
                state: i === mid ? 'match' : i < mid ? 'dim' : 'window',
              })),
              pointers: [{ name: '命中/锚点', idx: mid, tone: 'emerald' }],
              vars: [{ name: `答案 ${rightLetter}`, value: rightOpt.slice(0, 24), tone: 'emerald' }],
            },
          },
        ],
      };
    }

    case 'pandas': {
      const isSlice = /loc|切片|\[1:3\]/.test(fullText);
      const isClean = /drop|fillna|NaN|清洗/.test(fullText);
      const isGroup = /groupby|sort_values|平均/.test(fullText);
      return {
        themeTitle: isSlice
          ? 'Pandas 位置切片 df[1:3] 与标签切片 df.loc[1:3] 对比图解'
          : isClean
            ? 'Pandas 数据清洗（dropna / fillna / drop）操作流图解'
            : isGroup
              ? 'Pandas 分组聚合 groupby 与排序 sort_values 流水线图解'
              : 'Pandas DataFrame 列索引与布尔掩码筛选动态图解',
        subtitle: '拆解输入表 -> 条件掩码/变换规则 -> 输出结果表',
        steps: [
          {
            title: '第 1 步：审清 DataFrame 轴向与语法规则',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'timeline_bars',
              layout: 'intervals',
              items: isSlice
                ? [
                    { label: 'df[1:3] 位置切片', sub: '取索引 1, 2（左闭右开）', start: 20, end: 60, value: 2, maxVal: 100, state: 'active' },
                    { label: 'df.loc[1:3] 标签切片', sub: '取标签 1, 2, 3（双闭）', start: 20, end: 80, value: 3, maxVal: 100, state: 'selected' },
                  ]
                : isClean
                  ? [
                      { label: 'axis=0 行方向', sub: '按行索引删除 / dropna 删整行', start: 0, end: 50, value: 50, maxVal: 100, state: 'active' },
                      { label: 'axis=1 列方向', sub: '按列名删除 / fillna 填充空值', start: 0, end: 85, value: 85, maxVal: 100, state: 'selected' },
                    ]
                  : isGroup
                    ? [
                        { label: '1. groupby 分组', sub: 'as_index=False 保留分组列', start: 0, end: 45, value: 45, maxVal: 100, state: 'active' },
                        { label: '2. mean() 聚合', sub: '计算各组均值', start: 45, end: 75, value: 30, maxVal: 100, state: 'active' },
                        { label: '3. sort_values', sub: 'ascending=False 降序', start: 75, end: 100, value: 25, maxVal: 100, state: 'selected' },
                      ]
                    : [
                        { label: '原始 DataFrame', sub: '逐行计算布尔掩码 True/False', start: 0, end: 100, value: 100, maxVal: 100, state: 'normal' },
                        { label: '条件表达式', sub: '使用 & / | 且加小括号', start: 15, end: 75, value: 60, maxVal: 100, state: 'active' },
                      ],
            },
          },
          {
            title: '第 2 步：核验输出形态与易错陷阱，锁定正确答案',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'timeline_bars',
              layout: 'bars',
              items: [
                { label: `规则核验通过 (${rightLetter})`, sub: rightOpt.slice(0, 26), value: 100, maxVal: 100, state: 'selected' },
              ],
            },
          },
        ],
      };
    }

    case 'datastructures': {
      const isStackOrQueue = /栈|队列|LIFO|FIFO|出队|入栈|出栈/.test(fullText);
      if (isStackOrQueue) {
        const isQueue = /队列|FIFO|队首|队尾|循环队列/.test(fullText);
        return {
          themeTitle: isQueue ? 'FIFO 队列入队/出队动态图解' : 'LIFO 栈入栈/出栈动态图解',
          subtitle: isQueue ? '队尾入队、队首出队（先进先出）' : '栈顶压入、栈顶弹出（后进先出）',
          steps: [
            {
              title: '第 1 步：元素依次进入容器',
              caption: clauses[0] ?? q.explanation,
              visual: {
                kind: 'stack_queue',
                mode: isQueue ? 'queue' : 'stack',
                items: [
                  { label: '元素 1', state: 'normal' },
                  { label: '元素 2', state: 'active' },
                  { label: '元素 3', state: 'highlight' },
                ],
                actionBadge: isQueue ? 'tail 尾端入队' : 'top 栈顶压入',
              },
            },
            {
              title: '第 2 步：按顺序弹出/校验得出最终结论',
              caption: clauses.slice(1).join('；') || q.explanation,
              formula: `正确答案 ${rightLetter}：${rightOpt}`,
              visual: {
                kind: 'stack_queue',
                mode: isQueue ? 'queue' : 'stack',
                items: [{ label: '剩余状态', state: 'normal' }],
                output: [rightOpt.slice(0, 26)],
                actionBadge: `验证结果：选 ${rightLetter}`,
              },
            },
          ],
        };
      }
      return {
        themeTitle: '静态链表指针域动态重连图解',
        subtitle: '物理数组下标 + 逻辑指针箭头同步展示',
        steps: [
          {
            title: '第 1 步：定位前驱指针 q 与目标节点 p',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'linked_list',
              head: 0,
              nodes: [
                { idx: 0, val: 'head', next: 1, state: 'normal' },
                { idx: 1, val: '前驱 q', next: 2, state: 'active' },
                { idx: 2, val: '节点 p', next: 3, state: 'new' },
                { idx: 3, val: '后继', next: -1 },
              ],
              pointers: [
                { name: 'q', idx: 1, tone: 'blue' },
                { name: 'p', idx: 2, tone: 'amber' },
              ],
            },
          },
          {
            title: '第 2 步：更新指针域完成链表修改',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'linked_list',
              head: 0,
              nodes: [
                { idx: 0, val: 'head', next: 1, state: 'merged' },
                { idx: 1, val: '前驱 q', next: 3, state: 'merged' },
                { idx: 2, val: '已改/删', next: 3, state: 'deleted' },
                { idx: 3, val: '后继', next: -1, state: 'merged' },
              ],
              pointers: [{ name: '新连接', idx: 1, tone: 'emerald' }],
              chainOutput: [rightOpt.slice(0, 28)],
            },
          },
        ],
      };
    }

    case 'binarytree':
    case 'recursion_statemachine_tournament': {
      const isTree = q.labId === 'binarytree' || /递归|调用树/.test(fullText);
      if (isTree) {
        return {
          themeTitle: q.labId === 'binarytree' ? '二叉树结构与遍历顺序动态图解' : '递归调用树展开与回溯图解',
          subtitle: q.labId === 'binarytree' ? '高亮节点访问顺序与父子下标关系' : '递推向下展开，触底向上回溯汇总',
          steps: [
            {
              title: '第 1 步：展开树形结构与左右分支',
              caption: clauses[0] ?? q.explanation,
              visual: {
                kind: 'binary_tree',
                nodes: [
                  { id: '0', label: '根', x: 180, y: 30, sub: 'idx 0', state: 'root' },
                  { id: '1', label: '左', x: 105, y: 92, sub: '2i+1', state: 'active' },
                  { id: '2', label: '右', x: 255, y: 92, sub: '2i+2' },
                  { id: '3', label: '叶1', x: 65, y: 150, state: 'active' },
                  { id: '4', label: '叶2', x: 145, y: 150 },
                ],
                edges: [
                  { from: '0', to: '1', highlight: true },
                  { from: '0', to: '2' },
                  { from: '1', to: '3', highlight: true },
                  { from: '1', to: '4' },
                ],
              },
            },
            {
              title: '第 2 步：汇总遍历/回溯结果锁定答案',
              caption: clauses.slice(1).join('；') || q.explanation,
              formula: `正确答案 ${rightLetter}：${rightOpt}`,
              visual: {
                kind: 'binary_tree',
                nodes: [
                  { id: '0', label: '根', x: 180, y: 30, state: 'highlight' },
                  { id: '1', label: '左', x: 105, y: 92, state: 'visited' },
                  { id: '2', label: '右', x: 255, y: 92, state: 'visited' },
                  { id: '3', label: '叶1', x: 65, y: 150, state: 'visited' },
                  { id: '4', label: '叶2', x: 145, y: 150, state: 'visited' },
                ],
                edges: [
                  { from: '0', to: '1', highlight: true },
                  { from: '0', to: '2', highlight: true },
                  { from: '1', to: '3', highlight: true },
                  { from: '1', to: '4', highlight: true },
                ],
                seqTitle: '推演结论',
                sequence: [{ label: `${rightLetter}: ${rightOpt.slice(0, 26)}`, accent: true }],
              },
            },
          ],
        };
      }
      return {
        themeTitle: '状态机与擂台逻辑动态推演',
        subtitle: '追踪状态变量跃迁与判定边界',
        steps: [
          {
            title: '第 1 步：观察初始状态与状态转移条件',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'circuit_signal',
              blocks: [
                { id: 's1', label: '输入序列', sub: '逐项读取', level: 'mid' },
                { id: 's2', label: '状态判定', sub: '比较 / 计数', level: 'active' },
                { id: 's3', label: '状态更新', sub: '输出 / 触发', level: 'low' },
              ],
              activeLinkIdx: 1,
            },
          },
          {
            title: '第 2 步：完成状态收敛，锁定正确结论',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'circuit_signal',
              blocks: [
                { id: 's1', label: '输入序列', sub: '扫描完成', level: 'high' },
                { id: 's2', label: '边界满足', sub: '判定通过', level: 'high' },
                { id: 's3', label: `结论 ${rightLetter}`, sub: rightOpt.slice(0, 16), level: 'active' },
              ],
              activeLinkIdx: 2,
            },
          },
        ],
      };
    }

    case 'threeview':
      return {
        themeTitle: '三视图“长对正 · 高平齐 · 宽相等”投影解析',
        subtitle: '直观对照主视图、俯视图与左视图的可见轮廓线与虚线',
        steps: [
          {
            title: '第 1 步：定位形体特征与三视图投影对应关系',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'geometry_force',
              mode: 'threeview',
              views: [
                { name: '主视图', desc: '反映长与高（正面投影）', active: true, hasHidden: /虚线|槽|孔/.test(fullText) },
                { name: '左视图', desc: '与主视图高平齐', active: true },
                { name: '俯视图', desc: '与主视图长对正', active: false },
              ],
            },
          },
          {
            title: '第 2 步：核对可见实线、不可见虚线与点画线中心线',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'geometry_force',
              mode: 'threeview',
              views: [
                { name: '主视图', desc: '轮廓线 + 内部虚线核验', active: true, hasHidden: true },
                { name: '左视图', desc: '宽相等校验完成', active: true, hasHidden: true },
                { name: '俯视图', desc: `结论：${rightOpt.slice(0, 14)}`, active: true },
              ],
            },
          },
        ],
      };

    case 'mechanics': {
      const fType: 'tension' | 'compression' | 'bending' | 'shear' | 'torsion' = /拉/.test(fullText)
        ? 'tension'
        : /压/.test(fullText)
          ? 'compression'
          : /弯/.test(fullText)
            ? 'bending'
            : /剪/.test(fullText)
              ? 'shear'
              : 'torsion';
      const fLabelMap = {
        tension: '受拉（两端向外拉伸）',
        compression: '受压（两端向内挤压）',
        bending: '受弯曲（横向载荷产生弯矩）',
        shear: '受剪切（错位反向剪切力）',
        torsion: '受扭转（两端反向力偶扭矩）',
      };
      return {
        themeTitle: '机械构件受力与弹性变形动态图解',
        subtitle: '分析外力作用方向与构件形变趋势',
        steps: [
          {
            title: '第 1 步：施加外力，判断力线方向与支点约束',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'geometry_force',
              mode: 'force',
              forceType: fType,
              forceLabel: fLabelMap[fType],
              activePhase: 0,
            },
          },
          {
            title: '第 2 步：观察构件形变特征，判定受力形式',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'geometry_force',
              mode: 'force',
              forceType: fType,
              forceLabel: `${rightLetter} · ${rightOpt.slice(0, 22)}`,
              activePhase: 1,
            },
          },
        ],
      };
    }

    case 'control':
    case 'electronics':
    case 'logic':
    case 'network': {
      const labelSets =
        q.labId === 'control'
          ? ['设定输入', '控制器', '执行器', '被控对象/反馈']
          : q.labId === 'electronics'
            ? ['传感分压', '二极管/基极', '三极管状态', '集电极/负载']
            : q.labId === 'logic'
              ? ['2/6脚电平', '1/3 & 2/3比较', '555/逻辑门', '3脚输出/7脚']
              : ['终端感知', 'IP/子网掩码', 'TCP/IP传输', 'Web/服务器'];
      const isHigh = /高电平|导通|饱和|闭合|1|吸合/.test(rightOpt + q.explanation);
      return {
        themeTitle:
          q.labId === 'control'
            ? '控制系统信号流与反馈闭环图解'
            : q.labId === 'electronics'
              ? '电子电路高低电平与导通路径推演'
              : q.labId === 'logic'
                ? 'NE555 阈值比较与逻辑门电平传递图解'
                : '信息系统与网络协议数据流追踪',
        subtitle: '逐级追踪信号从输入端到输出端的电平与状态变化',
        steps: [
          {
            title: '第 1 步：分析输入信号与前置检测条件',
            caption: clauses[0] ?? q.explanation,
            visual: {
              kind: 'circuit_signal',
              blocks: [
                { id: 'b0', label: labelSets[0], sub: '输入变化', level: 'active' },
                { id: 'b1', label: labelSets[1], sub: '阈值/规则判断', level: 'mid' },
                { id: 'b2', label: labelSets[2], sub: '待切换', level: 'low' },
                { id: 'b3', label: labelSets[3], sub: '待输出', level: 'off' },
              ],
              activeLinkIdx: 0,
            },
          },
          {
            title: '第 2 步：信号逐级传递至输出端，锁定最终状态',
            caption: clauses.slice(1).join('；') || q.explanation,
            formula: `正确答案 ${rightLetter}：${rightOpt}`,
            visual: {
              kind: 'circuit_signal',
              blocks: [
                { id: 'b0', label: labelSets[0], sub: '已触发', level: 'high' },
                { id: 'b1', label: labelSets[1], sub: '条件满足', level: 'high' },
                { id: 'b2', label: labelSets[2], sub: isHigh ? '导通/有效(1)' : '截止/低(0)', level: isHigh ? 'active' : 'low' },
                { id: 'b3', label: labelSets[3], sub: rightOpt.slice(0, 14), level: isHigh ? 'high' : 'mid' },
              ],
              activeLinkIdx: 2,
              meters: [{ label: `推演结论 (${rightLetter})`, value: rightOpt.slice(0, 24), tone: 'emerald' }],
            },
          },
        ],
      };
    }
  }
}
