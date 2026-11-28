import { useState, useEffect, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, PenTool, Sparkles, X } from 'lucide-react';
import { analyzeBinaryTree, generateContourTraceSteps, ContourSide } from '../../lib/itSimulations';
import type { LabPresetPayload } from '../../lib/examLabEngine';

const DEFAULT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

const NODE_POSITIONS: { x: number; y: number }[] = [
  { x: 260, y: 46 }, // 0
  { x: 145, y: 128 }, // 1
  { x: 375, y: 128 }, // 2
  { x: 88, y: 212 }, // 3
  { x: 202, y: 212 }, // 4
  { x: 318, y: 212 }, // 5
  { x: 432, y: 212 }, // 6
];

type TraversalType = 'preorder' | 'inorder' | 'postorder' | 'levelorder';

const TRAVERSAL_LABELS: Record<TraversalType, string> = {
  preorder: '前序遍历 (根左右)',
  inorder: '中序遍历 (左根右)',
  postorder: '后序遍历 (左右根)',
  levelorder: '层序遍历 (逐层)',
};

function getContourPoint(nodeIdx: number, side: ContourSide): { x: number; y: number } {
  const p = NODE_POSITIONS[nodeIdx];
  if (side === 'left') return { x: p.x - 31, y: p.y };
  if (side === 'bottom') return { x: p.x, y: p.y + 31 };
  return { x: p.x + 31, y: p.y };
}

interface BinaryTreeLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

function buildCompleteTreeFromInorder(nodeCount: number, inorderStr?: string): (string | null)[] {
  const n = Math.max(1, Math.min(7, nodeCount));
  const slots: (string | null)[] = Array.from({ length: 7 }, (_, i) =>
    i < n ? DEFAULT_LABELS[i] : null
  );
  if (!inorderStr || inorderStr.length < n) return slots;
  // Fill active slots in inorder sequence so inorder traversal yields exact inorderStr
  const inorderIndices: number[] = [];
  const walk = (idx: number) => {
    if (idx >= n) return;
    walk(2 * idx + 1);
    inorderIndices.push(idx);
    walk(2 * idx + 2);
  };
  walk(0);
  inorderIndices.forEach((slotIdx, pos) => {
    slots[slotIdx] = inorderStr[pos] ?? DEFAULT_LABELS[slotIdx];
  });
  return slots;
}

export function BinaryTreeLab({ examPreset, onClearPreset }: BinaryTreeLabProps = {}) {
  const [nodes, setNodes] = useState<(string | null)[]>(['A', 'B', 'C', 'D', 'E', null, 'G']);
  const [traversal, setTraversal] = useState<TraversalType>('inorder');
  const [contourMode, setContourMode] = useState<boolean>(true);
  const [animStep, setAnimStep] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  useEffect(() => {
    if (!examPreset || examPreset.examModuleId !== 'binary_tree') return;
    const params = examPreset.presetParams;
    setIsPlaying(false);
    setAnimStep(0);

    const tLabel = typeof params.traversal_type === 'string' ? params.traversal_type : '';
    if (tLabel.includes('前序')) setTraversal('preorder');
    else if (tLabel.includes('后序')) setTraversal('postorder');
    else setTraversal('inorder');

    const buildMode = typeof params.build_mode === 'string' ? params.build_mode : '';
    if (buildMode.includes('还原') && params.inorder_str === 'abcd' && params.postorder_str === 'dcba') {
      // 4-level right-skewed tree a->b->c->d; 3-level canvas maps a(0)->b(2)->c(6) cleanly
      setNodes(['a', null, 'b', null, null, null, 'c']);
      setActivePresetNote(
        `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（单边右斜树 a→b→c→d，当前 3 层画布已展示前 3 层 a(0)→b(2)→c(6)，已重置至第 0 步）`
      );
    } else {
      const count = typeof params.node_count === 'number' ? params.node_count : 5;
      const inStr = typeof params.inorder_str === 'string' ? params.inorder_str : undefined;
      setNodes(buildCompleteTreeFromInorder(count, inStr));
      setActivePresetNote(
        `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（${count} 节点完全二叉树${inStr ? `，中序 ${inStr}` : ''}，已重置至第 0 步，可单步播放验证）`
      );
    }
  }, [examPreset]);

  const metrics = analyzeBinaryTree(nodes);
  const isContourActive = contourMode && traversal !== 'levelorder';

  const contourSteps = useMemo(() => {
    if (traversal === 'levelorder') return [];
    return generateContourTraceSteps(nodes, traversal);
  }, [nodes, traversal]);

  const activeSequence = metrics[traversal];
  const totalSteps = isContourActive ? contourSteps.length : activeSequence.length;

  useEffect(() => {
    if (!isPlaying) return;
    if (animStep >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setAnimStep((s) => s + 1);
    }, isContourActive ? 560 : 650);
    return () => window.clearTimeout(timer);
  }, [isPlaying, animStep, totalSteps, isContourActive]);

  const toggleNode = (idx: number) => {
    if (idx === 0) return; // keep root active
    setIsPlaying(false);
    setAnimStep(-1);

    setNodes((prev) => {
      const next = [...prev];
      const parentIdx = Math.floor((idx - 1) / 2);
      if (next[idx] === null) {
        if (next[parentIdx] === null) {
          next[parentIdx] = DEFAULT_LABELS[parentIdx];
        }
        next[idx] = DEFAULT_LABELS[idx];
      } else {
        next[idx] = null;
        if (2 * idx + 1 < next.length) next[2 * idx + 1] = null;
        if (2 * idx + 2 < next.length) next[2 * idx + 2] = null;
      }
      return next;
    });
  };

  const applyPreset = (preset: 'full' | 'complete' | 'sparse') => {
    setIsPlaying(false);
    setAnimStep(-1);
    if (preset === 'full') setNodes(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    else if (preset === 'complete') setNodes(['A', 'B', 'C', 'D', 'E', null, null]);
    else setNodes(['A', 'B', 'C', null, 'E', null, 'G']);
  };

  const startTraversal = (type: TraversalType) => {
    setTraversal(type);
    setAnimStep(0);
    setIsPlaying(true);
  };

  const currentContourStep =
    isContourActive && animStep >= 0 && animStep < contourSteps.length
      ? contourSteps[animStep]
      : null;

  const visitedUpToNow = isContourActive
    ? currentContourStep
      ? currentContourStep.emittedSoFar
      : []
    : animStep >= 0
      ? activeSequence.slice(0, animStep + 1)
      : [];

  const currentHighlight = isContourActive
    ? currentContourStep
      ? currentContourStep.nodeIdx
      : -1
    : animStep >= 0
      ? activeSequence[animStep]
      : -1;

  // Build SVG polyline string for the Euler contour path (full outline + walked prefix)
  const contourCoords = useMemo(() => {
    if (!isContourActive) return [];
    const startPt = { x: NODE_POSITIONS[0].x - 36, y: NODE_POSITIONS[0].y - 24 };
    const pts = [startPt, ...contourSteps.map((s) => getContourPoint(s.nodeIdx, s.side))];
    pts.push({ x: NODE_POSITIONS[0].x + 36, y: NODE_POSITIONS[0].y - 24 });
    return pts;
  }, [isContourActive, contourSteps]);

  const fullContourPath = contourCoords.map((p) => `${p.x},${p.y}`).join(' ');
  const walkedContourPath =
    animStep >= 0
      ? contourCoords
          .slice(0, animStep + 2)
          .map((p) => `${p.x},${p.y}`)
          .join(' ')
      : '';

  const penPosition = currentContourStep
    ? getContourPoint(currentContourStep.nodeIdx, currentContourStep.side)
    : null;

  const activeSide: ContourSide | null =
    traversal === 'preorder'
      ? 'left'
      : traversal === 'inorder'
        ? 'bottom'
        : traversal === 'postorder'
          ? 'right'
          : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Visual Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              二叉树互动构造与「划线法」遍历舞台
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              点击节点自由构造任意形态二叉树；开启「划线法」沿轮廓一笔绕行，零失误秒杀前/中/后序遍历！
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setAnimStep(-1);
                setContourMode((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                contourMode
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              划线法教学：{contourMode ? '已开启' : '已关闭'}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('full')}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              满二叉树
            </button>
            <button
              type="button"
              onClick={() => applyPreset('complete')}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              完全二叉树
            </button>
            <button
              type="button"
              onClick={() => applyPreset('sparse')}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              非完全树
            </button>
          </div>
        </div>

        <div className="p-6 blueprint-grid space-y-5">
          {activePresetNote && (
            <div className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 flex items-start justify-between gap-3 text-xs text-blue-900">
              <div className="flex items-start gap-2 leading-relaxed">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{activePresetNote}</span>
              </div>
              <button
                type="button"
                aria-label="关闭真题载入提示"
                onClick={() => {
                  setActivePresetNote(null);
                  onClearPreset?.();
                }}
                className="p-1 text-blue-600 hover:bg-blue-100 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Interactive SVG Tree with Optional Euler Contour ("划线法") Overlay */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4 space-y-2.5">
            {isContourActive && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-1.5">
                <span className="font-semibold text-amber-950">
                  划线法图例：红短线(左)=前序 · 琥珀短线(下)=中序 · 青短线(右)=后序
                </span>
                <span className="font-mono text-amber-900">
                  当前读取：
                  {traversal === 'preorder'
                    ? '左侧红线'
                    : traversal === 'inorder'
                      ? '下方琥珀线'
                      : '右侧青线'}
                </span>
              </div>
            )}

            <svg
              viewBox="0 0 520 272"
              className="w-full max-h-[272px]"
              role="img"
              aria-label="交互式二叉树与划线法轮廓绕行图"
            >
              {/* Full Euler Contour Outline (when 划线法 is active) */}
              {isContourActive && fullContourPath && (
                <g>
                  <polyline
                    points={fullContourPath}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {walkedContourPath && (
                    <polyline
                      points={walkedContourPath}
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}
                  <text
                    x={NODE_POSITIONS[0].x - 42}
                    y={NODE_POSITIONS[0].y - 26}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight="700"
                    fill="#d97706"
                  >
                    起点(逆时针绕树)
                  </text>
                </g>
              )}

              {/* Edges */}
              {[1, 2, 3, 4, 5, 6].map((idx) => {
                const p = Math.floor((idx - 1) / 2);
                const exists = nodes[idx] !== null && nodes[p] !== null;
                return (
                  <line
                    key={`edge-${idx}`}
                    x1={NODE_POSITIONS[p].x}
                    y1={NODE_POSITIONS[p].y}
                    x2={NODE_POSITIONS[idx].x}
                    y2={NODE_POSITIONS[idx].y}
                    stroke={exists ? '#64748b' : '#cbd5e1'}
                    strokeWidth={exists ? 2 : 1.2}
                    strokeDasharray={exists ? undefined : '4 4'}
                  />
                );
              })}

              {/* Nodes + 3 Contour Tick Marks (Left / Bottom / Right) */}
              {NODE_POSITIONS.map((pos, idx) => {
                const label = nodes[idx];
                const isCurrent = currentHighlight === idx;
                const isVisited = visitedUpToNow.includes(idx);

                let fill = '#f8fafc';
                let stroke = '#cbd5e1';
                let textFill = '#94a3b8';

                if (label !== null) {
                  if (isCurrent) {
                    fill = '#2563eb';
                    stroke = '#1d4ed8';
                    textFill = '#ffffff';
                  } else if (isVisited) {
                    fill = '#dbeafe';
                    stroke = '#2563eb';
                    textFill = '#1e3a8a';
                  } else {
                    fill = '#ffffff';
                    stroke = '#0f172a';
                    textFill = '#0f172a';
                  }
                }

                return (
                  <g
                    key={idx}
                    onClick={() => toggleNode(idx)}
                    className={idx === 0 ? 'cursor-default' : 'cursor-pointer'}
                    role="button"
                    tabIndex={0}
                    aria-label={
                      label
                        ? `节点 ${label}（下标 ${idx}），点击隐藏`
                        : `空位下标 ${idx}，点击添加节点 ${DEFAULT_LABELS[idx]}`
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleNode(idx);
                      }
                    }}
                  >
                    {/* 3 Tick Marks for 划线法 */}
                    {isContourActive && label !== null && (
                      <g>
                        {/* Left tick (Preorder) */}
                        <line
                          x1={pos.x - 21}
                          y1={pos.y}
                          x2={pos.x - 32}
                          y2={pos.y}
                          stroke="#dc2626"
                          strokeWidth={activeSide === 'left' ? 3.2 : 1.5}
                          opacity={activeSide === 'left' ? 1 : 0.35}
                          strokeLinecap="round"
                        />
                        {/* Bottom tick (Inorder) */}
                        <line
                          x1={pos.x}
                          y1={pos.y + 21}
                          x2={pos.x}
                          y2={pos.y + 32}
                          stroke="#d97706"
                          strokeWidth={activeSide === 'bottom' ? 3.2 : 1.5}
                          opacity={activeSide === 'bottom' ? 1 : 0.35}
                          strokeLinecap="round"
                        />
                        {/* Right tick (Postorder) */}
                        <line
                          x1={pos.x + 21}
                          y1={pos.y}
                          x2={pos.x + 32}
                          y2={pos.y}
                          stroke="#0f766e"
                          strokeWidth={activeSide === 'right' ? 3.2 : 1.5}
                          opacity={activeSide === 'right' ? 1 : 0.35}
                          strokeLinecap="round"
                        />
                      </g>
                    )}

                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={20}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={label !== null ? 2 : 1.5}
                      strokeDasharray={label !== null ? undefined : '4 3'}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 5}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill={textFill}
                    >
                      {label ?? '+'}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + (isContourActive && label !== null ? 45 : 34)}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#64748b"
                    >
                      [{idx}]
                    </text>
                  </g>
                );
              })}

              {/* Moving Pen Cursor along the Contour */}
              {penPosition && (
                <g>
                  <circle
                    cx={penPosition.x}
                    cy={penPosition.y}
                    r="11"
                    fill={currentContourStep?.emitted ? '#dc2626' : '#d97706'}
                    opacity="0.22"
                  />
                  <circle
                    cx={penPosition.x}
                    cy={penPosition.y}
                    r="6"
                    fill={currentContourStep?.emitted ? '#dc2626' : '#d97706'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </g>
              )}
            </svg>

            {isContourActive && (
              <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {currentContourStep ? (
                  <span>
                    <strong className="text-amber-800">
                      绕行第 {animStep + 1}/{contourSteps.length} 步：
                    </strong>
                    {currentContourStep.explanation}
                  </span>
                ) : (
                  <span>
                    点击下方「播放动画」或「单步前进」，看画笔如何紧贴树的外轮廓从根左侧出发逆时针绕一圈，碰见对应短线即输出字母！
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 1-D Sequential Storage Array */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2.5">
              <span>一维列表顺序存储映射（左子 2i+1，右子 2i+2）</span>
              <span className="font-mono text-slate-700">tree = [ ... ]</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {nodes.map((val, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleNode(idx)}
                  className={`py-2 rounded-lg border text-center font-mono transition-colors ${
                    currentHighlight === idx
                      ? 'bg-blue-600 text-white border-blue-700'
                      : val !== null
                        ? 'bg-white text-slate-900 border-slate-300 hover:border-blue-400'
                        : 'bg-slate-50 text-slate-400 border-slate-200 border-dashed hover:border-blue-300'
                  }`}
                >
                  <div className="text-sm font-bold">{val ?? '空'}</div>
                  <div className="text-[10px] opacity-75">[{idx}]</div>
                </button>
              ))}
            </div>
          </div>

          {/* Traversal Output Strip + Step Controls */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">
                {TRAVERSAL_LABELS[traversal]} 输出序列
                {isContourActive ? '（划线法同步生成）' : ''}
              </div>
              <div className="text-base font-mono font-bold text-blue-700 mt-1 tracking-wider">
                {(animStep >= 0 ? visitedUpToNow : activeSequence)
                  .map((i) => nodes[i])
                  .join(' → ') || '等待画笔经过标记...'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (animStep >= totalSteps - 1 || animStep < 0) {
                    setAnimStep(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? '暂停' : isContourActive ? '播放划线绕行' : '播放遍历动画'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setAnimStep((s) => Math.max(0, s - 1));
                }}
                disabled={animStep <= 0}
                aria-label="上一步"
                className="p-2 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-35"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setAnimStep((s) => Math.min(totalSteps - 1, s + 1));
                }}
                disabled={animStep >= totalSteps - 1}
                aria-label="下一步"
                className="p-2 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-35"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setAnimStep(-1);
                }}
                aria-label="重置高亮"
                className="p-2 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Control, Contour Method Guide & Formula Verification Deck */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">选择遍历方式</h4>
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(TRAVERSAL_LABELS) as TraversalType[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => startTraversal(key)}
                className={`w-full text-left px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors flex items-center justify-between ${
                  traversal === key
                    ? 'bg-blue-50 border-blue-600 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <span>{TRAVERSAL_LABELS[key]}</span>
                <span className="font-mono text-[11px] opacity-80">
                  {metrics[key].map((i) => nodes[i]).join('')}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated 划线法 (Contour Method) Beginner Guide */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
          <h4 className="text-sm font-semibold text-slate-900">考场神器：划线法（轮廓绕行法）</h4>
          <p className="text-slate-600">
            在试卷上不用在脑子里做复杂递归，用铅笔按以下 <strong>3 步</strong>就能 10 秒零出错写出任意树的三种遍历：
          </p>
          <div className="space-y-1.5 bg-amber-50/60 border border-amber-200 rounded-lg p-3 text-slate-800">
            <div>
              <strong>① 画小短线</strong>：求前序在每个节点<strong className="text-red-700">左边</strong>画短线；求中序在<strong className="text-amber-800">正下方</strong>画短线；求后序在<strong className="text-teal-800">右边</strong>画短线。
            </div>
            <div>
              <strong>② 逆时针绕一圈</strong>：笔尖从根节点左上角出发，紧贴整棵树的外轮廓（左→下→右）连续绕行回到根右侧。
            </div>
            <div>
              <strong>③ 碰线即写字母</strong>：笔尖每穿过一条短线，就按先后顺序记下该节点字母，得到的就是精确遍历序列！
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">二叉树性质实时验证</h4>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">节点总数 n</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">{metrics.totalNodes}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">树的高度 / 深度</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">{metrics.height}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">叶子节点数 (度为0) n₀</span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">{metrics.leafNodes}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">度为 2 的节点数 n₂</span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">{metrics.degree2Nodes}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">完全二叉树判定</span>
              <span
                className={`font-semibold ${
                  metrics.isComplete ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {metrics.isComplete ? '是（无前置空位）' : '否（中间存在空位）'}
              </span>
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs font-mono text-slate-700 tabular-nums">
            定理验证：n₀ ({metrics.leafNodes}) = n₂ ({metrics.degree2Nodes}) + 1 ✓
          </div>
        </div>
      </div>
    </div>
  );
}
