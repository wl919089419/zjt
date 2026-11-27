// Pure simulation engines for Zhejiang High School General Technology (通用技术)

// ============================================================================
// 1. 3D Orthographic Projection & Three-View Engine (三视图正投影)
// ============================================================================

export interface Box3D {
  // Coordinates in engineering grid units: X (width/length left->right), Y (depth front->back), Z (height bottom->top)
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
}

export interface SolidLineBreakdown {
  view: '主视图' | '俯视图' | '左视图';
  lineType: '粗实线' | '细虚线' | '细点画线';
  feature: string;
  explanation: string;
}

export interface ProjectedLine2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hidden: boolean;
}

export interface ProjectedCircle2D {
  cx: number;
  cy: number;
  r: number;
  hidden: boolean;
}

export interface ProjectedArc2D {
  cx: number;
  cy: number;
  r: number;
  startDeg: number;
  endDeg: number;
  hidden: boolean;
}

export interface ProjectedCenterline2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ProjectedDimLabel2D {
  x: number;
  y: number;
  text: string;
}

export interface OrthoView2D {
  width: number;
  height: number;
  lines: ProjectedLine2D[];
  circles?: ProjectedCircle2D[];
  arcs?: ProjectedArc2D[];
  centerlines?: ProjectedCenterline2D[];
  dimLabels?: ProjectedDimLabel2D[];
}

export interface ThreeViewProjection {
  front: OrthoView2D;
  top: OrthoView2D;
  left: OrthoView2D;
}

export type CircularSolidKind =
  | 'cylinder-flange-hole'
  | 'semicircle-lug-hole'
  | 'slotted-cylinder';

export interface SolidPreset {
  id: string;
  name: string;
  difficulty: '基础' | '进阶' | '选考压轴';
  category?: 'prism' | 'circular';
  circularKind?: CircularSolidKind;
  examNote: string;
  bounds: { x: number; y: number; z: number };
  boxes: Box3D[];
  customProjection?: ThreeViewProjection;
  lineBreakdown: SolidLineBreakdown[];
}

export const SOLID_PRESETS: SolidPreset[] = [
  {
    id: 'step-notch',
    name: '阶梯切槽块',
    difficulty: '基础',
    examNote: '重点观察左视图中内部台阶遮挡产生的不可见虚线，以及主俯视图“长对正”。',
    bounds: { x: 4, y: 3, z: 3 },
    boxes: [
      { x: 0, y: 0, z: 0, dx: 4, dy: 3, dz: 1 },
      { x: 0, y: 1, z: 1, dx: 4, dy: 2, dz: 2 },
      { x: 0, y: 0, z: 1, dx: 1, dy: 1, dz: 1 },
    ],
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '粗实线',
        feature: '前左侧小凸台',
        explanation: '位于最前方完全可见，在左下角形成独立的矩形实线框。',
      },
      {
        view: '左视图',
        lineType: '粗实线',
        feature: '前侧凸台与后部高台',
        explanation: '从左侧看，凸台正对视线，其高度线和深度线均为粗实线。',
      },
      {
        view: '俯视图',
        lineType: '粗实线',
        feature: '二级台阶交线',
        explanation: '从上往下看无任何悬空遮挡，全部轮廓均为粗实线。',
      },
    ],
  },
  {
    id: 'back-groove',
    name: '背切暗槽块',
    difficulty: '基础',
    examNote: '背面切槽从前方看不可见，因此主视图中出现两条竖直虚线！检验是否遗漏虚线的必考模型。',
    bounds: { x: 4, y: 3, z: 3 },
    boxes: [
      { x: 0, y: 0, z: 0, dx: 4, dy: 2, dz: 3 },
      { x: 0, y: 2, z: 0, dx: 1, dy: 1, dz: 3 },
      { x: 3, y: 2, z: 0, dx: 1, dy: 1, dz: 3 },
    ],
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '细虚线',
        feature: '背面凹槽左右槽壁',
        explanation: '凹槽开在背面，被前侧整板遮挡，从正前方不可见，故画两条贯穿上下的竖直虚线。',
      },
      {
        view: '俯视图',
        lineType: '粗实线',
        feature: '凹槽真实 U 形开口',
        explanation: '俯视图最直观反映背面凹槽的宽度与深度，全部为可见粗实线。',
      },
      {
        view: '左视图',
        lineType: '细虚线',
        feature: '凹槽底部竖直面',
        explanation: '从左侧看被左侧凸耳挡住，凹槽前壁投影为一条贯穿全高的竖直虚线。',
      },
    ],
  },
  {
    id: 'through-hole-arch',
    name: '贯通方孔阶梯支座',
    difficulty: '进阶',
    examNote: '浙江选考高频“穿孔补虚线”模型：下部前后贯通方孔在俯视图与左视图均产生成对虚线，上部再叠加偏心缺口！',
    bounds: { x: 5, y: 4, z: 4 },
    boxes: [
      // Bottom slab z=0
      { x: 0, y: 0, z: 0, dx: 5, dy: 4, dz: 1 },
      // Middle wall z=1..2 with front-to-back through-hole at x=2, z=1 (full y=0..4!)
      { x: 0, y: 0, z: 1, dx: 2, dy: 4, dz: 1 },
      { x: 3, y: 0, z: 1, dx: 2, dy: 4, dz: 1 },
      // Solid bridge above through-hole z=2, rear depth y=1..4 plus full front arch
      { x: 0, y: 0, z: 2, dx: 5, dy: 4, dz: 1 },
      // Top asymmetric boss on left-rear (x=0..2, y=2..4, z=3) and right-front ear (x=4, y=0..2, z=3)
      { x: 0, y: 2, z: 3, dx: 2, dy: 2, dz: 1 },
      { x: 4, y: 0, z: 3, dx: 1, dy: 2, dz: 1 },
    ],
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '粗实线',
        feature: '中下方前后贯通方孔',
        explanation: '方孔沿前后方向贯通，从正面直视可见孔口轮廓，画封闭实线方框。',
      },
      {
        view: '俯视图',
        lineType: '细虚线',
        feature: '被顶桥遮挡的贯通孔左右壁',
        explanation: '方孔上方被 z=2 整层封盖，从上方看被完全遮挡，故在俯视图画两条贯穿前后的竖直虚线！',
      },
      {
        view: '左视图',
        lineType: '细虚线',
        feature: '贯通孔上下边界 + 顶右前耳错位',
        explanation: '方孔顶面与底面在左视图中均被左侧实心壁遮挡，形成两条水平贯穿虚线；右侧高凸耳则被左后高台部分遮挡。',
      },
    ],
  },
  {
    id: 'staggered-u-block',
    name: '交错双切口错位座',
    difficulty: '进阶',
    examNote: '前后错位开槽 + 左侧通槽！专门训练用 45° 宽相等辅助线精准对齐俯视图与左视图的每一条交线。',
    bounds: { x: 5, y: 4, z: 4 },
    boxes: [
      // Base layer z=0 with front-left notch removed (x=0..2, y=0..1 cut out)
      { x: 2, y: 0, z: 0, dx: 3, dy: 4, dz: 1 },
      { x: 0, y: 1, z: 0, dx: 2, dy: 3, dz: 1 },
      // Layer z=1..2: left-rear tower + right-front tower connected in middle
      { x: 0, y: 2, z: 1, dx: 3, dy: 2, dz: 2 },
      { x: 2, y: 0, z: 1, dx: 3, dy: 2, dz: 2 },
      // Rear-right recess cut at z=1..2 (x=3..5, y=2..4 is open!)
      // Top cap z=3 spanning across rear-left to center
      { x: 0, y: 2, z: 3, dx: 2, dy: 2, dz: 1 },
      { x: 3, y: 0, z: 3, dx: 2, dy: 1, dz: 1 },
    ],
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '细虚线',
        feature: '后左高台与前右立柱的交错边缘',
        explanation: '右前方立柱遮挡了后方错位空腔，在主视图右侧区域形成隐藏竖直虚线。',
      },
      {
        view: '俯视图',
        lineType: '粗实线',
        feature: 'Z 字形交错阶梯轮廓',
        explanation: '前左底座缺口与后右凹槽在俯视图中全部暴露可见，呈现典型“错位拼图”线框。',
      },
      {
        view: '左视图',
        lineType: '细虚线',
        feature: '右前方立柱底部及顶部错位轮廓',
        explanation: '借助 45° 辅助折线可把俯视图的前后深度一一映射到左视图，被左后高台遮挡的右部边缘须画细虚线。',
      },
    ],
  },
  {
    id: 't-slot-clamp',
    name: '倒T形滑槽夹具座',
    difficulty: '选考压轴',
    examNote: '机械加工典型压轴题：底部贯穿倒 T 形宽槽（上窄下宽），导致俯视图出现内嵌虚线、主视图呈现阶梯 T 形通口！',
    bounds: { x: 6, y: 4, z: 4 },
    boxes: [
      // Bottom side rails z=0 (leaving wide lower T-slot x=1..5 open? Keep outer walls x=0 and x=5)
      { x: 0, y: 0, z: 0, dx: 1, dy: 4, dz: 1 },
      { x: 5, y: 0, z: 0, dx: 1, dy: 4, dz: 1 },
      // Middle overhanging ledges z=1 (narrower upper slot x=2..4 open -> ledges at x=0..2 and x=4..6!)
      { x: 0, y: 0, z: 1, dx: 2, dy: 4, dz: 1 },
      { x: 4, y: 0, z: 1, dx: 2, dy: 4, dz: 1 },
      // Solid top bridge across rear half y=2..4, z=2, plus side walls front half
      { x: 0, y: 2, z: 2, dx: 6, dy: 2, dz: 1 },
      { x: 0, y: 0, z: 2, dx: 2, dy: 2, dz: 1 },
      { x: 4, y: 0, z: 2, dx: 2, dy: 2, dz: 1 },
      // Top rear clamping block with center notch (x=0..2 and x=4..6 at y=2..4, z=3)
      { x: 0, y: 2, z: 3, dx: 2, dy: 2, dz: 1 },
      { x: 4, y: 2, z: 3, dx: 2, dy: 2, dz: 1 },
    ],
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '粗实线',
        feature: '底部倒 T 形滑槽截面 + 上部 U 形卡口',
        explanation: '从正前方直视，上窄下宽的倒 T 形滑槽轮廓完全可见，注意 z=2 处后部连桥水平实线。',
      },
      {
        view: '俯视图',
        lineType: '细虚线',
        feature: '倒 T 槽底层宽翼（x=1 与 x=5）及被后桥遮挡的窄槽',
        explanation: '经典漏线重灾区！底层更宽的滑槽边界被上方悬挑台阶遮挡，必须在俯视图左右对称补出贯穿前后的虚线！',
      },
      {
        view: '左视图',
        lineType: '细虚线',
        feature: '倒 T 槽台阶高度线（z=1、z=2）',
        explanation: '两侧实心壁挡住了内部倒 T 槽的阶梯顶面，左视图必须在 z=1 与 z=2 高度补画水平细虚线。',
      },
    ],
  },
  {
    id: 'gaokao-composite',
    name: '选考压轴·通孔暗槽组合体',
    difficulty: '选考压轴',
    examNote: '模拟浙江技术选考“补全三视图漏线”真题难度：同时包含左右横向通窗、背面暗槽与前部悬臂台阶，三视图均有虚线！',
    bounds: { x: 6, y: 4, z: 4 },
    boxes: [
      // Base z=0 with rear-center dark slot cut (x=2..4, y=3 removed)
      { x: 0, y: 0, z: 0, dx: 6, dy: 3, dz: 1 },
      { x: 0, y: 3, z: 0, dx: 2, dy: 1, dz: 1 },
      { x: 4, y: 3, z: 0, dx: 2, dy: 1, dz: 1 },
      // Layer z=1: Left-to-right lateral window at y=1..2 (front wall y=0, rear wall y=3 with rear slot x=2..4!)
      { x: 0, y: 0, z: 1, dx: 6, dy: 1, dz: 1 },
      { x: 0, y: 3, z: 1, dx: 2, dy: 1, dz: 1 },
      { x: 4, y: 3, z: 1, dx: 2, dy: 1, dz: 1 },
      // End pillars on z=1 at x=0 and x=5? No, leave lateral window open from left to right at y=1..2, z=1!
      // Solid ceiling over lateral window at z=2 (full x=0..6, y=0..3, plus rear-left/right)
      { x: 0, y: 0, z: 2, dx: 6, dy: 3, dz: 1 },
      { x: 0, y: 3, z: 2, dx: 2, dy: 1, dz: 1 },
      { x: 4, y: 3, z: 2, dx: 2, dy: 1, dz: 1 },
      // Top z=3: Stepped bridge at left (x=0..3, y=1..3) and right rear boss (x=4..6, y=2..4)
      { x: 0, y: 1, z: 3, dx: 3, dy: 2, dz: 1 },
      { x: 4, y: 2, z: 3, dx: 2, dy: 2, dz: 1 },
    ],
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '细虚线',
        feature: '中部横向贯通通道 + 背面竖直暗槽',
        explanation: '通道位于前壁之后（z=1~2 水平虚线），背面暗槽在 x=2、x=4 形成竖直虚线，主视图呈现“十字交叉”虚线网！',
      },
      {
        view: '俯视图',
        lineType: '细虚线',
        feature: '被顶板遮挡的横向通槽前后壁（y=1、y=3）',
        explanation: 'z=2 顶板盖住了下方的横向通道，故俯视图在 y=1 与 y=3 处必须画贯穿左右的细虚线！',
      },
      {
        view: '左视图',
        lineType: '粗实线',
        feature: '横向贯通窗口直接贯穿可见 + 顶部双台阶错位虚线',
        explanation: '从左侧直视正好穿过横向通窗（实线窗口），而右侧靠后的顶部凸块被左侧凸台遮挡需画细虚线。',
      },
    ],
  },
  {
    id: 'cylinder-flange-hole',
    name: '带通孔法兰圆柱座',
    difficulty: '进阶',
    category: 'circular',
    circularKind: 'cylinder-flange-hole',
    examNote:
      '圆相关三视图入门核心：竖直圆柱体 + 上下贯通圆孔！俯视图显双同心实线圆（Φ28/Φ14）与十字细点画线；主视图、左视图圆柱呈矩形，内部通圆孔必须画贯穿全高的两条红虚线与竖直对称中心线！',
    bounds: { x: 4, y: 4, z: 4 },
    boxes: [],
    customProjection: {
      front: {
        width: 4,
        height: 4,
        lines: [
          // Base flange plate 4x1
          { x1: 0, y1: 0, x2: 4, y2: 0, hidden: false },
          { x1: 0, y1: 1, x2: 4, y2: 1, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 1, hidden: false },
          { x1: 4, y1: 0, x2: 4, y2: 1, hidden: false },
          // Upper outer cylinder (R=1.4 -> x=0.6..3.4, z=1..4)
          { x1: 0.6, y1: 1, x2: 0.6, y2: 4, hidden: false },
          { x1: 3.4, y1: 1, x2: 3.4, y2: 4, hidden: false },
          { x1: 0.6, y1: 4, x2: 3.4, y2: 4, hidden: false },
          // Internal vertical circular through-hole (r=0.7 -> x=1.3 & 2.7, z=0..4)
          { x1: 1.3, y1: 0, x2: 1.3, y2: 4, hidden: true },
          { x1: 2.7, y1: 0, x2: 2.7, y2: 4, hidden: true },
        ],
        centerlines: [{ x1: 2, y1: -0.35, x2: 2, y2: 4.35 }],
        dimLabels: [{ x: 3.55, y: 3.55, text: 'Φ28' }],
      },
      top: {
        width: 4,
        height: 4,
        lines: [
          { x1: 0, y1: 0, x2: 4, y2: 0, hidden: false },
          { x1: 0, y1: 4, x2: 4, y2: 4, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 4, hidden: false },
          { x1: 4, y1: 0, x2: 4, y2: 4, hidden: false },
        ],
        circles: [
          { cx: 2, cy: 2, r: 1.4, hidden: false },
          { cx: 2, cy: 2, r: 0.7, hidden: false },
        ],
        centerlines: [
          { x1: 0.3, y1: 2, x2: 3.7, y2: 2 },
          { x1: 2, y1: 0.3, x2: 2, y2: 3.7 },
        ],
        dimLabels: [{ x: 0.15, y: 3.45, text: 'Φ14' }],
      },
      left: {
        width: 4,
        height: 4,
        lines: [
          { x1: 0, y1: 0, x2: 4, y2: 0, hidden: false },
          { x1: 0, y1: 1, x2: 4, y2: 1, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 1, hidden: false },
          { x1: 4, y1: 0, x2: 4, y2: 1, hidden: false },
          { x1: 0.6, y1: 1, x2: 0.6, y2: 4, hidden: false },
          { x1: 3.4, y1: 1, x2: 3.4, y2: 4, hidden: false },
          { x1: 0.6, y1: 4, x2: 3.4, y2: 4, hidden: false },
          { x1: 1.3, y1: 0, x2: 1.3, y2: 4, hidden: true },
          { x1: 2.7, y1: 0, x2: 2.7, y2: 4, hidden: true },
        ],
        centerlines: [{ x1: 2, y1: -0.35, x2: 2, y2: 4.35 }],
      },
    },
    lineBreakdown: [
      {
        view: '俯视图',
        lineType: '粗实线',
        feature: '双同心圆（外圆柱 Φ28 + 内通孔 Φ14）',
        explanation: '竖直圆柱与通孔在俯视图中反映真实圆形，圆心必须用两条正交的细点画线（十字中心线）标出，且完整圆一律标注直径 Φ！',
      },
      {
        view: '主视图',
        lineType: '细虚线',
        feature: '贯通圆孔左右转向轮廓线（x=1.3、x=2.7）',
        explanation: '圆孔藏在圆柱和底座内部，从前方看不见，在主视图中投影为两条从顶贯穿到底的竖直红虚线，中间补竖直细点画线对称轴。',
      },
      {
        view: '左视图',
        lineType: '细点画线',
        feature: '回转体对称中心轴线 + 内部通孔虚线',
        explanation: '圆柱体具有完全对称性，左视图与主视图形状一致：高平齐、宽相等，千万别漏画竖直点画线与两条通孔虚线！',
      },
    ],
  },
  {
    id: 'semicircle-lug-hole',
    name: '半圆拱通孔耳座',
    difficulty: '选考压轴',
    category: 'circular',
    circularKind: 'semicircle-lug-hole',
    examNote:
      '浙江通用技术真题最高频零件（轴承耳座/半圆拱块）：顶部为半圆弧（标注半径 R15），同心开水平通圆孔（标注直径 Φ14）。重点练半圆弧在俯/左视图的投影及通孔在俯/左视图的虚线补全！',
    bounds: { x: 5, y: 3, z: 4 },
    boxes: [],
    customProjection: {
      front: {
        width: 5,
        height: 4,
        lines: [
          // Base plate 5x1
          { x1: 0, y1: 0, x2: 5, y2: 0, hidden: false },
          { x1: 0, y1: 1, x2: 5, y2: 1, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 1, hidden: false },
          { x1: 5, y1: 0, x2: 5, y2: 1, hidden: false },
          // Upright lug sides from z=1 to arc tangent z=2.5
          { x1: 1, y1: 1, x2: 1, y2: 2.5, hidden: false },
          { x1: 4, y1: 1, x2: 4, y2: 2.5, hidden: false },
        ],
        arcs: [{ cx: 2.5, cy: 2.5, r: 1.5, startDeg: 0, endDeg: 180, hidden: false }],
        circles: [{ cx: 2.5, cy: 2.5, r: 0.7, hidden: false }],
        centerlines: [
          { x1: 0.7, y1: 2.5, x2: 4.3, y2: 2.5 },
          { x1: 2.5, y1: 0.7, x2: 2.5, y2: 4.35 },
        ],
        dimLabels: [
          { x: 4.2, y: 3.7, text: 'R15' },
          { x: 4.2, y: 2.0, text: 'Φ14' },
        ],
      },
      top: {
        width: 5,
        height: 3,
        lines: [
          // Base outer 5x3
          { x1: 0, y1: 0, x2: 5, y2: 0, hidden: false },
          { x1: 0, y1: 3, x2: 5, y2: 3, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 3, hidden: false },
          { x1: 5, y1: 0, x2: 5, y2: 3, hidden: false },
          // Rear lug footprint (y=2..3, x=1..4) — y=3 is back (top of top-view)
          { x1: 1, y1: 2, x2: 4, y2: 2, hidden: false },
          { x1: 1, y1: 2, x2: 1, y2: 3, hidden: false },
          { x1: 4, y1: 2, x2: 4, y2: 3, hidden: false },
          // Horizontal circular hole walls (x = 2.5 ± 0.7 = 1.8 & 3.2) across y=2..3
          { x1: 1.8, y1: 2, x2: 1.8, y2: 3, hidden: true },
          { x1: 3.2, y1: 2, x2: 3.2, y2: 3, hidden: true },
        ],
        centerlines: [{ x1: 2.5, y1: 1.65, x2: 2.5, y2: 3.3 }],
      },
      left: {
        width: 3,
        height: 4,
        lines: [
          // Base plate 3x1
          { x1: 0, y1: 0, x2: 3, y2: 0, hidden: false },
          { x1: 0, y1: 1, x2: 3, y2: 1, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 1, hidden: false },
          { x1: 3, y1: 0, x2: 3, y2: 1, hidden: false },
          // Rear upright lug (u=0..1 corresponding to rear y=2..3, z=1..4)
          { x1: 0, y1: 1, x2: 0, y2: 4, hidden: false },
          { x1: 1, y1: 1, x2: 1, y2: 4, hidden: false },
          { x1: 0, y1: 4, x2: 1, y2: 4, hidden: false },
          // Horizontal circular hole top & bottom walls (z = 2.5 ± 0.7 = 1.8 & 3.2)
          { x1: 0, y1: 1.8, x2: 1, y2: 1.8, hidden: true },
          { x1: 0, y1: 3.2, x2: 1, y2: 3.2, hidden: true },
        ],
        centerlines: [{ x1: -0.35, y1: 2.5, x2: 1.35, y2: 2.5 }],
      },
    },
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '粗实线',
        feature: '顶部半圆弧（标 R15）+ 同心圆通孔（标 Φ14）',
        explanation: '口诀：≤180° 半圆弧标半径 R，完整圆标直径 Φ！主视图圆心处需画十字细点画线，且半圆与两侧竖线平滑相切（切点处无交线）。',
      },
      {
        view: '俯视图',
        lineType: '细虚线',
        feature: '后立板内的水平通圆孔左右边界（长对正）',
        explanation: '圆孔左右壁在俯视图中与主视图圆的左右象限点「长对正」，被半圆弧顶壁遮挡，故在后立板区域画两条竖直红虚线！',
      },
      {
        view: '左视图',
        lineType: '细虚线',
        feature: '水平通圆孔上下边界（高平齐）+ 水平中心线',
        explanation: '半圆拱最高点与主视图「高平齐」形成左视图顶边；通孔上下象限点投影为两条水平红虚线，正中加水平细点画线。',
      },
    ],
  },
  {
    id: 'slotted-cylinder',
    name: '开槽穿孔圆柱体',
    difficulty: '选考压轴',
    category: 'circular',
    circularKind: 'slotted-cylinder',
    examNote:
      '浙江选考经典压轴“切槽圆柱 + 径向通孔”：俯视图见整圆与切槽弦线，主视图见顶槽 U 口与正面圆孔，左视图三条水平红虚线（槽底 + 孔顶 + 孔底）极易漏画！',
    bounds: { x: 4, y: 4, z: 4 },
    boxes: [],
    customProjection: {
      front: {
        width: 4,
        height: 4,
        lines: [
          // Cylinder outer silhouette with top U-slot (x=1.2..2.8, z=2.8..4)
          { x1: 0, y1: 0, x2: 4, y2: 0, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 4, hidden: false },
          { x1: 4, y1: 0, x2: 4, y2: 4, hidden: false },
          { x1: 0, y1: 4, x2: 1.2, y2: 4, hidden: false },
          { x1: 2.8, y1: 4, x2: 4, y2: 4, hidden: false },
          { x1: 1.2, y1: 4, x2: 1.2, y2: 2.8, hidden: false },
          { x1: 2.8, y1: 4, x2: 2.8, y2: 2.8, hidden: false },
          { x1: 1.2, y1: 2.8, x2: 2.8, y2: 2.8, hidden: false },
        ],
        circles: [{ cx: 2, cy: 1.4, r: 0.7, hidden: false }],
        centerlines: [
          { x1: 2, y1: -0.35, x2: 2, y2: 4.35 },
          { x1: 1.0, y1: 1.4, x2: 3.0, y2: 1.4 },
        ],
        dimLabels: [{ x: 3.25, y: 1.05, text: 'Φ14' }],
      },
      top: {
        width: 4,
        height: 4,
        lines: [
          // Top slot chord intersections at x = 1.2 & 2.8 (dy = sqrt(4 - 0.64) = 1.833 -> y = 0.167..3.833)
          { x1: 1.2, y1: 0.167, x2: 1.2, y2: 3.833, hidden: false },
          { x1: 2.8, y1: 0.167, x2: 2.8, y2: 3.833, hidden: false },
          // Cross circular hole walls at x = 1.3 & 2.7 (dy = sqrt(4 - 0.49) = 1.873 -> y = 0.127..3.873)
          { x1: 1.3, y1: 0.127, x2: 1.3, y2: 3.873, hidden: true },
          { x1: 2.7, y1: 0.127, x2: 2.7, y2: 3.873, hidden: true },
        ],
        circles: [{ cx: 2, cy: 2, r: 2, hidden: false }],
        centerlines: [
          { x1: -0.3, y1: 2, x2: 4.3, y2: 2 },
          { x1: 2, y1: -0.3, x2: 2, y2: 4.3 },
        ],
        dimLabels: [{ x: 0.05, y: 3.65, text: 'Φ40' }],
      },
      left: {
        width: 4,
        height: 4,
        lines: [
          // Outer cylinder silhouette 4x4
          { x1: 0, y1: 0, x2: 4, y2: 0, hidden: false },
          { x1: 0, y1: 4, x2: 4, y2: 4, hidden: false },
          { x1: 0, y1: 0, x2: 0, y2: 4, hidden: false },
          { x1: 4, y1: 0, x2: 4, y2: 4, hidden: false },
          // Top slot bottom hidden line at z = 2.8
          { x1: 0, y1: 2.8, x2: 4, y2: 2.8, hidden: true },
          // Cross circular hole top & bottom hidden lines at z = 1.4 ± 0.7 = 0.7 & 2.1
          { x1: 0, y1: 2.1, x2: 4, y2: 2.1, hidden: true },
          { x1: 0, y1: 0.7, x2: 4, y2: 0.7, hidden: true },
        ],
        centerlines: [
          { x1: 2, y1: -0.35, x2: 2, y2: 4.35 },
          { x1: -0.3, y1: 1.4, x2: 4.3, y2: 1.4 },
        ],
      },
    },
    lineBreakdown: [
      {
        view: '主视图',
        lineType: '粗实线',
        feature: '顶部 U 形通槽 + 下部正面圆孔（Φ14）',
        explanation: '顶部直槽与正面水平通孔均面向正前方直接可见，圆孔画粗实线圆并加十字中心线。',
      },
      {
        view: '俯视图',
        lineType: '细虚线',
        feature: '顶槽可见弦线（实线）+ 内部圆孔左右壁（紧贴槽内侧的红虚线）',
        explanation: '高能考点！顶部切槽与圆柱面交出两条粗实线弦线；下方水平圆孔比顶槽略窄，因此会在实线内侧再产生两条细虚线！',
      },
      {
        view: '左视图',
        lineType: '细虚线',
        feature: '三条水平贯穿虚线（顶槽底面 z=2.8 + 圆孔上下壁 z=2.1 / 0.7）',
        explanation: '从左侧看全部被左侧圆柱凸壁遮挡，因此顶槽槽底与圆孔上下象限点均须补画水平细虚线，圆孔轴线画水平细点画线！',
      },
    ],
  },
];

// Builds a discrete 3D voxel occupancy grid from boxes to compute exact visible & hidden orthographic edges
export function computeThreeViewProjection(preset: SolidPreset): ThreeViewProjection {
  if (preset.customProjection) {
    return preset.customProjection;
  }

  const { x: maxX, y: maxY, z: maxZ } = preset.bounds;
  const grid: boolean[][][] = Array.from({ length: maxX }, () =>
    Array.from({ length: maxY }, () => Array.from({ length: maxZ }, () => false))
  );

  for (const b of preset.boxes) {
    for (let ix = b.x; ix < b.x + b.dx; ix++) {
      for (let iy = b.y; iy < b.y + b.dy; iy++) {
        for (let iz = b.z; iz < b.z + b.dz; iz++) {
          if (ix >= 0 && ix < maxX && iy >= 0 && iy < maxY && iz >= 0 && iz < maxZ) {
            grid[ix][iy][iz] = true;
          }
        }
      }
    }
  }

  const filled = (x: number, y: number, z: number) => {
    if (x < 0 || x >= maxX || y < 0 || y >= maxY || z < 0 || z >= maxZ) return false;
    return grid[x][y][z];
  };

  // Helper to project onto a 2D plane along viewing depth ray (depth = 0 closest to viewer)
  function projectView(
    uMax: number,
    vMax: number,
    dMax: number,
    sample: (u: number, v: number, d: number) => boolean
  ): ProjectedLine2D[] {
    // Track edge segments at each depth slice; closest visible depth wins
    const edgeMap = new Map<string, { x1: number; y1: number; x2: number; y2: number; visible: boolean }>();

    const recordEdge = (x1: number, y1: number, x2: number, y2: number, visible: boolean) => {
      const key =
        x1 < x2 || (x1 === x2 && y1 < y2)
          ? `${x1},${y1}-${x2},${y2}`
          : `${x2},${y2}-${x1},${y1}`;
      const existing = edgeMap.get(key);
      if (!existing) {
        edgeMap.set(key, { x1, y1, x2, y2, visible });
      } else if (visible) {
        existing.visible = true;
      }
    };

    // For each depth slice d, find silhouette/step boundaries of filled cells at slice d
    for (let d = 0; d < dMax; d++) {
      for (let u = 0; u < uMax; u++) {
        for (let v = 0; v < vMax; v++) {
          const cur = sample(u, v, d);
          if (!cur) continue;

          // Check whether this voxel's front face is occluded by anything closer (d' < d)
          let occludedCell = false;
          for (let dp = 0; dp < d; dp++) {
            if (sample(u, v, dp)) {
              occludedCell = true;
              break;
            }
          }

          // Check 4 neighbors in the (u, v) plane at the SAME depth d
          const neighbors: [number, number, number, number, number, number][] = [
            [u - 1, v, u, v, u, v + 1], // left edge
            [u + 1, v, u + 1, v, u + 1, v + 1], // right edge
            [u, v - 1, u, v, u + 1, v], // bottom edge
            [u, v + 1, u, v + 1, u + 1, v + 1], // top edge
          ];

          for (const [nu, nv, x1, y1, x2, y2] of neighbors) {
            const neighborCur = nu >= 0 && nu < uMax && nv >= 0 && nv < vMax ? sample(nu, nv, d) : false;
            if (!neighborCur) {
              // Edge is visible if either side of the edge isn't blocked by closer cells covering BOTH sides
              let blockedNeighbor = false;
              for (let dp = 0; dp < d; dp++) {
                const nFront =
                  nu >= 0 && nu < uMax && nv >= 0 && nv < vMax ? sample(nu, nv, dp) : false;
                if (nFront) {
                  blockedNeighbor = true;
                  break;
                }
              }
              const isVisible = !(occludedCell && blockedNeighbor);
              recordEdge(x1, y1, x2, y2, isVisible);
            }
          }
        }
      }
    }

    return Array.from(edgeMap.values()).map((e) => ({
      x1: e.x1,
      y1: e.y1,
      x2: e.x2,
      y2: e.y2,
      hidden: !e.visible,
    }));
  }

  // Front view (主视图): looking from front (+Y direction), U = X (left->right), V = Z (bottom->top), depth = Y (0..maxY-1)
  const frontLines = projectView(maxX, maxZ, maxY, (u, v, d) => filled(u, d, v));

  // Top view (俯视图): looking from top (-Z direction), U = X (left->right), V = Y (back=maxY at top -> front=0 at bottom in screen coords)
  // Using V = Y where v=0 is front (bottom of top view) and v=maxY-1 is back (top of top view), depth = maxZ - 1 - d
  const topLines = projectView(maxX, maxY, maxZ, (u, v, d) => filled(u, maxY - 1 - v, maxZ - 1 - d));

  // Left view (左视图): looking from left (+X direction), U = Y (back=maxY-1 on left -> front=0 on right), V = Z (bottom->top), depth = X
  const leftLines = projectView(maxY, maxZ, maxX, (u, v, d) => filled(d, maxY - 1 - u, v));

  return {
    front: { width: maxX, height: maxZ, lines: frontLines },
    top: { width: maxX, height: maxY, lines: topLines },
    left: { width: maxY, height: maxZ, lines: leftLines },
  };
}

export function projectPoint3D(
  x: number,
  y: number,
  z: number,
  yawDeg: number,
  pitchDeg: number
): { px: number; py: number; depth: number } {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;

  // Rotate around Z (yaw)
  const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
  const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
  const z1 = z;

  // Rotate around X (pitch)
  const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch);

  return {
    px: x1,
    py: -z2, // SVG Y increases downward
    depth: y2,
  };
}

export interface Face3D {
  points: [number, number, number][];
  normal: [number, number, number];
  shade: string;
  drawEdges: boolean[];
  adjNormals?: ([number, number, number] | null)[];
  isInnerHole?: boolean;
}

export interface ProjectedFace3D {
  pts: { px: number; py: number; depth: number }[];
  avgDepth: number;
  shade: string;
  edgeStrokes: ('crease' | 'silhouette' | 'inner-silhouette' | null)[];
}

function shadeCircularNormal(nx: number, ny: number, nz: number, isHoleWall = false): string {
  if (isHoleWall) {
    const lum = 0.5 + 0.5 * (nx * 0.4 - ny * 0.5 + nz * 0.5);
    return lum > 0.55 ? '#64748b' : '#475569';
  }
  const d = Math.max(0, Math.min(1, 0.55 + nx * -0.25 + ny * -0.22 + nz * 0.42));
  if (d > 0.82) return '#eff6ff';
  if (d > 0.68) return '#dbeafe';
  if (d > 0.52) return '#bfdbfe';
  if (d > 0.36) return '#93c5fd';
  return '#60a5fa';
}

function squarePointAtAngle(angleRad: number, halfSize: number): [number, number] {
  const ca = Math.cos(angleRad);
  const sa = Math.sin(angleRad);
  const t = halfSize / Math.max(Math.abs(ca), Math.abs(sa));
  return [t * ca, t * sa];
}

export function buildCircularFaces3D(
  kind: CircularSolidKind,
  bounds: { x: number; y: number; z: number }
): Face3D[] {
  const cx = bounds.x / 2;
  const cy = bounds.y / 2;
  const cz = bounds.z / 2;
  const faces: Face3D[] = [];
  const N = 32; // Divides 360° into 11.25° steps, hitting 0°, 45°, 90°, 135°, 180°, 225°, 270°, 315° exactly

  if (kind === 'cylinder-flange-hole') {
    const rOut = 1.4;
    const rIn = 0.7;
    const zBot = 0 - cz; // -2
    const zBase = 1 - cz; // -1
    const zTop = 4 - cz; // +2
    const halfBase = 2;

    // 1. Base square flange 4 vertical sides (subdivided into 4x1 tiles for clean sorting)
    for (let k = 0; k < 4; k++) {
      const u0 = -2 + k;
      const u1 = u0 + 1;
      // Front (-Y)
      faces.push({
        points: [
          [u0, -2, zBot],
          [u1, -2, zBot],
          [u1, -2, zBase],
          [u0, -2, zBase],
        ],
        normal: [0, -1, 0],
        shade: '#dbeafe',
        drawEdges: [true, k === 3, true, k === 0],
      });
      // Back (+Y)
      faces.push({
        points: [
          [u1, 2, zBot],
          [u0, 2, zBot],
          [u0, 2, zBase],
          [u1, 2, zBase],
        ],
        normal: [0, 1, 0],
        shade: '#bfdbfe',
        drawEdges: [true, k === 0, true, k === 3],
      });
      // Left (-X)
      faces.push({
        points: [
          [-2, u1, zBot],
          [-2, u0, zBot],
          [-2, u0, zBase],
          [-2, u1, zBase],
        ],
        normal: [-1, 0, 0],
        shade: '#93c5fd',
        drawEdges: [true, k === 0, true, k === 3],
      });
      // Right (+X)
      faces.push({
        points: [
          [2, u0, zBot],
          [2, u1, zBot],
          [2, u1, zBase],
          [2, u0, zBase],
        ],
        normal: [1, 0, 0],
        shade: '#60a5fa',
        drawEdges: [true, k === 3, true, k === 0],
      });
    }

    // 2. Radial meshes for base top shoulder (rOut..square), base bottom pierced (rIn..square),
    //    outer cylinder wall (3 bands), inner through-hole wall (4 bands), and top annulus
    const da = (Math.PI * 2) / N;
    for (let i = 0; i < N; i++) {
      const a0 = i * da;
      const a1 = (i + 1) * da;
      const am = (a0 + a1) / 2;
      const nx = Math.cos(am);
      const ny = Math.sin(am);
      const prevN: [number, number, number] = [Math.cos(a0 - da / 2), Math.sin(a0 - da / 2), 0];
      const nextN: [number, number, number] = [Math.cos(a1 + da / 2), Math.sin(a1 + da / 2), 0];

      const ox0 = rOut * Math.cos(a0);
      const oy0 = rOut * Math.sin(a0);
      const ox1 = rOut * Math.cos(a1);
      const oy1 = rOut * Math.sin(a1);

      const ix0 = rIn * Math.cos(a0);
      const iy0 = rIn * Math.sin(a0);
      const ix1 = rIn * Math.cos(a1);
      const iy1 = rIn * Math.sin(a1);

      const [sx0, sy0] = squarePointAtAngle(a0, halfBase);
      const [sx1, sy1] = squarePointAtAngle(a1, halfBase);

      // Base top shoulder (z = zBase), split into 2 radial rings to keep quads compact
      const mxTop0 = (ox0 + sx0) / 2;
      const myTop0 = (oy0 + sy0) / 2;
      const mxTop1 = (ox1 + sx1) / 2;
      const myTop1 = (oy1 + sy1) / 2;
      faces.push({
        points: [
          [ox0, oy0, zBase],
          [mxTop0, myTop0, zBase],
          [mxTop1, myTop1, zBase],
          [ox1, oy1, zBase],
        ],
        normal: [0, 0, 1],
        shade: '#eff6ff',
        drawEdges: [false, false, false, true],
      });
      faces.push({
        points: [
          [mxTop0, myTop0, zBase],
          [sx0, sy0, zBase],
          [sx1, sy1, zBase],
          [mxTop1, myTop1, zBase],
        ],
        normal: [0, 0, 1],
        shade: '#eff6ff',
        drawEdges: [false, true, false, false],
      });

      // Base bottom pierced plate (z = zBot, from rIn to square), split into 2 radial rings
      const mxBot0 = (ix0 + sx0) / 2;
      const myBot0 = (iy0 + sy0) / 2;
      const mxBot1 = (ix1 + sx1) / 2;
      const myBot1 = (iy1 + sy1) / 2;
      faces.push({
        points: [
          [ix1, iy1, zBot],
          [mxBot1, myBot1, zBot],
          [mxBot0, myBot0, zBot],
          [ix0, iy0, zBot],
        ],
        normal: [0, 0, -1],
        shade: '#cbd5e1',
        drawEdges: [false, false, false, true],
      });
      faces.push({
        points: [
          [mxBot1, myBot1, zBot],
          [sx1, sy1, zBot],
          [sx0, sy0, zBot],
          [mxBot0, myBot0, zBot],
        ],
        normal: [0, 0, -1],
        shade: '#cbd5e1',
        drawEdges: [false, true, false, false],
      });

      // Upper outer cylinder wall (zBase..zTop in 3 bands)
      const outerBands = 3;
      for (let b = 0; b < outerBands; b++) {
        const zb0 = zBase + (b / outerBands) * (zTop - zBase);
        const zb1 = zBase + ((b + 1) / outerBands) * (zTop - zBase);
        faces.push({
          points: [
            [ox0, oy0, zb0],
            [ox1, oy1, zb0],
            [ox1, oy1, zb1],
            [ox0, oy0, zb1],
          ],
          normal: [nx, ny, 0],
          shade: shadeCircularNormal(nx, ny, 0),
          drawEdges: [b === 0, false, b === outerBands - 1, false],
          adjNormals: [null, nextN, null, prevN],
        });
      }

      // Full-height inner through-hole barrel (zBot..zTop in 4 bands)
      const innerBands = 4;
      const prevInN: [number, number, number] = [-prevN[0], -prevN[1], 0];
      const nextInN: [number, number, number] = [-nextN[0], -nextN[1], 0];
      for (let b = 0; b < innerBands; b++) {
        const zb0 = zBot + (b / innerBands) * (zTop - zBot);
        const zb1 = zBot + ((b + 1) / innerBands) * (zTop - zBot);
        faces.push({
          points: [
            [ix1, iy1, zb0],
            [ix0, iy0, zb0],
            [ix0, iy0, zb1],
            [ix1, iy1, zb1],
          ],
          normal: [-nx, -ny, 0],
          shade: shadeCircularNormal(-nx, -ny, 0, true),
          drawEdges: [b === 0, false, b === innerBands - 1, false],
          adjNormals: [null, prevInN, null, nextInN],
          isInnerHole: true,
        });
      }

      // Top annulus cap (z = zTop, rIn..rOut)
      faces.push({
        points: [
          [ix0, iy0, zTop],
          [ox0, oy0, zTop],
          [ox1, oy1, zTop],
          [ix1, iy1, zTop],
        ],
        normal: [0, 0, 1],
        shade: '#eff6ff',
        drawEdges: [false, true, false, true],
      });
    }
    return faces;
  }

  if (kind === 'semicircle-lug-hole') {
    const zBot = 0 - cz; // -2
    const zBase = 1 - cz; // -1
    const yPlateFront = 0 - cy; // -1.5
    const yFront = 2 - cy; // +0.5
    const yMid = 2.5 - cy; // +1.0
    const yBack = 3 - cy; // +1.5
    const lugCx = 2.5 - cx; // 0
    const lugCz = 2.5 - cz; // +0.5
    const R = 1.5;
    const rHole = 0.7;

    // 1. Base plate 5x3x1 subdivided into 1x1 tiles; omit top tiles hidden underneath upright lug (ix=1..3, iy=2)
    for (let ix = 0; ix < 5; ix++) {
      const x0 = ix - cx;
      const x1 = x0 + 1;
      for (let iy = 0; iy < 3; iy++) {
        const y0 = iy - cy;
        const y1 = y0 + 1;
        const underLug = ix >= 1 && ix <= 3 && iy === 2;
        if (!underLug) {
          faces.push({
            points: [
              [x0, y0, zBase],
              [x1, y0, zBase],
              [x1, y1, zBase],
              [x0, y1, zBase],
            ],
            normal: [0, 0, 1],
            shade: '#eff6ff',
            drawEdges: [iy === 0, ix === 4, iy === 2 || (iy === 1 && ix >= 1 && ix <= 3), ix === 0],
          });
        }
        faces.push({
          points: [
            [x0, y1, zBot],
            [x1, y1, zBot],
            [x1, y0, zBot],
            [x0, y0, zBot],
          ],
          normal: [0, 0, -1],
          shade: '#cbd5e1',
          drawEdges: [iy === 2, ix === 4, iy === 0, ix === 0],
        });
      }
      // Base front (-Y) & back (+Y)
      faces.push({
        points: [
          [x0, yPlateFront, zBot],
          [x1, yPlateFront, zBot],
          [x1, yPlateFront, zBase],
          [x0, yPlateFront, zBase],
        ],
        normal: [0, -1, 0],
        shade: '#dbeafe',
        drawEdges: [true, ix === 4, true, ix === 0],
      });
      // Back face of base plate is flush with lug back at ix=1..3, so omit horizontal seam on e2 for ix=1..3
      faces.push({
        points: [
          [x1, yBack, zBot],
          [x0, yBack, zBot],
          [x0, yBack, zBase],
          [x1, yBack, zBase],
        ],
        normal: [0, 1, 0],
        shade: '#bfdbfe',
        drawEdges: [true, ix === 0, ix === 0 || ix === 4, ix === 4],
      });
    }
    for (let iy = 0; iy < 3; iy++) {
      const y0 = iy - cy;
      const y1 = y0 + 1;
      faces.push({
        points: [
          [-cx, y1, zBot],
          [-cx, y0, zBot],
          [-cx, y0, zBase],
          [-cx, y1, zBase],
        ],
        normal: [-1, 0, 0],
        shade: '#93c5fd',
        drawEdges: [true, iy === 0, true, iy === 2],
      });
      faces.push({
        points: [
          [5 - cx, y0, zBot],
          [5 - cx, y1, zBot],
          [5 - cx, y1, zBase],
          [5 - cx, y0, zBase],
        ],
        normal: [1, 0, 0],
        shade: '#60a5fa',
        drawEdges: [true, iy === 2, true, iy === 0],
      });
    }

    // 2. Upright lug profile (top semicircle 0..180° + lower rectangular body x∈[-1.5,1.5], z∈[-1, 0.5])
    const outerLugPointAt = (angleRad: number): [number, number] => {
      const ca = Math.cos(angleRad);
      const sa = Math.sin(angleRad);
      if (sa >= -1e-6) {
        return [lugCx + R * ca, lugCz + R * sa];
      }
      const tBottom = sa < -1e-6 ? (zBase - lugCz) / sa : 999;
      const tSide = Math.abs(ca) > 1e-6 ? R / Math.abs(ca) : 999;
      const t = Math.min(tBottom, tSide);
      return [lugCx + t * ca, lugCz + t * sa];
    };

    const da = (Math.PI * 2) / N;
    const halfSeg = N / 2; // 16 -> exact 180°
    const botLeftIdx = (N * 5) / 8; // 20 -> exact 225°
    const botRightIdx = (N * 7) / 8; // 28 -> exact 315°

    for (let i = 0; i < N; i++) {
      const a0 = i * da;
      const a1 = (i + 1) * da;
      const am = (a0 + a1) / 2;

      const [ox0, oz0] = outerLugPointAt(a0);
      const [ox1, oz1] = outerLugPointAt(a1);
      const ix0 = lugCx + rHole * Math.cos(a0);
      const iz0 = lugCz + rHole * Math.sin(a0);
      const ix1 = lugCx + rHole * Math.cos(a1);
      const iz1 = lugCz + rHole * Math.sin(a1);

      // Front & Back faces of lug split into 2 concentric rings (inner rHole->mid, outer mid->outer) for crisp steep-angle sorting
      const mx0 = (ix0 + ox0) / 2;
      const mz0 = (iz0 + oz0) / 2;
      const mx1 = (ix1 + ox1) / 2;
      const mz1 = (iz1 + oz1) / 2;

      faces.push({
        points: [
          [ix0, yFront, iz0],
          [mx0, yFront, mz0],
          [mx1, yFront, mz1],
          [ix1, yFront, iz1],
        ],
        normal: [0, -1, 0],
        shade: '#dbeafe',
        drawEdges: [false, false, false, true],
      });
      faces.push({
        points: [
          [mx0, yFront, mz0],
          [ox0, yFront, oz0],
          [ox1, yFront, oz1],
          [mx1, yFront, mz1],
        ],
        normal: [0, -1, 0],
        shade: '#dbeafe',
        drawEdges: [false, true, false, false],
      });

      // Back face of lug (y = yBack); omit bottom flush edge along z=zBase (225°..315°)
      const isFlushBackBottom = i >= botLeftIdx && i < botRightIdx;
      faces.push({
        points: [
          [ix1, yBack, iz1],
          [mx1, yBack, mz1],
          [mx0, yBack, mz0],
          [ix0, yBack, iz0],
        ],
        normal: [0, 1, 0],
        shade: '#bfdbfe',
        drawEdges: [false, false, false, true],
      });
      faces.push({
        points: [
          [mx1, yBack, mz1],
          [ox1, yBack, oz1],
          [ox0, yBack, oz0],
          [mx0, yBack, mz0],
        ],
        normal: [0, 1, 0],
        shade: '#bfdbfe',
        drawEdges: [false, !isFlushBackBottom, false, false],
      });

      // Top semicircular arch rim (i = 0..halfSeg-1), 2 axial bands along Y
      if (i < halfSeg) {
        const nx = Math.cos(am);
        const nz = Math.sin(am);
        const prevN: [number, number, number] =
          i === 0 ? [1, 0, 0] : [Math.cos(a0 - da / 2), 0, Math.sin(a0 - da / 2)];
        const nextN: [number, number, number] =
          i === halfSeg - 1 ? [-1, 0, 0] : [Math.cos(a1 + da / 2), 0, Math.sin(a1 + da / 2)];
        for (const [s, y0, y1] of [
          [0, yFront, yMid],
          [1, yMid, yBack],
        ] as const) {
          faces.push({
            points: [
              [ox0, y0, oz0],
              [ox1, y0, oz1],
              [ox1, y1, oz1],
              [ox0, y1, oz0],
            ],
            normal: [nx, 0, nz],
            shade: shadeCircularNormal(nx, 0, nz),
            drawEdges: [s === 0, false, s === 1, false],
            adjNormals: [null, nextN, null, prevN],
          });
        }
      }

      // Inner horizontal hole barrel (2 axial bands along Y)
      const inNx = -Math.cos(am);
      const inNz = -Math.sin(am);
      const prevInN: [number, number, number] = [-Math.cos(a0 - da / 2), 0, -Math.sin(a0 - da / 2)];
      const nextInN: [number, number, number] = [-Math.cos(a1 + da / 2), 0, -Math.sin(a1 + da / 2)];
      for (const [s, y0, y1] of [
        [0, yFront, yMid],
        [1, yMid, yBack],
      ] as const) {
        faces.push({
          points: [
            [ix1, y0, iz1],
            [ix0, y0, iz0],
            [ix0, y1, iz0],
            [ix1, y1, iz1],
          ],
          normal: [inNx, 0, inNz],
          shade: shadeCircularNormal(inNx, 0, inNz, true),
          drawEdges: [s === 0, false, s === 1, false],
          adjNormals: [null, prevInN, null, nextInN],
          isInnerHole: true,
        });
      }
    }

    // Left (-X) & Right (+X) lower vertical walls of lug (z = zBase..lugCz), tangent to arch at z = lugCz (no crease!)
    const archLeftTangentN: [number, number, number] = [
      Math.cos(Math.PI - da / 2),
      0,
      Math.sin(Math.PI - da / 2),
    ];
    const archRightTangentN: [number, number, number] = [
      Math.cos(da / 2),
      0,
      Math.sin(da / 2),
    ];
    for (let iy = 0; iy < 2; iy++) {
      const y0 = iy === 0 ? yFront : yMid;
      const y1 = iy === 0 ? yMid : yBack;
      for (let iz = 0; iz < 2; iz++) {
        const z0 = zBase + (iz / 2) * (lugCz - zBase);
        const z1 = zBase + ((iz + 1) / 2) * (lugCz - zBase);
        // Left vertical side (x = lugCx - R)
        faces.push({
          points: [
            [lugCx - R, y1, z0],
            [lugCx - R, y0, z0],
            [lugCx - R, y0, z1],
            [lugCx - R, y1, z1],
          ],
          normal: [-1, 0, 0],
          shade: '#93c5fd',
          drawEdges: [iz === 0, iy === 0, false, iy === 1],
          adjNormals: [null, null, iz === 1 ? archLeftTangentN : null, null],
        });
        // Right vertical side (x = lugCx + R)
        faces.push({
          points: [
            [lugCx + R, y0, z0],
            [lugCx + R, y1, z0],
            [lugCx + R, y1, z1],
            [lugCx + R, y0, z1],
          ],
          normal: [1, 0, 0],
          shade: '#60a5fa',
          drawEdges: [iz === 0, iy === 1, false, iy === 0],
          adjNormals: [null, null, iz === 1 ? archRightTangentN : null, null],
        });
      }
    }

    return faces;
  }

  // 3. kind === 'slotted-cylinder':
  // Upright cylinder R=2, z=-2..+2; top U-slot x∈[-0.8,+0.8], z∈[+0.8,+2];
  // horizontal radial circular through-hole along Y at (x=0, z=-0.6), r=0.7.
  const R = 2.0;
  const zBot = 0 - cz; // -2.0
  const zSlot = 2.8 - cz; // +0.8
  const zTop = 4 - cz; // +2.0
  const slotHalfX = 0.8;
  const chordY = Math.sqrt(R * R - slotHalfX * slotHalfX); // 1.83303
  const theta0 = Math.acos(slotHalfX / R); // ~1.15928 rad (66.42°)
  const zHole = 1.4 - cz; // -0.6
  const rHole = 0.7;

  const yCylFront = (x: number) => -Math.sqrt(Math.max(0, R * R - x * x));
  const yCylBack = (x: number) => Math.sqrt(Math.max(0, R * R - x * x));

  // Helper to build exact cylindrical ear (right ear θ∈[-θ0,+θ0], left ear θ∈[π-θ0,π+θ0])
  const addEar = (startTheta: number, endTheta: number, isRightEar: boolean) => {
    const earSegs = 10;
    const earDa = (endTheta - startTheta) / earSegs;
    const slotX = isRightEar ? slotHalfX : -slotHalfX;

    for (let i = 0; i < earSegs; i++) {
      const a0 = startTheta + i * earDa;
      const a1 = startTheta + (i + 1) * earDa;
      const am = (a0 + a1) / 2;
      const nx = Math.cos(am);
      const ny = Math.sin(am);
      const x0 = R * Math.cos(a0);
      const y0 = R * Math.sin(a0);
      const x1 = R * Math.cos(a1);
      const y1 = R * Math.sin(a1);

      const prevN: [number, number, number] = [Math.cos(a0 - earDa / 2), Math.sin(a0 - earDa / 2), 0];
      const nextN: [number, number, number] = [Math.cos(a1 + earDa / 2), Math.sin(a1 + earDa / 2), 0];

      // Lower ear wall (zBot..zSlot): seamlessly joins front/back middle pierced walls at a=startTheta/endTheta
      const lowerBands = 2;
      for (let b = 0; b < lowerBands; b++) {
        const zb0 = zBot + (b / lowerBands) * (zSlot - zBot);
        const zb1 = zBot + ((b + 1) / lowerBands) * (zSlot - zBot);
        faces.push({
          points: [
            [x0, y0, zb0],
            [x1, y1, zb0],
            [x1, y1, zb1],
            [x0, y0, zb1],
          ],
          normal: [nx, ny, 0],
          shade: shadeCircularNormal(nx, ny, 0),
          drawEdges: [b === 0, false, false, false],
          adjNormals: [null, nextN, null, prevN],
        });
      }

      // Upper ear wall (zSlot..zTop): sharp vertical slot corners at i=0 and i=earSegs-1
      faces.push({
        points: [
          [x0, y0, zSlot],
          [x1, y1, zSlot],
          [x1, y1, zTop],
          [x0, y0, zTop],
        ],
        normal: [nx, ny, 0],
        shade: shadeCircularNormal(nx, ny, 0),
        drawEdges: [false, i === earSegs - 1, true, i === 0],
        adjNormals: [null, i === earSegs - 1 ? null : nextN, null, i === 0 ? null : prevN],
      });

      // Top ear cap (z = zTop), exact chord segment bounded by x = slotX
      faces.push({
        points: [
          [slotX, y0, zTop],
          [x0, y0, zTop],
          [x1, y1, zTop],
          [slotX, y1, zTop],
        ],
        normal: [0, 0, 1],
        shade: '#eff6ff',
        drawEdges: [false, true, false, true],
      });

      // Bottom disk wedge (z = zBot)
      faces.push({
        points: [
          [0, 0, zBot],
          [x1, y1, zBot],
          [x0, y0, zBot],
        ],
        normal: [0, 0, -1],
        shade: '#cbd5e1',
        drawEdges: [false, true, false],
      });
    }
  };

  addEar(-theta0, theta0, true);
  addEar(Math.PI - theta0, Math.PI + theta0, false);

  // Middle bottom wedges (front & back angular gaps between ears)
  const addMidBottom = (startTheta: number, endTheta: number) => {
    const segs = 8;
    const step = (endTheta - startTheta) / segs;
    for (let i = 0; i < segs; i++) {
      const a0 = startTheta + i * step;
      const a1 = startTheta + (i + 1) * step;
      faces.push({
        points: [
          [0, 0, zBot],
          [R * Math.cos(a1), R * Math.sin(a1), zBot],
          [R * Math.cos(a0), R * Math.sin(a0), zBot],
        ],
        normal: [0, 0, -1],
        shade: '#cbd5e1',
        drawEdges: [false, true, false],
      });
    }
  };
  addMidBottom(theta0, Math.PI - theta0);
  addMidBottom(Math.PI + theta0, Math.PI * 2 - theta0);

  // Front & back pierced middle cylinder walls (x ∈ [-0.8, +0.8], z ∈ [zBot, zSlot])
  // Parameterized around hole center (0, zHole) with exact corner angles included
  const patchCornerAngles = [
    Math.atan2(zSlot - zHole, slotHalfX),
    Math.atan2(zSlot - zHole, -slotHalfX),
    Math.atan2(zBot - zHole, -slotHalfX),
    Math.atan2(zBot - zHole, slotHalfX),
  ].map((a) => (a < 0 ? a + Math.PI * 2 : a));

  const patchAngleSet: number[] = [...patchCornerAngles];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    if (!patchAngleSet.some((ca) => Math.abs(ca - a) < 0.015 || Math.abs(ca - a - Math.PI * 2) < 0.015)) {
      patchAngleSet.push(a);
    }
  }
  patchAngleSet.sort((a, b) => a - b);

  const outerPatchRectAt = (angleRad: number): [number, number] => {
    const ca = Math.cos(angleRad);
    const sa = Math.sin(angleRad);
    const tX = Math.abs(ca) > 1e-6 ? slotHalfX / Math.abs(ca) : 999;
    const tZ =
      sa > 1e-6 ? (zSlot - zHole) / sa : sa < -1e-6 ? (zBot - zHole) / sa : 999;
    const t = Math.min(tX, tZ);
    return [t * ca, zHole + t * sa];
  };

  const pLen = patchAngleSet.length;
  for (let i = 0; i < pLen; i++) {
    const a0 = patchAngleSet[i];
    const a1 = i === pLen - 1 ? patchAngleSet[0] + Math.PI * 2 : patchAngleSet[i + 1];
    const am = (a0 + a1) / 2;

    const ix0 = rHole * Math.cos(a0);
    const iz0 = zHole + rHole * Math.sin(a0);
    const ix1 = rHole * Math.cos(a1);
    const iz1 = zHole + rHole * Math.sin(a1);

    const [ox0, oz0] = outerPatchRectAt(a0);
    const [ox1, oz1] = outerPatchRectAt(a1);
    const mx = (ix0 + ix1 + ox0 + ox1) / 4;

    const onTopSlotEdge = Math.abs(oz0 - zSlot) < 1e-3 && Math.abs(oz1 - zSlot) < 1e-3;
    const onBottomRim = Math.abs(oz0 - zBot) < 1e-3 && Math.abs(oz1 - zBot) < 1e-3;
    const onRightSeam = Math.abs(ox0 - slotHalfX) < 1e-3 && Math.abs(ox1 - slotHalfX) < 1e-3;
    const onLeftSeam = Math.abs(ox0 + slotHalfX) < 1e-3 && Math.abs(ox1 + slotHalfX) < 1e-3;

    // Helper for radial midpoint x of patch wedge j
    const wedgeMidX = (ang0: number, ang1: number) => {
      const [px0] = outerPatchRectAt(ang0);
      const [px1] = outerPatchRectAt(ang1);
      return (rHole * Math.cos(ang0) + rHole * Math.cos(ang1) + px0 + px1) / 4;
    };
    const prevAng = i === 0 ? patchAngleSet[pLen - 1] - Math.PI * 2 : patchAngleSet[i - 1];
    const nextAng =
      i === pLen - 1
        ? patchAngleSet[1] + Math.PI * 2
        : i + 2 < pLen
          ? patchAngleSet[i + 2]
          : patchAngleSet[0] + Math.PI * 2;
    const prevMx = wedgeMidX(prevAng, a0);
    const nextMx = wedgeMidX(a1, nextAng);

    // Front pierced patch (y < 0): edges are e0(a1 radial), e1(outer), e2(a0 radial), e3(inner hole rim)
    const fNy = yCylFront(mx) / R;
    const fNx = mx / R;
    const fAdjRight: [number, number, number] = [0.46, -0.888, 0];
    const fAdjLeft: [number, number, number] = [-0.46, -0.888, 0];
    const fAdjPrev: [number, number, number] = [prevMx / R, yCylFront(prevMx) / R, 0];
    const fAdjNext: [number, number, number] = [nextMx / R, yCylFront(nextMx) / R, 0];
    faces.push({
      points: [
        [ix1, yCylFront(ix1), iz1],
        [ox1, yCylFront(ox1), oz1],
        [ox0, yCylFront(ox0), oz0],
        [ix0, yCylFront(ix0), iz0],
      ],
      normal: [fNx, fNy, 0],
      shade: shadeCircularNormal(fNx, fNy, 0),
      drawEdges: [false, onTopSlotEdge || onBottomRim, false, true],
      adjNormals: [
        fAdjNext,
        onRightSeam ? fAdjRight : onLeftSeam ? fAdjLeft : null,
        fAdjPrev,
        null,
      ],
    });

    // Back pierced patch (y > 0): edges are e0(a0 radial), e1(outer), e2(a1 radial), e3(inner hole rim)
    const bNy = yCylBack(mx) / R;
    const bNx = mx / R;
    const bAdjRight: [number, number, number] = [0.46, 0.888, 0];
    const bAdjLeft: [number, number, number] = [-0.46, 0.888, 0];
    const bAdjPrev: [number, number, number] = [prevMx / R, yCylBack(prevMx) / R, 0];
    const bAdjNext: [number, number, number] = [nextMx / R, yCylBack(nextMx) / R, 0];
    faces.push({
      points: [
        [ix0, yCylBack(ix0), iz0],
        [ox0, yCylBack(ox0), oz0],
        [ox1, yCylBack(ox1), oz1],
        [ix1, yCylBack(ix1), iz1],
      ],
      normal: [bNx, bNy, 0],
      shade: shadeCircularNormal(bNx, bNy, 0),
      drawEdges: [false, onTopSlotEdge || onBottomRim, false, true],
      adjNormals: [
        bAdjPrev,
        onRightSeam ? bAdjRight : onLeftSeam ? bAdjLeft : null,
        bAdjNext,
        null,
      ],
    });

    // Inner horizontal cylindrical bore wall piercing straight through from front to back (4 Y-slices)
    const inNx = -Math.cos(am);
    const inNz = -Math.sin(am);
    const prevA = i === 0 ? patchAngleSet[pLen - 1] - Math.PI * 2 : patchAngleSet[i - 1];
    const nextA =
      i === pLen - 1
        ? patchAngleSet[1] + Math.PI * 2
        : i + 2 < pLen
          ? patchAngleSet[i + 2]
          : patchAngleSet[0] + Math.PI * 2;
    const prevInN: [number, number, number] = [-Math.cos((prevA + a0) / 2), 0, -Math.sin((prevA + a0) / 2)];
    const nextInN: [number, number, number] = [-Math.cos((a1 + nextA) / 2), 0, -Math.sin((a1 + nextA) / 2)];

    const boreSlices = 4;
    const yf0 = yCylFront(ix0);
    const yb0 = yCylBack(ix0);
    const yf1 = yCylFront(ix1);
    const yb1 = yCylBack(ix1);
    for (let s = 0; s < boreSlices; s++) {
      const t0 = s / boreSlices;
      const t1 = (s + 1) / boreSlices;
      const y0a = yf0 + t0 * (yb0 - yf0);
      const y0b = yf0 + t1 * (yb0 - yf0);
      const y1a = yf1 + t0 * (yb1 - yf1);
      const y1b = yf1 + t1 * (yb1 - yf1);
      faces.push({
        points: [
          [ix1, y1a, iz1],
          [ix0, y0a, iz0],
          [ix0, y0b, iz0],
          [ix1, y1b, iz1],
        ],
        normal: [inNx, 0, inNz],
        shade: shadeCircularNormal(inNx, 0, inNz, true),
        drawEdges: [s === 0, false, s === boreSlices - 1, false],
        adjNormals: [null, prevInN, null, nextInN],
        isInnerHole: true,
      });
    }
  }

  // Slot floor (z = zSlot): curved front/back boundary y = ±sqrt(R^2 - x^2) sharing exact top-edge x vertices
  const rawSlotXs = patchAngleSet
    .filter((a) => a >= patchCornerAngles[0] - 1e-6 && a <= patchCornerAngles[1] + 1e-6)
    .map((a) => outerPatchRectAt(a)[0])
    .sort((a, b) => a - b);
  const slotXs: number[] = [];
  for (const sx of rawSlotXs) {
    if (slotXs.length === 0 || Math.abs(sx - slotXs[slotXs.length - 1]) > 1e-4) {
      slotXs.push(sx);
    }
  }
  const slotNy = 6;
  for (let ix = 0; ix < slotXs.length - 1; ix++) {
    const x0 = slotXs[ix];
    const x1 = slotXs[ix + 1];
    const yf0 = yCylFront(x0);
    const yb0 = yCylBack(x0);
    const yf1 = yCylFront(x1);
    const yb1 = yCylBack(x1);
    for (let iy = 0; iy < slotNy; iy++) {
      const t0 = iy / slotNy;
      const t1 = (iy + 1) / slotNy;
      const y00 = yf0 + t0 * (yb0 - yf0);
      const y01 = yf0 + t1 * (yb0 - yf0);
      const y10 = yf1 + t0 * (yb1 - yf1);
      const y11 = yf1 + t1 * (yb1 - yf1);
      faces.push({
        points: [
          [x0, y00, zSlot],
          [x1, y10, zSlot],
          [x1, y11, zSlot],
          [x0, y01, zSlot],
        ],
        normal: [0, 0, 1],
        shade: '#eff6ff',
        drawEdges: [iy === 0, ix === slotXs.length - 2, iy === slotNy - 1, ix === 0],
      });
    }
  }

  for (let iy = 0; iy < 4; iy++) {
    const y0 = -chordY + (iy / 4) * (2 * chordY);
    const y1 = -chordY + ((iy + 1) / 4) * (2 * chordY);
    for (let iz = 0; iz < 2; iz++) {
      const z0 = zSlot + (iz / 2) * (zTop - zSlot);
      const z1 = zSlot + ((iz + 1) / 2) * (zTop - zSlot);
      // Slot left wall (x = -slotHalfX, facing +X)
      faces.push({
        points: [
          [-slotHalfX, y0, z0],
          [-slotHalfX, y1, z0],
          [-slotHalfX, y1, z1],
          [-slotHalfX, y0, z1],
        ],
        normal: [1, 0, 0],
        shade: '#93c5fd',
        drawEdges: [iz === 0, iy === 3, iz === 1, iy === 0],
      });
      // Slot right wall (x = +slotHalfX, facing -X)
      faces.push({
        points: [
          [slotHalfX, y1, z0],
          [slotHalfX, y0, z0],
          [slotHalfX, y0, z1],
          [slotHalfX, y1, z1],
        ],
        normal: [-1, 0, 0],
        shade: '#bfdbfe',
        drawEdges: [iz === 0, iy === 0, iz === 1, iy === 3],
      });
    }
  }

  return faces;
}

export function buildFacesFromBoxes3D(
  boxes: Box3D[],
  bounds: { x: number; y: number; z: number }
): Face3D[] {
  const { x: maxX, y: maxY, z: maxZ } = bounds;
  const cx = maxX / 2;
  const cy = maxY / 2;
  const cz = maxZ / 2;

  const grid: boolean[][][] = Array.from({ length: maxX }, () =>
    Array.from({ length: maxY }, () => Array.from({ length: maxZ }, () => false))
  );
  for (const b of boxes) {
    for (let ix = b.x; ix < b.x + b.dx; ix++) {
      for (let iy = b.y; iy < b.y + b.dy; iy++) {
        for (let iz = b.z; iz < b.z + b.dz; iz++) {
          if (ix >= 0 && ix < maxX && iy >= 0 && iy < maxY && iz >= 0 && iz < maxZ) {
            grid[ix][iy][iz] = true;
          }
        }
      }
    }
  }

  const filled = (x: number, y: number, z: number) =>
    x >= 0 && x < maxX && y >= 0 && y < maxY && z >= 0 && z < maxZ && grid[x][y][z];

  const hasSameExposedFace = (
    nx: number,
    ny: number,
    nz: number,
    dx: number,
    dy: number,
    dz: number
  ) => filled(nx, ny, nz) && !filled(nx + dx, ny + dy, nz + dz);

  const faces: Face3D[] = [];

  for (let ix = 0; ix < maxX; ix++) {
    for (let iy = 0; iy < maxY; iy++) {
      for (let iz = 0; iz < maxZ; iz++) {
        if (!filled(ix, iy, iz)) continue;
        const x0 = ix - cx;
        const x1 = ix + 1 - cx;
        const y0 = iy - cy;
        const y1 = iy + 1 - cy;
        const z0 = iz - cz;
        const z1 = iz + 1 - cz;

        if (!filled(ix, iy - 1, iz)) {
          faces.push({
            points: [
              [x0, y0, z0],
              [x1, y0, z0],
              [x1, y0, z1],
              [x0, y0, z1],
            ],
            normal: [0, -1, 0],
            shade: '#dbeafe',
            drawEdges: [
              !hasSameExposedFace(ix, iy, iz - 1, 0, -1, 0),
              !hasSameExposedFace(ix + 1, iy, iz, 0, -1, 0),
              !hasSameExposedFace(ix, iy, iz + 1, 0, -1, 0),
              !hasSameExposedFace(ix - 1, iy, iz, 0, -1, 0),
            ],
          });
        }
        if (!filled(ix, iy + 1, iz)) {
          faces.push({
            points: [
              [x1, y1, z0],
              [x0, y1, z0],
              [x0, y1, z1],
              [x1, y1, z1],
            ],
            normal: [0, 1, 0],
            shade: '#bfdbfe',
            drawEdges: [
              !hasSameExposedFace(ix, iy, iz - 1, 0, 1, 0),
              !hasSameExposedFace(ix - 1, iy, iz, 0, 1, 0),
              !hasSameExposedFace(ix, iy, iz + 1, 0, 1, 0),
              !hasSameExposedFace(ix + 1, iy, iz, 0, 1, 0),
            ],
          });
        }
        if (!filled(ix - 1, iy, iz)) {
          faces.push({
            points: [
              [x0, y1, z0],
              [x0, y0, z0],
              [x0, y0, z1],
              [x0, y1, z1],
            ],
            normal: [-1, 0, 0],
            shade: '#93c5fd',
            drawEdges: [
              !hasSameExposedFace(ix, iy, iz - 1, -1, 0, 0),
              !hasSameExposedFace(ix, iy - 1, iz, -1, 0, 0),
              !hasSameExposedFace(ix, iy, iz + 1, -1, 0, 0),
              !hasSameExposedFace(ix, iy + 1, iz, -1, 0, 0),
            ],
          });
        }
        if (!filled(ix + 1, iy, iz)) {
          faces.push({
            points: [
              [x1, y0, z0],
              [x1, y1, z0],
              [x1, y1, z1],
              [x1, y0, z1],
            ],
            normal: [1, 0, 0],
            shade: '#60a5fa',
            drawEdges: [
              !hasSameExposedFace(ix, iy, iz - 1, 1, 0, 0),
              !hasSameExposedFace(ix, iy + 1, iz, 1, 0, 0),
              !hasSameExposedFace(ix, iy, iz + 1, 1, 0, 0),
              !hasSameExposedFace(ix, iy - 1, iz, 1, 0, 0),
            ],
          });
        }
        if (!filled(ix, iy, iz + 1)) {
          faces.push({
            points: [
              [x0, y0, z1],
              [x1, y0, z1],
              [x1, y1, z1],
              [x0, y1, z1],
            ],
            normal: [0, 0, 1],
            shade: '#eff6ff',
            drawEdges: [
              !hasSameExposedFace(ix, iy - 1, iz, 0, 0, 1),
              !hasSameExposedFace(ix + 1, iy, iz, 0, 0, 1),
              !hasSameExposedFace(ix, iy + 1, iz, 0, 0, 1),
              !hasSameExposedFace(ix - 1, iy, iz, 0, 0, 1),
            ],
          });
        }
        if (!filled(ix, iy, iz - 1)) {
          faces.push({
            points: [
              [x0, y1, z0],
              [x1, y1, z0],
              [x1, y0, z0],
              [x0, y0, z0],
            ],
            normal: [0, 0, -1],
            shade: '#cbd5e1',
            drawEdges: [
              !hasSameExposedFace(ix, iy + 1, iz, 0, 0, -1),
              !hasSameExposedFace(ix + 1, iy, iz, 0, 0, -1),
              !hasSameExposedFace(ix, iy - 1, iz, 0, 0, -1),
              !hasSameExposedFace(ix - 1, iy, iz, 0, 0, -1),
            ],
          });
        }
      }
    }
  }
  return faces;
}

export function buildSolid3DFaces(preset: SolidPreset): Face3D[] {
  return preset.circularKind
    ? buildCircularFaces3D(preset.circularKind, preset.bounds)
    : buildFacesFromBoxes3D(preset.boxes, preset.bounds);
}

export function projectSolid3DFaces(
  preset: SolidPreset,
  yawDeg: number,
  pitchDeg: number
): ProjectedFace3D[] {
  const faces = buildSolid3DFaces(preset);
  const projected: ProjectedFace3D[] = [];

  for (const f of faces) {
    const normalDepth = projectPoint3D(
      f.normal[0],
      f.normal[1],
      f.normal[2],
      yawDeg,
      pitchDeg
    ).depth;
    // Backface culling: camera sits at -Y_cam looking toward +Y_cam, so visible faces have normalDepth < 0
    if (normalDepth >= -1e-4) continue;

    const pts = f.points.map(([x, y, z]) => projectPoint3D(x, y, z, yawDeg, pitchDeg));
    const avgDepth = pts.reduce((acc, p) => acc + p.depth, 0) / pts.length;
    const edgeStrokes = f.points.map((_, eIdx) => {
      if (f.drawEdges[eIdx]) return 'crease';
      const adjN = f.adjNormals?.[eIdx];
      if (!adjN) return null;
      const adjDepth = projectPoint3D(adjN[0], adjN[1], adjN[2], yawDeg, pitchDeg).depth;
      if (adjDepth >= -1e-4) {
        return f.isInnerHole ? 'inner-silhouette' : 'silhouette';
      }
      return null;
    });

    projected.push({ pts, avgDepth, shade: f.shade, edgeStrokes });
  }

  return projected.sort((a, b) => b.avgDepth - a.avgDepth);
}

// ============================================================================
// 2. Mechanical Structure Force Analysis (结构受力分析)
// ============================================================================

export type ForceType = '受拉' | '受压' | '受弯曲' | '受剪切' | '受扭转';

export interface MemberForceResult {
  id: string;
  label: string;
  forceType: ForceType;
  magnitudePercent: number;
  explanation: string;
}

export function evaluateMechanismForces(
  mechanismId: 'clamp' | 'cantilever' | 'pin-joint' | 'torsion-shaft',
  appliedForceN: number // can be positive or negative direction
): MemberForceResult[] {
  const absRatio = Math.min(100, Math.round((Math.abs(appliedForceN) / 100) * 100));
  const isPositive = appliedForceN >= 0;

  if (mechanismId === 'clamp') {
    return [
      {
        id: 'handle',
        label: '手柄杆',
        forceType: '受弯曲',
        magnitudePercent: absRatio,
        explanation: isPositive
          ? '向下按压手柄末端，杆件产生弯曲力矩，主要受弯曲。'
          : '向上拉起手柄释放工件，杆件同样产生反向弯矩，主要受弯曲。',
      },
      {
        id: 'link',
        label: '中间连杆 (二力杆)',
        forceType: isPositive ? '受压' : '受拉',
        magnitudePercent: absRatio,
        explanation: isPositive
          ? '两端铰接且中间无外力，为典型二力杆。压紧工件时受到两端向内的挤压力，主要受压。'
          : '向上提拉释放时，连杆两端被向外拉扯，由受压转为主要受拉。',
      },
      {
        id: 'pin',
        label: '铰接销轴',
        forceType: '受剪切',
        magnitudePercent: Math.round(absRatio * 0.85),
        explanation: '连接件在销轴截面两侧施加大小相等、方向相反的错动作用力，销轴主要受剪切。',
      },
    ];
  }

  if (mechanismId === 'cantilever') {
    return [
      {
        id: 'beam',
        label: '水平横梁',
        forceType: '受弯曲',
        magnitudePercent: absRatio,
        explanation: '悬挂重物在横梁末端施加垂直载荷，横梁整体产生弯曲变形，主要受弯曲（同时在支撑点附近受压）。',
      },
      {
        id: 'tie-rod',
        label: '上部斜拉杆',
        forceType: isPositive ? '受拉' : '受压',
        magnitudePercent: absRatio,
        explanation: isPositive
          ? '重物向下拉动横梁时，上部斜拉杆拉住横梁防止下垂，主要受拉。'
          : '若末端受到向上顶推力，上部斜杆转为主要受压。',
      },
      {
        id: 'wall-bolt',
        label: '墙面膨胀螺栓',
        forceType: '受剪切',
        magnitudePercent: Math.round(absRatio * 0.75),
        explanation: '支架贴紧墙面承受垂直向下的重力趋势，螺栓横截面主要受剪切（上部螺栓兼受拉）。',
      },
    ];
  }

  if (mechanismId === 'pin-joint') {
    return [
      {
        id: 'plate-left',
        label: '左侧拉板',
        forceType: isPositive ? '受拉' : '受压',
        magnitudePercent: absRatio,
        explanation: isPositive ? '左右反向拉扯，板件沿轴线被拉长，主要受拉。' : '左右相向挤压，板件主要受压。',
      },
      {
        id: 'rivet',
        label: '连接铆钉 / 销轴',
        forceType: '受剪切',
        magnitudePercent: absRatio,
        explanation: '上下两块金属板沿接触面产生相对错动趋势，销轴横截面受到典型剪切力。',
      },
    ];
  }

  // torsion-shaft
  return [
    {
      id: 'shaft',
      label: '传动主轴',
      forceType: '受扭转',
      magnitudePercent: absRatio,
      explanation: '手轮施加旋转力偶矩而末端负载存在阻力矩，主轴绕轴线发生相对扭转变形，主要受扭转。',
    },
    {
      id: 'spoke',
      label: '手轮轮辐',
      forceType: '受弯曲',
      magnitudePercent: Math.round(absRatio * 0.7),
      explanation: '人手切向推动轮缘时，轮辐将力矩传递至中心轴，轮辐自身主要受弯曲。',
    },
  ];
}

// ============================================================================
// 3. Control System Simulator (闭环 vs 开环控制系统)
// ============================================================================

export interface ControlStepState {
  currentValue: number;
  targetValue: number;
  error: number;
  actuatorPower: number; // 0..100%
  isHeating: boolean;
}

export function stepControlSystem(params: {
  mode: 'closed-loop' | 'open-loop';
  currentValue: number;
  targetValue: number;
  disturbance: number; // e.g., -12 (cold water added) or 0
  ambientValue?: number;
}): ControlStepState {
  const ambient = params.ambientValue ?? 20;
  const naturalCooling = (params.currentValue - ambient) * 0.06;

  if (params.mode === 'closed-loop') {
    const error = params.targetValue - params.currentValue;
    // Proportional feedback controller
    const actuatorPower = Math.max(0, Math.min(100, error * 4.5 + 12));
    const heatGain = actuatorPower * 0.14;
    const nextValue = Math.max(
      10,
      Math.min(100, params.currentValue + heatGain - naturalCooling + params.disturbance)
    );
    return {
      currentValue: Number(nextValue.toFixed(1)),
      targetValue: params.targetValue,
      error: Number((params.targetValue - nextValue).toFixed(1)),
      actuatorPower: Math.round(actuatorPower),
      isHeating: actuatorPower > 5,
    };
  }

  // Open-loop: fixed power calibrated only for nominal ambient without disturbance feedback
  const fixedPower = Math.max(0, Math.min(100, (params.targetValue - ambient) * 0.43));
  const heatGain = fixedPower * 0.14;
  const nextValue = Math.max(
    10,
    Math.min(100, params.currentValue + heatGain - naturalCooling + params.disturbance)
  );
  return {
    currentValue: Number(nextValue.toFixed(1)),
    targetValue: params.targetValue,
    error: Number((params.targetValue - nextValue).toFixed(1)),
    actuatorPower: Math.round(fixedPower),
    isHeating: fixedPower > 5,
  };
}

// ============================================================================
// 4. Transistor & Sensor Electronic Control Circuit (三极管与传感器仿真)
// ============================================================================

export type SensorType = 'photoresistor' | 'ntc-thermistor' | 'ptc-thermistor';
export type TransistorRegion = '截止' | '放大' | '饱和导通';

export interface TransistorCircuitState {
  sensorResistanceKOhm: number;
  baseVoltageV: number;
  baseCurrentMa: number;
  collectorCurrentMa: number;
  region: TransistorRegion;
  relayEnergized: boolean;
  loadActive: boolean;
  thresholdHint: string;
}

export type TransistorPolarity = 'NPN' | 'PNP';

export function solveTransistorCircuit(params: {
  vcc: number; // e.g., 6V
  sensorType: SensorType;
  envValue: number; // 0..100 (Lux% or Temp °C)
  rpKOhm: number; // 1..50 kΩ
  sensorOnUpperBranch: boolean;
  polarity?: TransistorPolarity;
}): TransistorCircuitState {
  const {
    vcc,
    sensorType,
    envValue,
    rpKOhm,
    sensorOnUpperBranch,
    polarity = 'NPN',
  } = params;
  const clampedEnv = Math.max(0, Math.min(100, envValue));

  // Realistic monotonic sensor resistance curves (in kΩ)
  let rSensor = 10;
  if (sensorType === 'photoresistor') {
    rSensor = Number((45 * Math.exp(-0.038 * clampedEnv) + 0.8).toFixed(2));
  } else if (sensorType === 'ntc-thermistor') {
    rSensor = Number((40 * Math.exp(-0.035 * clampedEnv) + 1.0).toFixed(2));
  } else {
    rSensor = Number((1.2 + Math.pow(clampedEnv / 100, 1.8) * 42).toFixed(2));
  }

  const rTop = sensorOnUpperBranch ? rSensor : rpKOhm;
  const rBottom = sensorOnUpperBranch ? rpKOhm : rSensor;

  // Open-circuit Thevenin divider voltage at Base
  const vThevenin = (vcc * rBottom) / (rTop + rBottom);
  const rThevenin = (rTop * rBottom) / (rTop + rBottom);

  const vbeOn = 0.68;
  const rbLimit = 1.0; // 1 kΩ base current limiting resistor
  const beta = 100;
  const icSatMa = 35;

  let baseVoltageV = vThevenin;
  let baseCurrentMa = 0;
  let collectorCurrentMa = 0;
  let region: TransistorRegion = '截止';

  if (polarity === 'NPN') {
    if (vThevenin < 0.55) {
      region = '截止';
      baseVoltageV = vThevenin;
    } else if (vThevenin < vbeOn) {
      region = '截止';
      baseVoltageV = vThevenin;
      baseCurrentMa = 0.02;
      collectorCurrentMa = 0.2;
    } else {
      baseVoltageV = vbeOn;
      baseCurrentMa = (vThevenin - vbeOn) / (rThevenin + rbLimit);
      const rawIc = baseCurrentMa * beta;
      if (rawIc >= icSatMa) {
        region = '饱和导通';
        collectorCurrentMa = icSatMa;
      } else {
        region = '放大';
        collectorCurrentMa = rawIc;
      }
    }
  } else {
    // PNP: Emitter connected to +Vcc; conducts when Veb = Vcc - Vb >= 0.68V (i.e. Vb <= Vcc - 0.68V)
    const vebOpen = vcc - vThevenin;
    if (vebOpen < 0.55) {
      region = '截止';
      baseVoltageV = vThevenin;
    } else if (vebOpen < vbeOn) {
      region = '截止';
      baseVoltageV = vThevenin;
      baseCurrentMa = 0.02;
      collectorCurrentMa = 0.2;
    } else {
      baseVoltageV = vcc - vbeOn;
      baseCurrentMa = (vebOpen - vbeOn) / (rThevenin + rbLimit);
      const rawIc = baseCurrentMa * beta;
      if (rawIc >= icSatMa) {
        region = '饱和导通';
        collectorCurrentMa = icSatMa;
      } else {
        region = '放大';
        collectorCurrentMa = rawIc;
      }
    }
  }

  const relayEnergized = region === '饱和导通' || collectorCurrentMa >= 22;

  const thresholdHint =
    polarity === 'NPN'
      ? sensorOnUpperBranch
        ? sensorType === 'ptc-thermistor'
          ? 'NPN 管高电位导通，传感器在上支路且为正系数：调大 Rp 会抬高 Vb，触发温度阈值升高。'
          : 'NPN 管高电位导通，传感器在上支路且为负系数：调大 Rp 会抬高 Vb，使电路在更低光照/更低温度下就能导通触发。'
        : sensorType === 'ptc-thermistor'
          ? 'NPN 管高电位导通，传感器在下支路且为正系数：调大 Rp 会降低 Vb，需要更高温度才导通。'
          : 'NPN 管高电位导通，传感器在下支路且为负系数（暗/低温触发）：调大 Rp 会降低 Vb，需要更暗/更冷才触发。'
      : sensorOnUpperBranch
        ? sensorType === 'ptc-thermistor'
          ? 'PNP 管低电位导通（Vb ≤ 5.3V），传感器在上支路且为正系数：温度越高 Rt 越大，Vb 越低越容易导通；调大 Rp 会抬高 Vb，需更高温度才触发。'
          : 'PNP 管低电位导通（Vb ≤ 5.3V），传感器在上支路且为负系数：光照越弱/温度越低 Rt 越大，Vb 越低越容易导通。'
        : sensorType === 'ptc-thermistor'
          ? 'PNP 管低电位导通（Vb ≤ 5.3V），传感器在下支路且为正系数：温度越低 Rt 越小，Vb 越低越容易导通。'
          : 'PNP 管低电位导通（Vb ≤ 5.3V），传感器在下支路且为负系数：光照越强/温度越高 Rt 越小，Vb 越低越容易导通。';

  return {
    sensorResistanceKOhm: rSensor,
    baseVoltageV: Number(baseVoltageV.toFixed(2)),
    baseCurrentMa: Number(baseCurrentMa.toFixed(2)),
    collectorCurrentMa: Number(collectorCurrentMa.toFixed(1)),
    region,
    relayEnergized,
    loadActive: relayEnergized,
    thresholdHint,
  };
}

// ============================================================================
// 4B. Diode Conduction, Zener & Diode-AND Clamping Engine (二极管专题)
// ============================================================================

export type DiodeKind = 'silicon' | 'led' | 'zener';

export interface DiodeCircuitResult {
  conducting: boolean;
  stateLabel: string;
  diodeDropV: number;
  resistorDropV: number;
  currentMa: number;
  outputNodeV: number;
  explanation: string;
}

export function solveDiodeCircuit(params: {
  kind: DiodeKind;
  sourceV: number; // 0..6V
  forwardBiased: boolean; // true = Anode to + (for silicon/LED), false = Reverse (Zener operates in reverse!)
  seriesResOhm?: number;
}): DiodeCircuitResult {
  const { kind, sourceV, forwardBiased, seriesResOhm = 330 } = params;
  const vin = Math.max(0, Math.min(9, sourceV));

  if (kind === 'zener') {
    const vz = 3.3;
    const vf = 0.7;
    if (!forwardBiased) {
      // Standard Zener regulation connection: Reverse biased (Cathode to +)
      if (vin < vz) {
        return {
          conducting: false,
          stateLabel: '反向截止（未达稳压值）',
          diodeDropV: Number(vin.toFixed(2)),
          resistorDropV: 0,
          currentMa: 0,
          outputNodeV: Number(vin.toFixed(2)),
          explanation: `稳压二极管反接但电源电压 (${vin.toFixed(1)}V) < 稳压值 Vz (3.3V)，尚未进入反向击穿区，输出电压随电源变化。`,
        };
      }
      const iMa = ((vin - vz) / seriesResOhm) * 1000;
      return {
        conducting: true,
        stateLabel: '反向击穿稳压导通',
        diodeDropV: vz,
        resistorDropV: Number((vin - vz).toFixed(2)),
        currentMa: Number(iMa.toFixed(1)),
        outputNodeV: vz,
        explanation: `稳压管工作在反向击穿区！无论输入电压升至 ${vin.toFixed(1)}V，两端电位被牢牢稳压钳位在 Vz = 3.3V，多余压降由限流电阻承担。`,
      };
    } else {
      // Forward biased Zener behaves like an ordinary silicon diode (~0.7V)
      if (vin < vf) {
        return {
          conducting: false,
          stateLabel: '正向未导通（死区）',
          diodeDropV: Number(vin.toFixed(2)),
          resistorDropV: 0,
          currentMa: 0,
          outputNodeV: Number(vin.toFixed(2)),
          explanation: `稳压管被误接为正向偏置且电压低于 0.7V，不导通。注意：稳压管正常稳压必须“反向接入”！`,
        };
      }
      const iMa = ((vin - vf) / seriesResOhm) * 1000;
      return {
        conducting: true,
        stateLabel: '正向导通（当作普通硅管，失去稳压功能）',
        diodeDropV: vf,
        resistorDropV: Number((vin - vf).toFixed(2)),
        currentMa: Number(iMa.toFixed(1)),
        outputNodeV: vf,
        explanation: `注意选考易错点：稳压管正向接入时等同于普通硅二极管，压降仅为 0.7V，无法实现 3.3V 稳压！`,
      };
    }
  }

  const vf = kind === 'led' ? 2.0 : 0.7;
  const name = kind === 'led' ? '发光二极管 (LED)' : '普通硅二极管';

  if (!forwardBiased) {
    return {
      conducting: false,
      stateLabel: '反向截止（单向阻断）',
      diodeDropV: Number(vin.toFixed(2)),
      resistorDropV: 0,
      currentMa: 0,
      outputNodeV: Number(vin.toFixed(2)),
      explanation: `${name}阴极接高电位、阳极接低电位，处于反向偏置，内阻极大近似断路（I = 0 mA），体现单向导电性。`,
    };
  }

  if (vin < vf) {
    return {
      conducting: false,
      stateLabel: `正向死区（未达导通门槛 ${vf}V）`,
      diodeDropV: Number(vin.toFixed(2)),
      resistorDropV: 0,
      currentMa: 0,
      outputNodeV: Number(vin.toFixed(2)),
      explanation: `虽然正向偏置，但电源电压 (${vin.toFixed(1)}V) 小于${name}的导通门槛电压 ${vf}V，几乎无电流通过。`,
    };
  }

  const iMa = ((vin - vf) / seriesResOhm) * 1000;
  return {
    conducting: true,
    stateLabel: kind === 'led' ? '正向导通发光' : '正向导通（压降钳位 0.7V）',
    diodeDropV: vf,
    resistorDropV: Number((vin - vf).toFixed(2)),
    currentMa: Number(iMa.toFixed(1)),
    outputNodeV: vf,
    explanation: `${name}正向导通！电流由阳极(A)流向阴极(K)，管压降恒定约 ${vf}V，串联电阻承担剩余 ${(vin - vf).toFixed(1)}V 压降起到限流保护作用。`,
  };
}

export interface DiodeClampResult {
  d1Conducting: boolean;
  d2Conducting: boolean;
  nodePV: number;
  logicLevel: '高电平 (1)' | '低电平 (0)';
  explanation: string;
}

// Classic Zhejiang Exam Diode "Wired-AND" Clamping Circuit:
// +6V -> Pull-up R -> Node P -> Cathode of D1 (to InA) and Cathode of D2 (to InB)
// Actually: Anode at P, Cathode at InA/InB -> if either InA or InB is LOW (0V), that diode conducts and pulls P down to ~0.7V (LOW)!
export function solveDiodeClampGate(inA: 0 | 1, inB: 0 | 1): DiodeClampResult {
  const d1Conducting = inA === 0;
  const d2Conducting = inB === 0;
  if (d1Conducting || d2Conducting) {
    const who =
      d1Conducting && d2Conducting
        ? 'D1 和 D2 同时正向导通'
        : d1Conducting
          ? 'D1 正向导通（D2 反向截止）'
          : 'D2 正向导通（D1 反向截止）';
    return {
      d1Conducting,
      d2Conducting,
      nodePV: 0.7,
      logicLevel: '低电平 (0)',
      explanation: `因为存在低电平 (0V) 输入，${who}，将公共点 P 的电位拉低并钳位在 0V + 0.7V = 0.7V，故 P 点判定为低电平 (0)！这就是“有 0 出 0”的二极管与门钳位原理。`,
    };
  }
  return {
    d1Conducting: false,
    d2Conducting: false,
    nodePV: 6.0,
    logicLevel: '高电平 (1)',
    explanation: `A、B 两端均为高电平 (+6V)，D1 与 D2 两端无正向压差均截止，无电流流过上拉电阻 R，P 点被上拉至电源电压 6.0V，判定为高电平 (1)！`,
  };
}

// ============================================================================
// 4C. Detailed NPN vs PNP Transistor Operating States Engine (三极管深度剖析)
// ============================================================================

export interface DetailedTransistorState {
  polarity: TransistorPolarity;
  vcc: number;
  vbV: number;
  veV: number;
  vcV: number;
  vbeOrVebV: number;
  vceOrVecV: number;
  ibMa: number;
  icMa: number;
  icSatMa: number;
  emitterJunction: '正偏' | '反偏';
  collectorJunction: '正偏' | '反偏';
  region: TransistorRegion;
  collectorLevel: '高电平 (1)' | '低电平 (0)' | '中间放大电位';
  switchEquiv: string;
  formulaSummary: string;
  examRule: string;
}

export function solveTransistorDetailed(params: {
  polarity: TransistorPolarity;
  vcc?: number;
  vinBaseV: number; // Base drive voltage 0..6V through Rb=10kΩ
  rcKOhm?: number; // Collector load resistor e.g. 0.5 kΩ (500 Ω)
}): DetailedTransistorState {
  const { polarity, vcc = 6, vinBaseV, rcKOhm = 0.5 } = params;
  const vin = Math.max(0, Math.min(vcc, vinBaseV));
  const rbKOhm = 10; // 10 kΩ base resistor
  const beta = 60;
  const vOn = 0.7;
  const vSat = 0.2;
  const icSatMa = (vcc - vSat) / rcKOhm; // e.g., 5.8V / 0.5kΩ = 11.6 mA

  if (polarity === 'NPN') {
    const veV = 0;
    if (vin < 0.55) {
      return {
        polarity,
        vcc,
        vbV: Number(vin.toFixed(2)),
        veV,
        vcV: vcc,
        vbeOrVebV: Number(vin.toFixed(2)),
        vceOrVecV: vcc,
        ibMa: 0,
        icMa: 0,
        icSatMa: Number(icSatMa.toFixed(1)),
        emitterJunction: '反偏',
        collectorJunction: '反偏',
        region: '截止',
        collectorLevel: '高电平 (1)',
        switchEquiv: 'C-E 间相当于「开关断开」',
        formulaSummary: `Vbe = ${vin.toFixed(2)}V < 0.7V → Ib = 0, Ic = 0, Vc = Vcc = ${vcc.toFixed(1)}V`,
        examRule: 'NPN 截止时：基极电位低，C-E 断开，集电极通过上拉电阻 Rc 呈现高电平 (+6V)。',
      };
    }

    const vbActual = vOn;
    const ibMa = Math.max(0, (vin - vOn) / rbKOhm);
    const rawIc = ibMa * beta;

    if (rawIc >= icSatMa) {
      return {
        polarity,
        vcc,
        vbV: vbActual,
        veV,
        vcV: vSat,
        vbeOrVebV: vOn,
        vceOrVecV: vSat,
        ibMa: Number(ibMa.toFixed(2)),
        icMa: Number(icSatMa.toFixed(1)),
        icSatMa: Number(icSatMa.toFixed(1)),
        emitterJunction: '正偏',
        collectorJunction: '正偏',
        region: '饱和导通',
        collectorLevel: '低电平 (0)',
        switchEquiv: 'C-E 间相当于「开关闭合」',
        formulaSummary: `β·Ib (${rawIc.toFixed(1)}mA) ≥ Ic(sat) → 饱和！Vce ≈ 0.2V, Vc = 0.2V`,
        examRule: 'NPN 饱和时：发射结与集电结均正偏（Vb > Vc > Ve），集电极被直接拉低至 0.2V（低电平），常作“非门/反相开关”使用！',
      };
    }

    const vcV = Math.max(vSat, vcc - rawIc * rcKOhm);
    return {
      polarity,
      vcc,
      vbV: vbActual,
      veV,
      vcV: Number(vcV.toFixed(2)),
      vbeOrVebV: vOn,
      vceOrVecV: Number(vcV.toFixed(2)),
      ibMa: Number(ibMa.toFixed(2)),
      icMa: Number(rawIc.toFixed(1)),
      icSatMa: Number(icSatMa.toFixed(1)),
      emitterJunction: '正偏',
      collectorJunction: '反偏',
      region: '放大',
      collectorLevel: '中间放大电位',
      switchEquiv: 'C-E 间相当于「受控可变电阻」',
      formulaSummary: `Ic = β·Ib = ${beta} × ${ibMa.toFixed(2)} = ${rawIc.toFixed(1)}mA，Vc = ${vcV.toFixed(2)}V`,
      examRule: 'NPN 放大时：发射结正偏、集电结反偏（Vc > Vb > Ve），Ic 与 Ib 成正比线性放大。',
    };
  }

  // PNP Transistor: Emitter at +Vcc, Collector through Rc to GND
  const veV = vcc;
  const vebDrive = vcc - vin;
  if (vebDrive < 0.55) {
    return {
      polarity,
      vcc,
      vbV: Number(vin.toFixed(2)),
      veV,
      vcV: 0,
      vbeOrVebV: Number(vebDrive.toFixed(2)),
      vceOrVecV: vcc,
      ibMa: 0,
      icMa: 0,
      icSatMa: Number(icSatMa.toFixed(1)),
      emitterJunction: '反偏',
      collectorJunction: '反偏',
      region: '截止',
      collectorLevel: '低电平 (0)',
      switchEquiv: 'E-C 间相当于「开关断开」',
      formulaSummary: `Veb = Ve - Vb = ${vebDrive.toFixed(2)}V < 0.7V → Ib = 0, Ic = 0, Vc = 0.0V`,
      examRule: 'PNP 截止时：基极电位接近电源 (+6V)，E-C 断开，集电极经下拉电阻 Rc 接地呈低电平 (0V)。',
    };
  }

  const vbActual = Number((vcc - vOn).toFixed(2));
  const ibMa = Math.max(0, (vebDrive - vOn) / rbKOhm);
  const rawIc = ibMa * beta;

  if (rawIc >= icSatMa) {
    const vcSat = Number((vcc - vSat).toFixed(2));
    return {
      polarity,
      vcc,
      vbV: vbActual,
      veV,
      vcV: vcSat,
      vbeOrVebV: vOn,
      vceOrVecV: vSat,
      ibMa: Number(ibMa.toFixed(2)),
      icMa: Number(icSatMa.toFixed(1)),
      icSatMa: Number(icSatMa.toFixed(1)),
      emitterJunction: '正偏',
      collectorJunction: '正偏',
      region: '饱和导通',
      collectorLevel: '高电平 (1)',
      switchEquiv: 'E-C 间相当于「开关闭合」',
      formulaSummary: `β·Ib (${rawIc.toFixed(1)}mA) ≥ Ic(sat) → 饱和！Vec ≈ 0.2V, Vc = ${vcSat}V`,
      examRule: 'PNP 饱和时：低电位输入触发导通，发射结与集电结均正偏（Ve > Vc > Vb），集电极被拉高至 5.8V（高电平）！',
    };
  }

  const vcV = Math.min(vcc - vSat, rawIc * rcKOhm);
  return {
    polarity,
    vcc,
    vbV: vbActual,
    veV,
    vcV: Number(vcV.toFixed(2)),
    vbeOrVebV: vOn,
    vceOrVecV: Number((vcc - vcV).toFixed(2)),
    ibMa: Number(ibMa.toFixed(2)),
    icMa: Number(rawIc.toFixed(1)),
    icSatMa: Number(icSatMa.toFixed(1)),
    emitterJunction: '正偏',
    collectorJunction: '反偏',
    region: '放大',
    collectorLevel: '中间放大电位',
    switchEquiv: 'E-C 间相当于「受控可变电阻」',
    formulaSummary: `Ic = β·Ib = ${rawIc.toFixed(1)}mA，Vc = Ic·Rc = ${vcV.toFixed(2)}V`,
    examRule: 'PNP 放大时：发射结正偏、集电结反偏（Ve > Vb > Vc），电流由发射极 E 流入、从基极 B 和集电极 C 流出。',
  };
}

// ============================================================================
// 4D. Complex Multi-Stage Circuit High/Low Level Probe Analyzer (复杂电路高低电平推理)
// ============================================================================

export type ComplexCircuitPresetId = 'cascade-npn-pnp' | 'diode-clamp-npn';

export interface ProbeNodeInfo {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  name: string;
  voltageV: number;
  level: '高电平 (1)' | '低电平 (0)';
  reason: string;
}

export interface CurrentPathInfo {
  id: string;
  label: string;
  route: string;
  active: boolean;
  currentDesc: string;
  reason: string;
}

export interface ComplexCircuitAnalysis {
  presetId: ComplexCircuitPresetId;
  nodes: ProbeNodeInfo[];
  currentPaths: CurrentPathInfo[];
  v1State: string;
  v2State: string;
  loadOn: boolean;
  summary: string;
}

export function solveComplexLevelChain(params: {
  presetId: ComplexCircuitPresetId;
  sensorHigh: boolean; // For cascade: High temp (NTC small R -> high V_A); for diode-clamp: S1=1/0
  secondInputHigh: boolean; // For diode-clamp: S2=1/0; for cascade: override/enable switch
}): ComplexCircuitAnalysis {
  const { presetId, sensorHigh, secondInputHigh } = params;

  if (presetId === 'cascade-npn-pnp') {
    const va = sensorHigh ? 3.8 : 0.3;
    const levelA: '高电平 (1)' | '低电平 (0)' = sensorHigh ? '高电平 (1)' : '低电平 (0)';
    const v1Sat = sensorHigh;
    const vb = v1Sat ? 0.2 : 6.0;
    const levelB: '高电平 (1)' | '低电平 (0)' = v1Sat ? '低电平 (0)' : '高电平 (1)';

    const diodeClampLow = !secondInputHigh;
    const v2Sat = v1Sat || diodeClampLow;
    const vcDrive = v1Sat ? 0.2 : diodeClampLow ? 0.7 : 6.0;
    const levelC: '高电平 (1)' | '低电平 (0)' = v2Sat ? '低电平 (0)' : '高电平 (1)';

    const vd = v2Sat ? 5.8 : 0.0;
    const levelD: '高电平 (1)' | '低电平 (0)' = v2Sat ? '高电平 (1)' : '低电平 (0)';

    const ve = v2Sat ? 2.0 : 0.0;
    const levelE: '高电平 (1)' | '低电平 (0)' = v2Sat ? '高电平 (1)' : '低电平 (0)';

    const currentPaths: CurrentPathInfo[] = [
      {
        id: 'div',
        label: '① 传感分压支路',
        route: '+6V → Rt → A点 → Rp → GND',
        active: true,
        currentDesc: sensorHigh ? '有较大分压电流（Rt 变小）' : '仅有微弱分压电流（Rt 很大）',
        reason: '电源正极到地始终构成电阻分压回路，改变 Rt 阻值会直接改变流过 Rp 的电流和 A 点电压。',
      },
      {
        id: 'ib1',
        label: '② V1 基极驱动电流 Ib1',
        route: 'A点 → V1(B极 → E极) → GND',
        active: v1Sat,
        currentDesc: v1Sat ? '导通流入 V1 基极' : 'I = 0（截止断路）',
        reason: v1Sat
          ? 'A 点高电位使 NPN 发射结正偏（Vb > Ve + 0.7V），电流从基极 B 流入、发射极 E 流出入地。'
          : 'A 点电位仅 0.3V < 0.7V，NPN 发射结未能导通，基极无电流。',
      },
      {
        id: 'ic1',
        label: '③ V1 集电极电流 Ic1',
        route: '+6V → Rc1 → B点 → V1(C极 → E极) → GND',
        active: v1Sat,
        currentDesc: v1Sat ? '饱和导通入地（拉低 B 点）' : 'I = 0（V1 截止）',
        reason: v1Sat
          ? 'V1 饱和后 C-E 相当于开关闭合，电流经 Rc1 直通 V1 入地，把 B 点电位拉低至 0.2V。'
          : 'V1 截止相当于开关断开，没有电流流过 Rc1，B 点保持 +6V。',
      },
      {
        id: 'id1',
        label: '④ 手动测试二极管电流 ID1',
        route: '+6V → Rc1/V2基极 → C点 → D1(A→K) → 接地',
        active: diodeClampLow && !v1Sat,
        currentDesc:
          diodeClampLow && !v1Sat
            ? '正向导通入地（钳位 C=0.7V）'
            : diodeClampLow && v1Sat
              ? 'B点仅 0.2V < 0.7V，D1 无需导通'
              : 'I = 0（开关断开）',
        reason:
          diodeClampLow && !v1Sat
            ? '手动键接地，D1 阳极接高电位、阴极接 0V 而正向导通，将 C 点拉低至 0.7V。'
            : '开关断开或 B 点已被 V1 拉低至 0.2V，不足以使 D1 正向导通。',
      },
      {
        id: 'ib2',
        label: '⑤ V2(PNP) 基极拉出电流 Ib2',
        route: '+6V → V2(E极 → B极) → C点 → (V1 或 D1) → GND',
        active: v2Sat,
        currentDesc: v2Sat ? '从 PNP 基极「流出」入地' : 'I = 0（PNP 截止）',
        reason: v2Sat
          ? '重点！PNP 管电流从发射极 E(+6V) 流入，再从基极 B「流出」经低电平通路（V1 或 D1）入地！'
          : 'C 点为 6.0V，与发射极 E(6.0V) 等电位，没有电势差就没有电流从 B 极流出。',
      },
      {
        id: 'ic2',
        label: '⑥ V2 集电极负载电流 Ic2',
        route: '+6V → V2(E极 → C极) → D点 → R限 → LED → GND',
        active: v2Sat,
        currentDesc: v2Sat ? '驱动 LED 发光（高亮）' : 'I = 0（灯灭）',
        reason: v2Sat
          ? 'V2 饱和导通后 E-C 导通，电流从 +6V 经 V2、限流电阻和 LED 流入 GND，点亮指示灯！'
          : 'V2 截止断路，后级负载回路无电流流过，LED 熄灭。',
      },
    ];

    return {
      presetId,
      v1State: v1Sat ? 'V1 (NPN)：饱和导通' : 'V1 (NPN)：截止',
      v2State: v2Sat ? 'V2 (PNP)：饱和导通' : 'V2 (PNP)：截止',
      loadOn: v2Sat,
      currentPaths,
      summary: v2Sat
        ? '最终输出 D 点为高电平 (5.8V)，报警指示灯亮起！注意：NPN 基极电流“流入”，PNP 基极电流“流出”入地。'
        : '最终输出 D 点为低电平 (0.0V)，报警指示灯熄灭。点击上方测试点或下方支路可逐一查看电流路径。',
      nodes: [
        {
          id: 'A',
          name: 'A 点（传感器分压输出）',
          voltageV: va,
          level: levelA,
          reason: sensorHigh
            ? '高温使上支路 NTC 阻值变小，下支路 Rp 分得较大电压，A 点升至 3.8V（高电平），满足 NPN 导通门槛。'
            : '低温使上支路 NTC 阻值很大，Rp 分压极小，A 点仅 0.3V（低电平），不足以让 V1 导通。',
        },
        {
          id: 'B',
          name: 'B 点（V1 NPN 集电极）',
          voltageV: vb,
          level: levelB,
          reason: v1Sat
            ? 'V1 (NPN) 饱和导通，C-E 近似短路接地，把 B 点电位拉低至 Vce ≈ 0.2V（低电平）！'
            : 'V1 (NPN) 截止断路，上拉电阻无电流，B 点被拉高至电源电压 6.0V（高电平）。',
        },
        {
          id: 'C',
          name: 'C 点（V2 PNP 驱动端）',
          voltageV: vcDrive,
          level: levelC,
          reason:
            diodeClampLow && !v1Sat
              ? '虽然 B 点为高电平，但手动测试开关接低电平使二极管 D1 正向导通，将 C 点钳位在 0.7V（低电平），强行触发后级 PNP！'
              : v1Sat
                ? 'B 点低电平 (0.2V) 传入 C 点，使 PNP 管发射结满足 Ve(6V) - Vb ≥ 0.7V 正偏导通条件。'
                : 'B 点为 6.0V 且二极管 D1 截止，C 点保持 6.0V（高电平），PNP 管发射结反偏截止。',
        },
        {
          id: 'D',
          name: 'D 点（V2 PNP 集电极）',
          voltageV: vd,
          level: levelD,
          reason: v2Sat
            ? 'V2 (PNP) 饱和导通，E-C 近似短接至 +6V，D 点电位被拉高至 6V - 0.2V = 5.8V（高电平）！'
            : 'V2 (PNP) 截止断路，D 点经负载支路接地，电位为 0.0V（低电平）。',
        },
        {
          id: 'E',
          name: 'E 点（LED 阳极负载点）',
          voltageV: ve,
          level: levelE,
          reason: v2Sat
            ? 'D 点高电平经限流电阻驱动 LED 正向导通发光，LED 两端压降钳位在约 2.0V。'
            : '无驱动电流通过 LED，阳极电位为 0.0V，指示灯熄灭。',
        },
      ],
    };
  }

  // Preset 2: diode-clamp-npn
  const clamp = solveDiodeClampGate(sensorHigh ? 1 : 0, secondInputHigh ? 1 : 0);
  const cIsHigh = clamp.logicLevel === '高电平 (1)';
  const v1Sat = cIsHigh;
  const vd = v1Sat ? 0.2 : 6.0;
  const levelD: '高电平 (1)' | '低电平 (0)' = v1Sat ? '低电平 (0)' : '高电平 (1)';
  const loadOn = v1Sat;

  const currentPaths: CurrentPathInfo[] = [
    {
      id: 'clamp-d1',
      label: '① 上拉电阻经 D1 泄放电流',
      route: '+6V → R1 → C点 → D1(A→K) → A点(0V)',
      active: clamp.d1Conducting,
      currentDesc: clamp.d1Conducting ? '导通分流，拉低 C 点' : 'I = 0（D1 反偏截止）',
      reason: clamp.d1Conducting
        ? 'A 点为 0V 低电平，电流从 +6V 经 R1、D1 顺流到 A 点，把 C 点电位钳死在 0.7V！'
        : 'A 点为 +6V 高电平，D1 两端无正向压差而截止，电流不会向左流。',
    },
    {
      id: 'clamp-d2',
      label: '② 上拉电阻经 D2 泄放电流',
      route: '+6V → R1 → C点 → D2(A→K) → B点(0V)',
      active: clamp.d2Conducting,
      currentDesc: clamp.d2Conducting ? '导通分流，拉低 C 点' : 'I = 0（D2 反偏截止）',
      reason: clamp.d2Conducting
        ? 'B 点为 0V 低电平，电流从 +6V 经 R1、D2 流向 B 点，将 C 点拉低至 0.7V。'
        : 'B 点为 +6V 高电平，D2 截止断路，无电流通过。',
    },
    {
      id: 'npn-ib',
      label: '③ V1(NPN) 基极驱动电流 Ib',
      route: '+6V → R1 → C点 → Rb → V1(B→E) → GND',
      active: v1Sat,
      currentDesc: v1Sat ? '向右流入 V1 基极（饱和）' : 'I = 0（电流已被二极管抢走）',
      reason: v1Sat
        ? 'D1 与 D2 均截止时，上拉电阻 R1 提供的电流只能向右经 Rb 流入 V1 基极，使 V1 饱和导通！'
        : 'R1 的电流被导通的二极管直接泄放到 0V 输入端，C 点仅 0.7V 不足以驱动 V1 导通。',
    },
    {
      id: 'npn-led',
      label: '④ 高边 LED 与 V1 集电极电流',
      route: '+6V → LED(正→负) → E点 → D点 → V1(C→E) → GND',
      active: loadOn,
      currentDesc: loadOn ? '从 +6V 经 LED 汇入 V1 入地（亮）' : 'I = 0（LED 两端同为 +6V，灭）',
      reason: loadOn
        ? '关键路径！V1 饱和为 LED 打开了通往 GND 的通道，电流从 +6V 经 LED 流入 V1 集电极再从发射极入地！'
        : 'V1 截止，LED 阴极找不到接地通路，两端均处于 +6V 等电位，电流为 0。',
    },
  ];

  return {
    presetId,
    v1State: v1Sat ? 'V1 (NPN)：饱和导通' : 'V1 (NPN)：截止',
    v2State: clamp.d1Conducting || clamp.d2Conducting ? '钳位二极管：导通拉低' : '钳位二极管：均截止',
    loadOn,
    currentPaths,
    summary: loadOn
      ? 'A、B 均为高电平 → D1/D2 均截止 → R1 电流全部向右流入 V1 基极 → V1 饱和 → 电流从 +6V 经 LED 流入 V1 入地（灯亮）！'
      : '存在低电平输入 → 对应二极管抢走 R1 的电流并钳位 C=0.7V → V1 截止 → LED 无接地通路而熄灭。',
    nodes: [
      {
        id: 'A',
        name: 'A 点（光控信号输入 S1）',
        voltageV: sensorHigh ? 6.0 : 0.0,
        level: sensorHigh ? '高电平 (1)' : '低电平 (0)',
        reason: sensorHigh
          ? '输入 S1 处于高电平 (+6V)，二极管 D1 阴极为高电位，无法导通。'
          : '输入 S1 处于低电平 (0V)，二极管 D1 正向偏置导通，会将公共点 C 拉低！',
      },
      {
        id: 'B',
        name: 'B 点（温控信号输入 S2）',
        voltageV: secondInputHigh ? 6.0 : 0.0,
        level: secondInputHigh ? '高电平 (1)' : '低电平 (0)',
        reason: secondInputHigh
          ? '输入 S2 处于高电平 (+6V)，二极管 D2 截止。'
          : '输入 S2 处于低电平 (0V)，二极管 D2 正向导通，将公共点 C 钳位拉低！',
      },
      {
        id: 'C',
        name: 'C 点（二极管线与公共点）',
        voltageV: clamp.nodePV,
        level: clamp.logicLevel,
        reason: clamp.explanation,
      },
      {
        id: 'D',
        name: 'D 点（V1 NPN 集电极）',
        voltageV: vd,
        level: levelD,
        reason: v1Sat
          ? 'C 点高电平经限流电阻提供充足基极电流，V1 饱和导通，D 点电位被下拉至 0.2V（低电平）。'
          : 'C 点被二极管钳位在 0.7V，经串联隔离二极管/分压后 V1 基极低于 0.5V 而截止，D 点呈 6.0V（高电平）。',
      },
      {
        id: 'E',
        name: 'E 点（高边接法 LED 阴极）',
        voltageV: vd,
        level: levelD,
        reason: loadOn
          ? '易错考点！LED 阳极接 +6V、阴极接 D 点：当 D 点为低电平 (0.2V) 时 LED 两端形成正向压差而点亮！'
          : 'LED 阳极接 +6V，阴极 D 点也是 6.0V，两端电位相等压差为 0V，因此熄灭。',
      },
    ],
  };
}

// ============================================================================
// 5. Digital Logic Gates & Dual-Threshold Hysteresis (555 区间控制)
// ============================================================================

export type LogicGateType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';

export function evaluateLogicGate(gate: LogicGateType, a: 0 | 1, b: 0 | 1): 0 | 1 {
  switch (gate) {
    case 'AND':
      return a === 1 && b === 1 ? 1 : 0;
    case 'OR':
      return a === 1 || b === 1 ? 1 : 0;
    case 'NOT':
      return a === 1 ? 0 : 1;
    case 'NAND':
      return a === 1 && b === 1 ? 0 : 1;
    case 'NOR':
      return a === 1 || b === 1 ? 0 : 1;
    case 'XOR':
      return a !== b ? 1 : 0;
  }
}

export interface HysteresisResult {
  output: 0 | 1;
  stateLabel: string;
}

export function evaluateHysteresisControl(
  value: number,
  lowerLimit: number,
  upperLimit: number,
  previousOutput: 0 | 1
): HysteresisResult {
  const low = Math.min(lowerLimit, upperLimit);
  const high = Math.max(lowerLimit, upperLimit);

  if (value >= high) {
    return {
      output: 1,
      stateLabel: `高于上限 (${high}℃)：输出高电平 1，启动降温/报警`,
    };
  }
  if (value <= low) {
    return {
      output: 0,
      stateLabel: `低于下限 (${low}℃)：输出低电平 0，停止工作`,
    };
  }
  return {
    output: previousOutput,
    stateLabel:
      previousOutput === 1
        ? `处于区间 (${low}~${high}℃)：保持原状态（继续运行，出力=1）`
        : `处于区间 (${low}~${high}℃)：保持原状态（继续待机，出力=0）`,
  };
}

// ============================================================================
// 5B. NE555 Timer IC Deep Anatomy & Pin Logic Solver (555芯片零基础原理引擎)
// ============================================================================

export interface Pin555Info {
  pin: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  shortName: string;
  chineseName: string;
  role: string;
  examTip: string;
}

export const NE555_PIN_GUIDE: Pin555Info[] = [
  {
    pin: 1,
    shortName: 'GND',
    chineseName: '公共地端 (0V)',
    role: '芯片的负极参考电位（0V），必须接地。',
    examTip: '识图时先找 8 脚接 +Vcc、1 脚接 GND，确定供电方向。',
  },
  {
    pin: 2,
    shortName: 'TR (低触发)',
    chineseName: '低电平触发端',
    role: '当 2 脚电位低于 1/3 Vcc 时，触发内部比较器 C2，令 3 脚输出高电平 (1)！',
    examTip: '口诀：“2脚低（<1/3Vcc）出高 1”，优先级高于 6 脚！',
  },
  {
    pin: 3,
    shortName: 'OUT (输出)',
    chineseName: '信号输出端 Vo',
    role: '芯片的唯一主输出脚，输出高电平（≈Vcc）或低电平（≈0V），直接驱动 LED、继电器或后级三极管。',
    examTip: '浙江选考问“负载是否工作”，本质都是先求 3 脚输出 1 还是 0！',
  },
  {
    pin: 4,
    shortName: 'R (强复位)',
    chineseName: '强制复位端（低有效）',
    role: '平时必须接高电平 (+Vcc)；一旦接低电平 (0V)，无论 2、6 脚是多少，强制让 3 脚清零输出 0！',
    examTip: '选考常利用 4 脚设计“手动急停开关”或“总使能保护”，一接低就立刻关机！',
  },
  {
    pin: 5,
    shortName: 'CV (控制电压)',
    chineseName: '控制电压端',
    role: '内部直连上方 2/3 Vcc 分压点。平时悬空或接小电容抗干扰；若外接电压 V5，则上限变为 V5、下限变为 0.5·V5！',
    examTip: '高阶选考题考点：5 脚接电位器或稳压管，可直接平移上下限比较基准！',
  },
  {
    pin: 6,
    shortName: 'TH (高触发)',
    chineseName: '高电平阈值端',
    role: '当 6 脚电位高于 2/3 Vcc（且 2 脚 > 1/3 Vcc）时，触发内部比较器 C1，令 3 脚输出低电平 (0)！',
    examTip: '口诀：“6脚高（>2/3Vcc）出低 0”，常用来检测“超上限关闭/停止”。',
  },
  {
    pin: 7,
    shortName: 'DIS (放电端)',
    chineseName: '内部放电三极管集电极',
    role: '内部连着一只 NPN 放电三极管 T 的集电极：3 脚出 0 时 7 脚导通接地（低阻）；3 脚出 1 时 7 脚截止悬空（高阻）！',
    examTip: '浙江选考压轴最爱考！利用 7 脚在 3 脚为 0 时“接通电阻并联接地”，自动制造回差或改变分压比！',
  },
  {
    pin: 8,
    shortName: 'Vcc (正电源)',
    chineseName: '正电源输入端',
    role: '接直流正电源（高中选考常见 +5V、+6V 或 +9V），为内部三个 5kΩ 电阻和门电路供电。',
    examTip: '“555”芯片名字的由来：内部串联了三个 5kΩ 精密电阻，将 Vcc 精确三等分为 1/3 Vcc 和 2/3 Vcc！',
  },
];

export interface Chip555State {
  vcc: number;
  vHighRef: number; // default 2/3 Vcc or external V5
  vLowRef: number; // default 1/3 Vcc or 1/2 V5
  v2: number;
  v6: number;
  pin4ResetHigh: boolean;
  c1Triggered: boolean; // v6 > vHighRef
  c2Triggered: boolean; // v2 < vLowRef
  latchAction: '强制复位 (4脚=0)' | '置 1 (低触发 2脚<下限)' | '置 0 (高触发 6脚>上限)' | '保持原状态 (区间记忆)';
  pin3Out: 0 | 1;
  pin7Discharging: boolean; // true when pin3Out === 0 (internal NPN saturated to GND)
  activeRowIndex: 0 | 1 | 2 | 3; // matches 4-row standard Zhejiang 555 truth table
  explanation: string;
}

export function solve555Chip(params: {
  vcc?: number;
  v2: number;
  v6: number;
  pin4ResetHigh: boolean;
  v5ControlV?: number | null;
  prevOut: 0 | 1;
}): Chip555State {
  const vcc = params.vcc ?? 6;
  const vHighRef =
    params.v5ControlV !== undefined && params.v5ControlV !== null
      ? Number(params.v5ControlV.toFixed(2))
      : Number(((2 / 3) * vcc).toFixed(2));
  const vLowRef = Number((vHighRef / 2).toFixed(2));

  const c1Triggered = params.v6 > vHighRef;
  const c2Triggered = params.v2 < vLowRef;

  // Priority 1: Pin 4 Reset (Active LOW)
  if (!params.pin4ResetHigh) {
    return {
      vcc,
      vHighRef,
      vLowRef,
      v2: params.v2,
      v6: params.v6,
      pin4ResetHigh: false,
      c1Triggered,
      c2Triggered,
      latchAction: '强制复位 (4脚=0)',
      pin3Out: 0,
      pin7Discharging: true,
      activeRowIndex: 0,
      explanation:
        '4 脚（强制复位端）接入了低电平 0V！无论 2 脚和 6 脚电压是多少，内部 RS 触发器被强行清零：3 脚输出低电平 0，7 脚内部放电管同步导通接地。',
    };
  }

  // Priority 2: Pin 2 Low Trigger (< 1/3 Vcc) sets output to 1
  if (c2Triggered) {
    return {
      vcc,
      vHighRef,
      vLowRef,
      v2: params.v2,
      v6: params.v6,
      pin4ResetHigh: true,
      c1Triggered,
      c2Triggered,
      latchAction: '置 1 (低触发 2脚<下限)',
      pin3Out: 1,
      pin7Discharging: false,
      activeRowIndex: 1,
      explanation: `2 脚电位 (${params.v2.toFixed(1)}V) < 下基准 1/3 Vcc (${vLowRef.toFixed(1)}V)，低触发比较器 C2 动作，令 RS 触发器置位：3 脚输出高电平 1，7 脚内部放电三极管截止（悬空）。`,
    };
  }

  // Priority 3: Pin 6 High Trigger (> 2/3 Vcc) while Pin 2 > 1/3 Vcc resets output to 0
  if (c1Triggered) {
    return {
      vcc,
      vHighRef,
      vLowRef,
      v2: params.v2,
      v6: params.v6,
      pin4ResetHigh: true,
      c1Triggered,
      c2Triggered,
      latchAction: '置 0 (高触发 6脚>上限)',
      pin3Out: 0,
      pin7Discharging: true,
      activeRowIndex: 2,
      explanation: `6 脚电位 (${params.v6.toFixed(1)}V) > 上基准 2/3 Vcc (${vHighRef.toFixed(1)}V) 且 2 脚高于下基准，高触发比较器 C1 动作，令 RS 触发器复位：3 脚输出低电平 0，7 脚内部放电三极管饱和导通接地！`,
    };
  }

  // Otherwise: Hold / Memory Zone (1/3 Vcc <= v2 and v6 <= 2/3 Vcc)
  return {
    vcc,
    vHighRef,
    vLowRef,
    v2: params.v2,
    v6: params.v6,
    pin4ResetHigh: true,
    c1Triggered,
    c2Triggered,
    latchAction: '保持原状态 (区间记忆)',
    pin3Out: params.prevOut,
    pin7Discharging: params.prevOut === 0,
    activeRowIndex: 3,
    explanation: `2 脚 (${params.v2.toFixed(1)}V) ≥ ${vLowRef.toFixed(1)}V 且 6 脚 (${params.v6.toFixed(1)}V) ≤ ${vHighRef.toFixed(1)}V：两个比较器 C1、C2 均不翻转，RS 触发器发挥“记忆”功能，3 脚保持原来的输出 ${params.prevOut}（7 脚同步保持${params.prevOut === 0 ? '导通接地' : '截止悬空'}）！`,
  };
}
