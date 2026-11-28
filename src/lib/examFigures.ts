// Structured visual diagram specifications for Zhejiang Gaokao / Xuekao exam questions
// that originally included flowcharts, binary trees, data tables, linked-list diagrams, or charts.
// Rendered as razor-sharp inline SVG & responsive HTML tables inside ExamQuestionFigure.tsx.

export type FlowchartNodeShape = 'terminator' | 'process' | 'decision' | 'io' | 'blank';

export interface FlowchartNode {
  id: string;
  x: number; // center x in SVG viewBox coordinates
  y: number; // center y in SVG viewBox coordinates
  w: number;
  h: number;
  shape: FlowchartNodeShape;
  label: string;
  subLabel?: string;
}

export interface FlowchartEdge {
  from: string;
  to: string;
  label?: string; // e.g. 'Y', 'N'
  points?: Array<[number, number]>; // optional explicit polyline waypoints
  labelPos?: [number, number];
}

export interface FlowchartDiagram {
  kind: 'flowchart';
  title: string;
  subtitle?: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  nodes: FlowchartNode[];
  edges: FlowchartEdge[];
}

export interface TreeNodeSpec {
  id: string;
  label: string;
  x: number; // 0..100 normalized or viewBox coords
  y: number;
  sub?: string;
  highlight?: 'root' | 'leaf' | 'target' | 'normal';
}

export interface SingleTreeSpec {
  title?: string;
  badge?: string; // e.g. 'A', 'B', 'C', 'D'
  viewBoxWidth: number;
  viewBoxHeight: number;
  nodes: TreeNodeSpec[];
  edges: Array<{ from: string; to: string; dashed?: boolean }>;
}

export interface BinaryTreeDiagram {
  kind: 'binary_tree';
  title: string;
  subtitle?: string;
  mainTree?: SingleTreeSpec;
  optionTrees?: SingleTreeSpec[]; // 4-up A/B/C/D comparison trees
}

export interface DataTableBlock {
  title: string;
  headers: string[];
  rows: string[][];
  highlightCol?: number;
  highlightRows?: number[];
  footnote?: string;
}

export interface DataTableDiagram {
  kind: 'data_table';
  title: string;
  subtitle?: string;
  tables: DataTableBlock[];
}

export interface LineChartDiagram {
  kind: 'line_chart';
  title: string;
  subtitle?: string;
  xLabel: string;
  yLabel: string;
  points: Array<{ x: string; y: number }>;
  yMin: number;
  yMax: number;
  threshold?: { value: number; label: string };
}

export interface LinkedGraphNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  tone?: 'blue' | 'emerald' | 'amber' | 'slate' | 'red';
}

export interface LinkedGraphDiagram {
  kind: 'linked_graph';
  title: string;
  subtitle?: string;
  lanes: Array<{
    laneTitle: string;
    viewBoxWidth: number;
    viewBoxHeight: number;
    nodes: LinkedGraphNode[];
    edges: Array<{ from: string; to: string; label?: string; dashed?: boolean }>;
    pointers?: Array<{ name: string; targetId: string; tone: 'blue' | 'amber' | 'emerald' }>;
  }>;
}

export type ExamFigurePart =
  | FlowchartDiagram
  | BinaryTreeDiagram
  | DataTableDiagram
  | LineChartDiagram
  | LinkedGraphDiagram;

export interface ExamQuestionFigureSpec {
  questionId: string;
  caption: string;
  parts: ExamFigurePart[];
}

export const EXAM_QUESTION_FIGURES: Record<string, ExamQuestionFigureSpec> = {
  // ============================================================================
  // 1. FLOWCHARTS (7 Core Zhejiang Gaokao / Xuekao Flowchart Questions)
  // ============================================================================
  '2026-06-T12': {
    questionId: '2026-06-T12',
    caption: '原题流程图 · 删除单向链表中数据域小于 0 的节点',
    parts: [
      {
        kind: 'flowchart',
        title: '链表删除负数节点部分流程图',
        subtitle: '节点格式 d[p] = [数据域, 指针域]，空指针为 -1',
        viewBoxWidth: 560,
        viewBoxHeight: 450,
        nodes: [
          { id: 'init', x: 250, y: 34, w: 180, h: 36, shape: 'process', label: 'p ← head, q ← -1' },
          { id: 'loop', x: 250, y: 108, w: 150, h: 52, shape: 'decision', label: 'p != -1 ?' },
          { id: 'neg', x: 250, y: 194, w: 164, h: 52, shape: 'decision', label: 'd[p][0] < 0 ?' },
          { id: 'isHead', x: 145, y: 280, w: 136, h: 50, shape: 'decision', label: 'q == -1 ?' },
          { id: 'b1', x: 75, y: 360, w: 112, h: 36, shape: 'blank', label: '____(1)____', subLabel: '删头节点' },
          { id: 'b2', x: 215, y: 360, w: 112, h: 36, shape: 'blank', label: '____(2)____', subLabel: '删中间/尾节点' },
          { id: 'b3', x: 380, y: 280, w: 120, h: 36, shape: 'blank', label: '____(3)____', subLabel: '保留并记录前驱' },
          { id: 'step', x: 250, y: 422, w: 150, h: 34, shape: 'process', label: 'p ← d[p][1]' },
          { id: 'ret', x: 470, y: 108, w: 118, h: 36, shape: 'terminator', label: '返回 head' },
        ],
        edges: [
          { from: 'init', to: 'loop' },
          { from: 'loop', to: 'ret', label: 'N', labelPos: [365, 98] },
          { from: 'loop', to: 'neg', label: 'Y', labelPos: [262, 150] },
          { from: 'neg', to: 'isHead', label: 'Y', points: [[168, 194], [145, 194], [145, 255]], labelPos: [152, 185] },
          { from: 'neg', to: 'b3', label: 'N', points: [[332, 194], [380, 194], [380, 262]], labelPos: [358, 185] },
          { from: 'isHead', to: 'b1', label: 'Y', points: [[77, 280], [75, 280], [75, 342]], labelPos: [64, 272] },
          { from: 'isHead', to: 'b2', label: 'N', points: [[213, 280], [215, 280], [215, 342]], labelPos: [226, 272] },
          { from: 'b1', to: 'step', points: [[75, 378], [75, 422], [175, 422]] },
          { from: 'b2', to: 'step', points: [[215, 378], [215, 405], [250, 405], [250, 405]] },
          { from: 'b3', to: 'step', points: [[380, 298], [380, 422], [325, 422]] },
          { from: 'step', to: 'loop', points: [[250, 439], [250, 446], [22, 446], [22, 108], [175, 108]] },
        ],
      },
    ],
  },

  '2026-01-T7': {
    questionId: '2026-01-T7',
    caption: '原题流程图与初始数组 · 冒泡第一趟并记录末次交换下标 c',
    parts: [
      {
        kind: 'flowchart',
        title: '某算法部分流程图（n = 8）',
        viewBoxWidth: 500,
        viewBoxHeight: 390,
        nodes: [
          { id: 'init', x: 220, y: 32, w: 170, h: 36, shape: 'process', label: 'i ← n - 1,  c ← 0' },
          { id: 'loop', x: 220, y: 104, w: 140, h: 50, shape: 'decision', label: 'i > 0 ?' },
          { id: 'cmp', x: 220, y: 192, w: 170, h: 52, shape: 'decision', label: 'a[i] < a[i - 1] ?' },
          { id: 'swap', x: 220, y: 274, w: 204, h: 42, shape: 'process', label: 'a[i], a[i-1] ← a[i-1], a[i]', subLabel: 'c ← i' },
          { id: 'dec', x: 220, y: 344, w: 130, h: 34, shape: 'process', label: 'i ← i - 1' },
          { id: 'out', x: 416, y: 104, w: 112, h: 36, shape: 'io', label: '输出 c' },
        ],
        edges: [
          { from: 'init', to: 'loop' },
          { from: 'loop', to: 'out', label: 'N', labelPos: [324, 94] },
          { from: 'loop', to: 'cmp', label: 'Y', labelPos: [232, 148] },
          { from: 'cmp', to: 'swap', label: 'Y', labelPos: [232, 236] },
          { from: 'cmp', to: 'dec', label: 'N', points: [[305, 192], [360, 192], [360, 344], [285, 344]], labelPos: [332, 183] },
          { from: 'swap', to: 'dec' },
          { from: 'dec', to: 'loop', points: [[155, 344], [48, 344], [48, 104], [150, 104]] },
        ],
      },
      {
        kind: 'data_table',
        title: '初始数组 a[0..7]',
        tables: [
          {
            title: '数组元素对照表（n = 8）',
            headers: ['下标 i', '0', '1', '2', '3', '4', '5', '6', '7'],
            rows: [['a[i]', '2', '3', '4', '8', '5', '4', '9', '6']],
          },
        ],
      },
    ],
  },

  '2025-01-T7': {
    questionId: '2025-01-T7',
    caption: '原题流程图 · 阳光月跑 30 天达标判定（含 4 处待填空框）',
    parts: [
      {
        kind: 'flowchart',
        title: '阳光月跑里程统计流程图（n = 30）',
        subtitle: '候选表达式：① T ← T + K  ② T >= 50?  ③ i <= n  ④ K ← 4',
        viewBoxWidth: 560,
        viewBoxHeight: 490,
        nodes: [
          { id: 'init', x: 225, y: 28, w: 150, h: 34, shape: 'process', label: 'i ← 1,  T ← 0' },
          { id: 'b1', x: 225, y: 94, w: 148, h: 48, shape: 'blank', label: '____(1)____ ?' },
          { id: 'fail', x: 452, y: 94, w: 132, h: 36, shape: 'io', label: '输出 "未达标"' },
          { id: 'inp', x: 225, y: 158, w: 146, h: 34, shape: 'io', label: '输入 S, K' },
          { id: 'speed', x: 225, y: 222, w: 148, h: 48, shape: 'decision', label: 'S >= 6 ?' },
          { id: 'cap', x: 225, y: 292, w: 138, h: 46, shape: 'decision', label: 'K > 4 ?' },
          { id: 'b2', x: 378, y: 292, w: 112, h: 34, shape: 'blank', label: '____(2)____' },
          { id: 'b3', x: 225, y: 354, w: 126, h: 34, shape: 'blank', label: '____(3)____' },
          { id: 'b4', x: 225, y: 418, w: 148, h: 46, shape: 'blank', label: '____(4)____ ?' },
          { id: 'ok', x: 452, y: 418, w: 132, h: 36, shape: 'io', label: '输出 "已达标"' },
          { id: 'inc', x: 88, y: 418, w: 102, h: 34, shape: 'process', label: 'i ← i + 1' },
        ],
        edges: [
          { from: 'init', to: 'b1' },
          { from: 'b1', to: 'fail', label: 'N', labelPos: [340, 84] },
          { from: 'b1', to: 'inp', label: 'Y', labelPos: [236, 129] },
          { from: 'inp', to: 'speed' },
          { from: 'speed', to: 'cap', label: 'Y', labelPos: [236, 258] },
          { from: 'speed', to: 'inc', label: 'N', points: [[151, 222], [88, 222], [88, 401]], labelPos: [118, 212] },
          { from: 'cap', to: 'b2', label: 'Y', labelPos: [306, 282] },
          { from: 'cap', to: 'b3', label: 'N', labelPos: [236, 326] },
          { from: 'b2', to: 'b3', points: [[378, 309], [378, 354], [288, 354]] },
          { from: 'b3', to: 'b4' },
          { from: 'b4', to: 'ok', label: 'Y', labelPos: [340, 408] },
          { from: 'b4', to: 'inc', label: 'N', labelPos: [148, 408] },
          { from: 'inc', to: 'b1', points: [[37, 418], [26, 418], [26, 94], [151, 94]] },
        ],
      },
    ],
  },

  '2024-07-T9': {
    questionId: '2024-07-T9',
    caption: '原题流程图 · 游园活动计奖规则（请重点核对边界得分 s = 80）',
    parts: [
      {
        kind: 'flowchart',
        title: '游园活动计奖算法流程图',
        viewBoxWidth: 480,
        viewBoxHeight: 370,
        nodes: [
          { id: 'inp', x: 220, y: 30, w: 140, h: 34, shape: 'io', label: '输入得分 s' },
          { id: 'init', x: 220, y: 86, w: 176, h: 34, shape: 'process', label: 'level ← "参与奖"' },
          { id: 'c1', x: 220, y: 158, w: 174, h: 52, shape: 'decision', label: '60 <= s < 80 ?' },
          { id: 'lv2', x: 96, y: 242, w: 146, h: 36, shape: 'process', label: 'level ← "二等奖"' },
          { id: 'c2', x: 346, y: 226, w: 138, h: 48, shape: 'decision', label: 's > 80 ?' },
          { id: 'lv1', x: 346, y: 294, w: 146, h: 34, shape: 'process', label: 'level ← "一等奖"' },
          { id: 'out', x: 220, y: 344, w: 140, h: 34, shape: 'io', label: '输出 level' },
        ],
        edges: [
          { from: 'inp', to: 'init' },
          { from: 'init', to: 'c1' },
          { from: 'c1', to: 'lv2', label: 'Y', points: [[133, 158], [96, 158], [96, 224]], labelPos: [108, 148] },
          { from: 'c1', to: 'c2', label: 'N', points: [[307, 158], [346, 158], [346, 202]], labelPos: [326, 148] },
          { from: 'c2', to: 'lv1', label: 'Y', labelPos: [358, 264] },
          { from: 'c2', to: 'out', label: 'N', points: [[415, 226], [448, 226], [448, 344], [290, 344]], labelPos: [430, 216] },
          { from: 'lv2', to: 'out', points: [[96, 260], [96, 344], [150, 344]] },
          { from: 'lv1', to: 'out', points: [[346, 311], [346, 344], [290, 344]] },
        ],
      },
    ],
  },

  '2024-06-T7': {
    questionId: '2024-06-T7',
    caption: '原题流程图 · 多分支嵌套结构（对比下方并列 if 代码的差异）',
    parts: [
      {
        kind: 'flowchart',
        title: '原题多分支嵌套流程图',
        subtitle: '注意：n <= 20 成立后直接汇合输出，不再判断 n <= 50',
        viewBoxWidth: 480,
        viewBoxHeight: 330,
        nodes: [
          { id: 'inp', x: 220, y: 30, w: 132, h: 34, shape: 'io', label: '输入 n' },
          { id: 'c1', x: 220, y: 100, w: 146, h: 50, shape: 'decision', label: 'n <= 20 ?' },
          { id: 'z0', x: 96, y: 186, w: 106, h: 36, shape: 'process', label: 'z ← 0' },
          { id: 'c2', x: 334, y: 174, w: 146, h: 48, shape: 'decision', label: 'n <= 50 ?' },
          { id: 'z1', x: 266, y: 248, w: 96, h: 34, shape: 'process', label: 'z ← 1' },
          { id: 'z2', x: 404, y: 248, w: 96, h: 34, shape: 'process', label: 'z ← 2' },
          { id: 'out', x: 220, y: 304, w: 132, h: 34, shape: 'io', label: '输出 z' },
        ],
        edges: [
          { from: 'inp', to: 'c1' },
          { from: 'c1', to: 'z0', label: 'Y', points: [[147, 100], [96, 100], [96, 168]], labelPos: [112, 90] },
          { from: 'c1', to: 'c2', label: 'N', points: [[293, 100], [334, 100], [334, 150]], labelPos: [314, 90] },
          { from: 'c2', to: 'z1', label: 'Y', points: [[261, 174], [266, 231]], labelPos: [250, 198] },
          { from: 'c2', to: 'z2', label: 'N', points: [[407, 174], [404, 231]], labelPos: [418, 198] },
          { from: 'z0', to: 'out', points: [[96, 204], [96, 304], [154, 304]] },
          { from: 'z1', to: 'out', points: [[266, 265], [266, 286], [220, 286], [220, 287]] },
          { from: 'z2', to: 'out', points: [[404, 265], [404, 304], [286, 304]] },
        ],
      },
    ],
  },

  '2024-01-T10': {
    questionId: '2024-01-T10',
    caption: '原题流程图与有序数组 · 对分查找右半区跳转计数 c',
    parts: [
      {
        kind: 'flowchart',
        title: '对分查找部分流程图',
        viewBoxWidth: 540,
        viewBoxHeight: 430,
        nodes: [
          { id: 'init', x: 225, y: 28, w: 204, h: 34, shape: 'process', label: 'i ← 0,  j ← n-1,  c ← 0' },
          { id: 'loop', x: 225, y: 94, w: 140, h: 48, shape: 'decision', label: 'i <= j ?' },
          { id: 'mid', x: 225, y: 162, w: 158, h: 34, shape: 'process', label: 'm ← (i + j) // 2' },
          { id: 'eq', x: 225, y: 230, w: 158, h: 48, shape: 'decision', label: 'key == a[m] ?' },
          { id: 'lt', x: 225, y: 314, w: 158, h: 48, shape: 'decision', label: 'key < a[m] ?' },
          { id: 'left', x: 118, y: 392, w: 120, h: 34, shape: 'process', label: 'j ← m - 1' },
          { id: 'right', x: 334, y: 392, w: 158, h: 34, shape: 'process', label: 'i ← m + 1,  c ← c + 1' },
          { id: 'out', x: 452, y: 162, w: 116, h: 36, shape: 'io', label: '输出 m, c' },
        ],
        edges: [
          { from: 'init', to: 'loop' },
          { from: 'loop', to: 'out', label: 'N', points: [[295, 94], [452, 94], [452, 144]], labelPos: [365, 84] },
          { from: 'loop', to: 'mid', label: 'Y', labelPos: [236, 130] },
          { from: 'mid', to: 'eq' },
          { from: 'eq', to: 'out', label: 'Y', points: [[304, 230], [452, 230], [452, 180]], labelPos: [370, 220] },
          { from: 'eq', to: 'lt', label: 'N', labelPos: [236, 272] },
          { from: 'lt', to: 'left', label: 'Y', points: [[146, 314], [118, 314], [118, 375]], labelPos: [128, 304] },
          { from: 'lt', to: 'right', label: 'N', points: [[304, 314], [334, 314], [334, 375]], labelPos: [320, 304] },
          { from: 'left', to: 'loop', points: [[58, 392], [32, 392], [32, 94], [155, 94]] },
          { from: 'right', to: 'loop', points: [[334, 409], [334, 422], [32, 422], [32, 94], [155, 94]] },
        ],
      },
      {
        kind: 'data_table',
        title: '测试数组 a[0..6]（n = 7, key = 78）',
        tables: [
          {
            title: '升序数组对照表',
            headers: ['下标', '0', '1', '2', '3', '4', '5', '6'],
            rows: [['a[i]', '7', '12', '24', '36', '55', '78', '83']],
            highlightCol: 6,
          },
        ],
      },
    ],
  },

  '2023-01-T7': {
    questionId: '2023-01-T7',
    caption: '原题流程图 · 累加满 10 计数算法（输入序列 10, 7, 8, 12, 0）',
    parts: [
      {
        kind: 'flowchart',
        title: '某算法部分流程图',
        viewBoxWidth: 480,
        viewBoxHeight: 410,
        nodes: [
          { id: 'init', x: 210, y: 28, w: 146, h: 34, shape: 'process', label: 'k ← 0,  y ← 0' },
          { id: 'in1', x: 210, y: 84, w: 126, h: 34, shape: 'io', label: '输入 x' },
          { id: 'loop', x: 210, y: 150, w: 136, h: 48, shape: 'decision', label: 'x != 0 ?' },
          { id: 'add', x: 210, y: 218, w: 136, h: 34, shape: 'process', label: 'y ← y + x' },
          { id: 'ge10', x: 210, y: 286, w: 140, h: 48, shape: 'decision', label: 'y >= 10 ?' },
          { id: 'cnt', x: 368, y: 286, w: 144, h: 38, shape: 'process', label: 'k ← k + 1,  y ← 0' },
          { id: 'in2', x: 210, y: 364, w: 126, h: 34, shape: 'io', label: '输入 x' },
          { id: 'out', x: 392, y: 150, w: 112, h: 36, shape: 'io', label: '输出 k' },
        ],
        edges: [
          { from: 'init', to: 'in1' },
          { from: 'in1', to: 'loop' },
          { from: 'loop', to: 'out', label: 'N', labelPos: [306, 140] },
          { from: 'loop', to: 'add', label: 'Y', labelPos: [222, 186] },
          { from: 'add', to: 'ge10' },
          { from: 'ge10', to: 'cnt', label: 'Y', labelPos: [288, 276] },
          { from: 'ge10', to: 'in2', label: 'N', labelPos: [222, 326] },
          { from: 'cnt', to: 'in2', points: [[368, 305], [368, 364], [273, 364]] },
          { from: 'in2', to: 'loop', points: [[147, 364], [48, 364], [48, 150], [142, 150]] },
        ],
      },
    ],
  },

  // ============================================================================
  // 2. BINARY TREES (7 Core Zhejiang Gaokao Binary Tree Questions)
  // ============================================================================
  '2026-06-T7': {
    questionId: '2026-06-T7',
    caption: '原题图示 · 5 节点完全二叉树形态（中序遍历：S T U R V）',
    parts: [
      {
        kind: 'binary_tree',
        title: '5 节点完全二叉树位置示意',
        subtitle: '按中序（左-根-右）顺序将 S、T、U、R、V 依次填入 5 个节点即可锁定根节点',
        mainTree: {
          viewBoxWidth: 280,
          viewBoxHeight: 170,
          nodes: [
            { id: 'n0', label: '?', sub: '根 [0]', x: 140, y: 30, highlight: 'root' },
            { id: 'n1', label: '?', sub: '[1]', x: 80, y: 88, highlight: 'normal' },
            { id: 'n2', label: '?', sub: '[2]', x: 200, y: 88, highlight: 'leaf' },
            { id: 'n3', label: '?', sub: '[3]', x: 45, y: 146, highlight: 'leaf' },
            { id: 'n4', label: '?', sub: '[4]', x: 115, y: 146, highlight: 'leaf' },
          ],
          edges: [
            { from: 'n0', to: 'n1' },
            { from: 'n0', to: 'n2' },
            { from: 'n1', to: 'n3' },
            { from: 'n1', to: 'n4' },
          ],
        },
      },
    ],
  },

  '2026-01-T9': {
    questionId: '2026-01-T9',
    caption: '原题选项图示 · 四棵候选二叉树（中序 abcd，后序 dcba）',
    parts: [
      {
        kind: 'binary_tree',
        title: 'A / B / C / D 四个选项对应的二叉树形态',
        optionTrees: [
          {
            badge: 'A',
            viewBoxWidth: 160,
            viewBoxHeight: 155,
            nodes: [
              { id: 'd', label: 'd', x: 122, y: 24, highlight: 'root' },
              { id: 'c', label: 'c', x: 92, y: 60 },
              { id: 'b', label: 'b', x: 62, y: 96 },
              { id: 'a', label: 'a', x: 32, y: 132 },
            ],
            edges: [
              { from: 'd', to: 'c' },
              { from: 'c', to: 'b' },
              { from: 'b', to: 'a' },
            ],
          },
          {
            badge: 'B',
            viewBoxWidth: 160,
            viewBoxHeight: 155,
            nodes: [
              { id: 'a', label: 'a', x: 122, y: 24, highlight: 'root' },
              { id: 'b', label: 'b', x: 92, y: 60 },
              { id: 'c', label: 'c', x: 62, y: 96 },
              { id: 'd', label: 'd', x: 32, y: 132 },
            ],
            edges: [
              { from: 'a', to: 'b' },
              { from: 'b', to: 'c' },
              { from: 'c', to: 'd' },
            ],
          },
          {
            badge: 'C',
            viewBoxWidth: 160,
            viewBoxHeight: 155,
            nodes: [
              { id: 'a', label: 'a', x: 34, y: 24, highlight: 'root' },
              { id: 'b', label: 'b', x: 64, y: 60 },
              { id: 'c', label: 'c', x: 94, y: 96 },
              { id: 'd', label: 'd', x: 124, y: 132 },
            ],
            edges: [
              { from: 'a', to: 'b' },
              { from: 'b', to: 'c' },
              { from: 'c', to: 'd' },
            ],
          },
          {
            badge: 'D',
            viewBoxWidth: 160,
            viewBoxHeight: 155,
            nodes: [
              { id: 'b', label: 'b', x: 74, y: 28, highlight: 'root' },
              { id: 'a', label: 'a', x: 36, y: 78 },
              { id: 'c', label: 'c', x: 108, y: 78 },
              { id: 'd', label: 'd', x: 134, y: 128 },
            ],
            edges: [
              { from: 'b', to: 'a' },
              { from: 'b', to: 'c' },
              { from: 'c', to: 'd' },
            ],
          },
        ],
      },
    ],
  },

  '2025-06-T8': {
    questionId: '2025-06-T8',
    caption: '原题图示 · 题干二叉树与 A/B/C/D 选项二叉树对比',
    parts: [
      {
        kind: 'binary_tree',
        title: '题干原二叉树（前序：A-B-D-E-C，E 位于第 4 位）与四个选项',
        mainTree: {
          title: '题干二叉树',
          viewBoxWidth: 260,
          viewBoxHeight: 155,
          nodes: [
            { id: 'A', label: 'A', x: 130, y: 26, highlight: 'root' },
            { id: 'B', label: 'B', x: 78, y: 78 },
            { id: 'C', label: 'C', x: 182, y: 78 },
            { id: 'D', label: 'D', x: 46, y: 130 },
            { id: 'E', label: 'E', x: 110, y: 130, highlight: 'target' },
          ],
          edges: [
            { from: 'A', to: 'B' },
            { from: 'A', to: 'C' },
            { from: 'B', to: 'D' },
            { from: 'B', to: 'E' },
          ],
        },
        optionTrees: [
          {
            badge: 'A',
            viewBoxWidth: 160,
            viewBoxHeight: 145,
            nodes: [
              { id: 'E', label: 'E', x: 92, y: 24, highlight: 'target' },
              { id: 'A', label: 'A', x: 54, y: 72 },
              { id: 'D', label: 'D', x: 128, y: 72 },
              { id: 'B', label: 'B', x: 28, y: 120 },
              { id: 'C', label: 'C', x: 80, y: 120 },
            ],
            edges: [
              { from: 'E', to: 'A' },
              { from: 'E', to: 'D' },
              { from: 'A', to: 'B' },
              { from: 'A', to: 'C' },
            ],
          },
          {
            badge: 'B',
            viewBoxWidth: 160,
            viewBoxHeight: 145,
            nodes: [
              { id: 'E', label: 'E', x: 80, y: 24, highlight: 'target' },
              { id: 'A', label: 'A', x: 48, y: 72 },
              { id: 'C', label: 'C', x: 112, y: 72 },
              { id: 'B', label: 'B', x: 26, y: 120 },
              { id: 'D', label: 'D', x: 134, y: 120 },
            ],
            edges: [
              { from: 'E', to: 'A' },
              { from: 'E', to: 'C' },
              { from: 'A', to: 'B' },
              { from: 'C', to: 'D' },
            ],
          },
          {
            badge: 'C',
            viewBoxWidth: 160,
            viewBoxHeight: 145,
            nodes: [
              { id: 'A', label: 'A', x: 92, y: 24, highlight: 'root' },
              { id: 'B', label: 'B', x: 54, y: 72 },
              { id: 'E', label: 'E', x: 128, y: 72, highlight: 'target' },
              { id: 'C', label: 'C', x: 28, y: 120 },
              { id: 'D', label: 'D', x: 80, y: 120 },
            ],
            edges: [
              { from: 'A', to: 'B' },
              { from: 'A', to: 'E' },
              { from: 'B', to: 'C' },
              { from: 'B', to: 'D' },
            ],
          },
          {
            badge: 'D',
            viewBoxWidth: 160,
            viewBoxHeight: 145,
            nodes: [
              { id: 'C', label: 'C', x: 92, y: 24, highlight: 'root' },
              { id: 'A', label: 'A', x: 54, y: 72 },
              { id: 'D', label: 'D', x: 128, y: 72 },
              { id: 'B', label: 'B', x: 28, y: 120 },
              { id: 'E', label: 'E', x: 80, y: 120, highlight: 'target' },
            ],
            edges: [
              { from: 'C', to: 'A' },
              { from: 'C', to: 'D' },
              { from: 'A', to: 'B' },
              { from: 'A', to: 'E' },
            ],
          },
        ],
      },
    ],
  },

  '2025-01-T9': {
    questionId: '2025-01-T9',
    caption: '原题图示 · 原二叉树及三个叶子节点（C、D、E）位置',
    parts: [
      {
        kind: 'binary_tree',
        title: '原二叉树结构（蓝色标注可挂接右子树 N 的叶子节点）',
        subtitle: '在叶子节点的右侧新增节点 N，N 在中序遍历中必紧跟在该叶子节点之后',
        mainTree: {
          viewBoxWidth: 280,
          viewBoxHeight: 160,
          nodes: [
            { id: 'A', label: 'A', x: 140, y: 28, highlight: 'root' },
            { id: 'B', label: 'B', x: 84, y: 80 },
            { id: 'E', label: 'E', sub: '叶', x: 196, y: 80, highlight: 'leaf' },
            { id: 'C', label: 'C', sub: '叶', x: 50, y: 134, highlight: 'leaf' },
            { id: 'D', label: 'D', sub: '叶', x: 118, y: 134, highlight: 'leaf' },
          ],
          edges: [
            { from: 'A', to: 'B' },
            { from: 'A', to: 'E' },
            { from: 'B', to: 'C' },
            { from: 'B', to: 'D' },
          ],
        },
      },
    ],
  },

  '2024-06-T8': {
    questionId: '2024-06-T8',
    caption: '原题图示 · 5 节点完全二叉树形态',
    parts: [
      {
        kind: 'binary_tree',
        title: '5 节点完全二叉树结构（左子树 3 个节点，右子树 1 个节点）',
        mainTree: {
          viewBoxWidth: 260,
          viewBoxHeight: 160,
          nodes: [
            { id: 'r', label: '根', x: 130, y: 28, highlight: 'root' },
            { id: 'l', label: 'L', x: 76, y: 80 },
            { id: 'ri', label: 'R', x: 184, y: 80, highlight: 'leaf' },
            { id: 'll', label: 'LL', x: 44, y: 134, highlight: 'leaf' },
            { id: 'lr', label: 'LR', x: 108, y: 134, highlight: 'leaf' },
          ],
          edges: [
            { from: 'r', to: 'l' },
            { from: 'r', to: 'ri' },
            { from: 'l', to: 'll' },
            { from: 'l', to: 'lr' },
          ],
        },
      },
    ],
  },

  '2023-06-T8': {
    questionId: '2023-06-T8',
    caption: '原题图示 · 6 节点空白二叉树形态（已知前序遍历：BDEFCA）',
    parts: [
      {
        kind: 'binary_tree',
        title: '题干给定的 6 节点二叉树形态',
        subtitle: '按前序（根-左-右）顺序将 B、D、E、F、C、A 依次填入节点即可读出中序序列',
        mainTree: {
          viewBoxWidth: 280,
          viewBoxHeight: 195,
          nodes: [
            { id: 'n1', label: '①', x: 150, y: 26, highlight: 'root' },
            { id: 'n2', label: '②', x: 96, y: 76 },
            { id: 'n6', label: '⑥', x: 204, y: 76, highlight: 'leaf' },
            { id: 'n3', label: '③', x: 56, y: 126, highlight: 'leaf' },
            { id: 'n4', label: '④', x: 136, y: 126 },
            { id: 'n5', label: '⑤', x: 106, y: 174, highlight: 'leaf' },
          ],
          edges: [
            { from: 'n1', to: 'n2' },
            { from: 'n1', to: 'n6' },
            { from: 'n2', to: 'n3' },
            { from: 'n2', to: 'n4' },
            { from: 'n4', to: 'n5' },
          ],
        },
      },
    ],
  },

  '2023-01-T8': {
    questionId: '2023-01-T8',
    caption: '原题选项图示 · 四棵以 A 为根的候选二叉树（目标中序：BAEDFC）',
    parts: [
      {
        kind: 'binary_tree',
        title: 'A / B / C / D 四个选项对应的二叉树',
        optionTrees: [
          {
            badge: 'A',
            viewBoxWidth: 165,
            viewBoxHeight: 168,
            nodes: [
              { id: 'A', label: 'A', x: 102, y: 22, highlight: 'root' },
              { id: 'D', label: 'D', x: 64, y: 64 },
              { id: 'C', label: 'C', x: 136, y: 64 },
              { id: 'E', label: 'E', x: 34, y: 106 },
              { id: 'B', label: 'B', x: 94, y: 106 },
              { id: 'F', label: 'F', x: 74, y: 148 },
            ],
            edges: [
              { from: 'A', to: 'D' },
              { from: 'A', to: 'C' },
              { from: 'D', to: 'E' },
              { from: 'D', to: 'B' },
              { from: 'B', to: 'F' },
            ],
          },
          {
            badge: 'B',
            viewBoxWidth: 165,
            viewBoxHeight: 168,
            nodes: [
              { id: 'A', label: 'A', x: 102, y: 22, highlight: 'root' },
              { id: 'D', label: 'D', x: 64, y: 64 },
              { id: 'C', label: 'C', x: 136, y: 64 },
              { id: 'E', label: 'E', x: 40, y: 106 },
              { id: 'F', label: 'F', x: 92, y: 106 },
              { id: 'B', label: 'B', x: 22, y: 148 },
            ],
            edges: [
              { from: 'A', to: 'D' },
              { from: 'A', to: 'C' },
              { from: 'D', to: 'E' },
              { from: 'D', to: 'F' },
              { from: 'E', to: 'B' },
            ],
          },
          {
            badge: 'C',
            viewBoxWidth: 165,
            viewBoxHeight: 168,
            nodes: [
              { id: 'A', label: 'A', x: 62, y: 22, highlight: 'root' },
              { id: 'B', label: 'B', x: 28, y: 64 },
              { id: 'D', label: 'D', x: 100, y: 64 },
              { id: 'E', label: 'E', x: 70, y: 106 },
              { id: 'C', label: 'C', x: 130, y: 106 },
              { id: 'F', label: 'F', x: 108, y: 148 },
            ],
            edges: [
              { from: 'A', to: 'B' },
              { from: 'A', to: 'D' },
              { from: 'D', to: 'E' },
              { from: 'D', to: 'C' },
              { from: 'C', to: 'F' },
            ],
          },
          {
            badge: 'D',
            viewBoxWidth: 165,
            viewBoxHeight: 168,
            nodes: [
              { id: 'A', label: 'A', x: 62, y: 22, highlight: 'root' },
              { id: 'B', label: 'B', x: 28, y: 64 },
              { id: 'E', label: 'E', x: 100, y: 64 },
              { id: 'C', label: 'C', x: 70, y: 106 },
              { id: 'F', label: 'F', x: 130, y: 106 },
              { id: 'D', label: 'D', x: 108, y: 148 },
            ],
            edges: [
              { from: 'A', to: 'B' },
              { from: 'A', to: 'E' },
              { from: 'E', to: 'C' },
              { from: 'E', to: 'F' },
              { from: 'F', to: 'D' },
            ],
          },
        ],
      },
    ],
  },

  // ============================================================================
  // 3. LINKED LISTS, QUEUES, TASK DAGs & DATA TABLES (13 Key Exam Questions)
  // ============================================================================
  '2024-06-T12': {
    questionId: '2024-06-T12',
    caption: '原题图示 · 链表数组 d 重排前后的物理存储与逻辑顺序对照',
    parts: [
      {
        kind: 'data_table',
        title: '示例：按链表顺序 A → D → B → C 将数据依次归位到 d[0..3]',
        tables: [
          {
            title: '重排前（散乱存放，h = 2）',
            headers: ['下标', '0', '1', '2 (h)', '3'],
            rows: [
              ['数据 d[i][0]', 'B', 'D', 'A', 'C'],
              ['指针 d[i][1]', '3', '0', '1', '-1'],
            ],
          },
          {
            title: '目标重排后（逻辑顺序依次落位）',
            headers: ['下标', '0', '1', '2', '3'],
            rows: [
              ['数据 d[i][0]', 'A', 'D', 'B', 'C'],
              ['逻辑顺序', '第 1 位', '第 2 位', '第 3 位', '第 4 位'],
            ],
          },
        ],
      },
    ],
  },

  '2024-01-T12': {
    questionId: '2024-01-T12',
    caption: '原题图示 · 绝对值有序链表调整为实际值升序链表',
    parts: [
      {
        kind: 'linked_graph',
        title: '指针重连前后对比示意（负数头插、正数尾插）',
        lanes: [
          {
            laneTitle: '调整前（按绝对值升序）',
            viewBoxWidth: 460,
            viewBoxHeight: 68,
            nodes: [
              { id: 'a1', label: '2', x: 50, y: 36, tone: 'blue' },
              { id: 'a2', label: '-5', x: 140, y: 36, tone: 'amber' },
              { id: 'a3', label: '7', x: 230, y: 36, tone: 'blue' },
              { id: 'a4', label: '-9', x: 320, y: 36, tone: 'amber' },
              { id: 'a5', label: '12', x: 410, y: 36, tone: 'blue' },
            ],
            edges: [
              { from: 'a1', to: 'a2' },
              { from: 'a2', to: 'a3' },
              { from: 'a3', to: 'a4' },
              { from: 'a4', to: 'a5' },
            ],
            pointers: [{ name: 'h', targetId: 'a1', tone: 'blue' }],
          },
          {
            laneTitle: '调整后（按实际数值升序）',
            viewBoxWidth: 460,
            viewBoxHeight: 68,
            nodes: [
              { id: 'b1', label: '-9', x: 50, y: 36, tone: 'amber' },
              { id: 'b2', label: '-5', x: 140, y: 36, tone: 'amber' },
              { id: 'b3', label: '2', x: 230, y: 36, tone: 'blue' },
              { id: 'b4', label: '7', x: 320, y: 36, tone: 'blue' },
              { id: 'b5', label: '12', x: 410, y: 36, tone: 'blue' },
            ],
            edges: [
              { from: 'b1', to: 'b2' },
              { from: 'b2', to: 'b3' },
              { from: 'b3', to: 'b4' },
              { from: 'b4', to: 'b5' },
            ],
            pointers: [
              { name: 'h', targetId: 'b1', tone: 'emerald' },
              { name: 't', targetId: 'b5', tone: 'amber' },
            ],
          },
        ],
      },
    ],
  },

  '2023-06-T15': {
    questionId: '2023-06-T15',
    caption: '原题图a与图b · 工程任务依赖链有向图及梳理列表 lst',
    parts: [
      {
        kind: 'linked_graph',
        title: '图 a：任务依赖关系链（箭头表示前置完成后才可执行后续任务）',
        lanes: [
          {
            laneTitle: '三条并行任务链（耗时标注于下方）',
            viewBoxWidth: 480,
            viewBoxHeight: 112,
            nodes: [
              { id: 't2', label: '任务2', sub: '3天', x: 60, y: 34, tone: 'blue' },
              { id: 't1', label: '任务1', sub: '1天', x: 165, y: 34, tone: 'blue' },
              { id: 't4', label: '任务4', sub: '1天', x: 270, y: 34, tone: 'blue' },
              { id: 't5', label: '任务5', sub: '6天', x: 60, y: 84, tone: 'emerald' },
              { id: 't0', label: '任务0', sub: '2天', x: 165, y: 84, tone: 'emerald' },
              { id: 't3', label: '任务3', sub: '5天(无依赖)', x: 385, y: 58, tone: 'amber' },
            ],
            edges: [
              { from: 't2', to: 't1' },
              { from: 't1', to: 't4' },
              { from: 't5', to: 't0' },
            ],
          },
        ],
      },
      {
        kind: 'data_table',
        title: '图 b：待梳理依赖记录表 lst',
        tables: [
          {
            title: 'lst 各元素 [后继任务, 前置任务, 保留标记]',
            headers: ['下标', '0', '1', '2', '3', '4'],
            rows: [
              ['lst[i]', '[0, 5, "T"]', '[5, 4, "F"]', '[4, 1, "T"]', '[1, 2, "T"]', '[2, 3, "F"]'],
              ['含义', '保留', '待删', '保留', '保留', '待删'],
            ],
          },
        ],
      },
    ],
  },

  '2024-01-T15': {
    questionId: '2024-01-T15',
    caption: '原题图a与数据表 · 各单位人数及满编/余数分组情况（m = 20）',
    parts: [
      {
        kind: 'data_table',
        title: '图 a：5 个单位原始报名人数与初始拆组表（每组上限 m = 20）',
        tables: [
          {
            title: '各单位原人数表',
            headers: ['单位编号', '1号', '2号', '3号', '4号', '5号'],
            rows: [
              ['原有人数', '23', '17', '54', '20', '38'],
              ['满编组数 (//20)', '1 组', '0 组', '2 组', '1 组', '1 组'],
              ['剩余待分配 (%20)', '3 人', '17 人', '14 人', '0 人', '18 人'],
            ],
          },
          {
            title: '第(2)问 bubble_sort 输入表 lst',
            headers: ['下标', '0', '1', '2', '3', '4', '5'],
            rows: [
              ['lst[i]', '[1, 0]', '[2, 0]', '[3, 18]', '[4, 0]', '[5, 19]', '[6, 17]'],
            ],
          },
        ],
      },
    ],
  },

  '2023-06-T11': {
    questionId: '2023-06-T11',
    caption: '原题队列示意图 · 列表 q 初始状态（head = 0, tail = 5）',
    parts: [
      {
        kind: 'data_table',
        title: '队列数组 q[0..9] 初始状态',
        tables: [
          {
            title: 'head = 0（队首），tail = 5（队尾待入队位置）',
            headers: ['下标', '0 (head)', '1', '2', '3', '4', '5 (tail)', '6', '7', '...'],
            rows: [['q[i]', "'p'", "'r'", "'i'", "'n'", "'t'", '空', '空', '空', '...']],
          },
        ],
      },
    ],
  },

  '2020-01-T16': {
    questionId: '2020-01-T16',
    caption: '原题数据表 · 志愿者报名信息与分段索引示例',
    parts: [
      {
        kind: 'data_table',
        title: '志愿者报名数据表（先按城市序号升序，同城按服务次数降序）',
        tables: [
          {
            title: '部分原始记录对照（共 4 个城市，16 条示例）',
            headers: ['记录序号 i', '0', '1', '2', '3', '4', '5', '6', '7'],
            rows: [
              ['城市 city[i]', '1', '3', '1', '2', '3', '1', '4', '2'],
              ['姓名 pname[i]', 'SHP', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQR', 'STU'],
              ['排序键', '按城市分桶计数', '同城段内选择排序', '...', '...', '...', '...', '...', '...'],
            ],
          },
        ],
      },
    ],
  },

  '2017-04-T17': {
    questionId: '2017-04-T17',
    caption: '原题数据表 · 桶数组 A（人数）与名次数组 B（并列名次）',
    parts: [
      {
        kind: 'data_table',
        title: '分数人数统计与并列名次对照表',
        tables: [
          {
            title: '规则：下一有效分数名次 = 上一分数名次 + 上一分数人数',
            headers: ['分数 i', '100', '99..97', '96', '95', '94', '93'],
            rows: [
              ['人数桶 A[i]', '2', '0', '3', '0', '1', '2'],
              ['名次桶 B[i]', '第 1 名', '-', '第 3 名', '-', '第 6 名', '第 ? 名'],
            ],
            highlightCol: 6,
          },
        ],
      },
    ],
  },

  '2016-04-T17': {
    questionId: '2016-04-T17',
    caption: '原题图a与图b · 游程压缩/解压缩规则对照表与测试输入',
    parts: [
      {
        kind: 'data_table',
        title: '图 a：压缩编码与解压缩还原规则示例',
        tables: [
          {
            title: '三种编码模式对照表',
            headers: ['数据情形', '原始数据片段', '压缩编码表示', '编码长度'],
            rows: [
              ['1) 非零且相邻无重复', '23', '23', '1 个数'],
              ['2) 单个 0 且无重复', '0', '0, 0', '2 个数'],
              ['3) 相邻重复 k 次的数 v', '66, 66, ..., 66 (共21个)', '0, 21, 66', '3 个数'],
            ],
          },
          {
            title: '图 b：待解压输入数据分段拆解',
            headers: ['分段', '第 1 段', '第 2 段', '第 3 段', '第 4 段', '第 5 段'],
            rows: [
              ['压缩码', '23', '0, 21, 66', '0, 0', '77', '0, 5, 0'],
              ['解压含义', '单值 23 (1个)', '21 个 66', '单个 0 (1个)', '单值 77 (1个)', '5 个 0'],
            ],
          },
        ],
      },
    ],
  },

  '2018-11-T16': {
    questionId: '2018-11-T16',
    caption: '原题图示 · 左右交替上升数组 a[0..5] 数值分布曲线',
    parts: [
      {
        kind: 'line_chart',
        title: '左右交替上升数组 a = [3, 25, 38, 55, 31, 12]',
        subtitle: '升序序列按 0 → 5 → 1 → 4 → 2 → 3 从两端向中间交替排布',
        xLabel: '下标',
        yLabel: '数值',
        points: [
          { x: 'a[0]', y: 3 },
          { x: 'a[1]', y: 25 },
          { x: 'a[2]', y: 38 },
          { x: 'a[3]', y: 55 },
          { x: 'a[4]', y: 31 },
          { x: 'a[5]', y: 12 },
        ],
        yMin: 0,
        yMax: 60,
      },
    ],
  },

  '2026-01-T15-2': {
    questionId: '2026-01-T15-2',
    caption: '原题数据表 · 订单到达时刻与需求件数 reqs（60 分钟滑动窗口）',
    parts: [
      {
        kind: 'data_table',
        title: '测试样本 reqs（时间差 < 60 分钟，超限阈值 m = 20）',
        tables: [
          {
            title: 'reqs[i] = [到达时刻(分), 需求件数]',
            headers: ['下标 i', '0', '1', '2', '3', '4'],
            rows: [
              ['到达时刻 (分)', '6', '19', '35', '70', '75'],
              ['需求件数', '1', '13', '3', '2', '7'],
            ],
            footnote: '提示：观察下标 1~4（19分~75分），75 - 19 = 56 < 60，需求总和 = 13 + 3 + 2 + 7 = 25 > 20',
          },
        ],
      },
    ],
  },

  '2024-06-T15': {
    questionId: '2024-06-T15',
    caption: '原题数据表 · 待加密序列 data 与敏感模式匹配规则',
    parts: [
      {
        kind: 'data_table',
        title: '原始数据序列 data[0..10]（敏感模式：[5,1] 长度2，[8,7] 长度2）',
        tables: [
          {
            title: '扫描顺序自左向右，匹配成功后加长度偏移并在前方插入标记 127 + L',
            headers: ['下标', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
            rows: [['data[i]', '3', '5', '1', '6', '3', '8', '7', '5', '1', '8', '7']],
          },
        ],
      },
    ],
  },

  '2023-01-T14': {
    questionId: '2023-01-T14',
    caption: '原题图a与图b · 每日空气质量 CSV 数据表与 2021 年 PM2.5 月均值折线图',
    parts: [
      {
        kind: 'data_table',
        title: '图 a：空气质量监测日报 CSV 文件示例（dayfile）',
        tables: [
          {
            title: '每个 CSV 文件记录某天 24 小时各类污染物浓度',
            headers: ['时段', '类型', '城市A', '城市B'],
            rows: [
              ['00:00', 'PM2.5', '48', '35'],
              ['00:00', 'PM10', '74', '58'],
              ['00:00', 'O3', '29', '31'],
              ['01:00', 'PM2.5', '44', '33'],
              ['...', '...', '...', '...'],
            ],
            highlightCol: 1,
          },
        ],
      },
      {
        kind: 'line_chart',
        title: '图 b：城市 A 2021 年各月 PM2.5 月平均浓度折线图',
        subtitle: '红色虚线为 2021 年年均浓度 34.6 μg/m³，高于虚线的点即为超标月份',
        xLabel: '月份',
        yLabel: '浓度 (μg/m³)',
        points: [
          { x: '1月', y: 46.2 },
          { x: '2月', y: 41.5 },
          { x: '3月', y: 36.8 },
          { x: '4月', y: 31.0 },
          { x: '5月', y: 27.4 },
          { x: '6月', y: 23.8 },
          { x: '7月', y: 20.5 },
          { x: '8月', y: 22.1 },
          { x: '9月', y: 26.9 },
          { x: '10月', y: 32.8 },
          { x: '11月', y: 39.4 },
          { x: '12月', y: 46.8 },
        ],
        yMin: 15,
        yMax: 52,
        threshold: { value: 34.6, label: '年均值 34.6' },
      },
    ],
  },

  '2015-10-T17': {
    questionId: '2015-10-T17',
    caption: '原题密码对照表 · 4 位二进制值（0~15）与密文字符映射表',
    parts: [
      {
        kind: 'data_table',
        title: '16 字符密码映射表 s = "IlikeCHNpostcard"',
        tables: [
          {
            title: '高 4 位 (a // 16) 与低 4 位 (a % 16) 分别按下标查表',
            headers: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'],
            rows: [['I', 'l', 'i', 'k', 'e', 'C', 'H', 'N', 'p', 'o', 's', 't', 'c', 'a', 'r', 'd']],
          },
        ],
      },
    ],
  },

  '2015-09-T12': {
    questionId: '2015-09-T12',
    caption: '原题数据表 · 初始待排序数组 a[0..4]',
    parts: [
      {
        kind: 'data_table',
        title: '选择排序初始数组（n = 5，升序排列）',
        tables: [
          {
            title: '共 4 趟选择排序（总比较次数 = 4 + 3 + 2 + 1 = 10 次）',
            headers: ['下标', '0', '1', '2', '3', '4'],
            rows: [['a[i]', '23', '86', '98', '65', '2']],
          },
        ],
      },
    ],
  },
};

export function getExamQuestionFigure(questionId: string): ExamQuestionFigureSpec | null {
  return EXAM_QUESTION_FIGURES[questionId] ?? null;
}

export function getAllExamFigureIds(): string[] {
  return Object.keys(EXAM_QUESTION_FIGURES);
}
