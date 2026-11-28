import type {
  BinaryTreeDiagram,
  DataTableDiagram,
  ExamFigurePart,
  ExamQuestionFigureSpec,
  FlowchartDiagram,
  FlowchartNode,
  LineChartDiagram,
  LinkedGraphDiagram,
  SingleTreeSpec,
} from '../lib/examFigures';

interface ExamQuestionFigureProps {
  figure: ExamQuestionFigureSpec;
}

function getNodePort(
  from: FlowchartNode,
  to: FlowchartNode
): { x1: number; y1: number; x2: number; y2: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy) * 1.15) {
    // Horizontal connection
    const dir = dx >= 0 ? 1 : -1;
    return {
      x1: from.x + dir * (from.w / 2),
      y1: from.y,
      x2: to.x - dir * (to.w / 2),
      y2: to.y,
    };
  }
  const dir = dy >= 0 ? 1 : -1;
  return {
    x1: from.x,
    y1: from.y + dir * (from.h / 2),
    x2: to.x,
    y2: to.y - dir * (to.h / 2),
  };
}

function FlowchartSvg({ diagram, uid }: { diagram: FlowchartDiagram; uid: string }) {
  const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n]));
  const markerId = `fc-arrow-${uid}`;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-xs font-semibold text-slate-800">{diagram.title}</div>
        {diagram.subtitle && <div className="text-[11px] text-slate-500">{diagram.subtitle}</div>}
      </div>
      <div className="overflow-x-auto rounded-lg bg-white border border-slate-200 p-2.5 sm:p-3">
        <svg
          viewBox={`0 0 ${diagram.viewBoxWidth} ${diagram.viewBoxHeight}`}
          className="w-full max-w-[540px] mx-auto h-auto block"
          role="img"
          aria-label={diagram.title}
          style={{ fontVariantLigatures: 'none' }}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#475569" />
            </marker>
          </defs>

          {/* Edges */}
          {diagram.edges.map((edge, idx) => {
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode) return null;

            let pointsStr: string;
            let midX: number;
            let midY: number;

            if (edge.points && edge.points.length >= 2) {
              pointsStr = edge.points.map(([px, py]) => `${px},${py}`).join(' ');
              const m = edge.points[Math.floor(edge.points.length / 2)];
              midX = m[0];
              midY = m[1] - 6;
            } else {
              const p = getNodePort(fromNode, toNode);
              pointsStr = `${p.x1},${p.y1} ${p.x2},${p.y2}`;
              midX = (p.x1 + p.x2) / 2 + 10;
              midY = (p.y1 + p.y2) / 2;
            }

            const lx = edge.labelPos ? edge.labelPos[0] : midX;
            const ly = edge.labelPos ? edge.labelPos[1] : midY;

            return (
              <g key={idx}>
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke="#475569"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  markerEnd={`url(#${markerId})`}
                />
                {edge.label && (
                  <g>
                    <rect
                      x={lx - 9}
                      y={ly - 10}
                      width="18"
                      height="14"
                      rx="3"
                      fill={edge.label === 'Y' ? '#ecfdf5' : '#fef2f2'}
                      stroke={edge.label === 'Y' ? '#6ee7b7' : '#fca5a5'}
                      strokeWidth="0.8"
                    />
                    <text
                      x={lx}
                      y={ly + 0.5}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                      fill={edge.label === 'Y' ? '#047857' : '#b91c1c'}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {diagram.nodes.map((node) => {
            const left = node.x - node.w / 2;
            const top = node.y - node.h / 2;
            const skew = 10;

            return (
              <g key={node.id}>
                {node.shape === 'terminator' && (
                  <rect
                    x={left}
                    y={top}
                    width={node.w}
                    height={node.h}
                    rx={node.h / 2}
                    fill="#eff6ff"
                    stroke="#1d4ed8"
                    strokeWidth="1.8"
                  />
                )}
                {node.shape === 'process' && (
                  <rect
                    x={left}
                    y={top}
                    width={node.w}
                    height={node.h}
                    rx="5"
                    fill="#f8fafc"
                    stroke="#334155"
                    strokeWidth="1.6"
                  />
                )}
                {node.shape === 'blank' && (
                  <rect
                    x={left}
                    y={top}
                    width={node.w}
                    height={node.h}
                    rx="6"
                    fill="#fffbeb"
                    stroke="#d97706"
                    strokeWidth="1.8"
                    strokeDasharray="5 3"
                  />
                )}
                {node.shape === 'io' && (
                  <polygon
                    points={`${left + skew},${top} ${left + node.w},${top} ${left + node.w - skew},${top + node.h} ${left},${top + node.h}`}
                    fill="#f0f9ff"
                    stroke="#0369a1"
                    strokeWidth="1.6"
                  />
                )}
                {node.shape === 'decision' && (
                  <polygon
                    points={`${node.x},${top} ${left + node.w},${node.y} ${node.x},${top + node.h} ${left},${node.y}`}
                    fill="#eef2ff"
                    stroke="#4338ca"
                    strokeWidth="1.6"
                  />
                )}

                <text
                  x={node.x}
                  y={node.subLabel ? node.y - 2 : node.y + 4}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={node.shape === 'blank' ? '700' : '600'}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={node.shape === 'blank' ? '#b45309' : '#0f172a'}
                >
                  {node.label}
                </text>
                {node.subLabel && (
                  <text
                    x={node.x}
                    y={node.y + 12}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                    fill="#64748b"
                  >
                    {node.subLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function MiniTreeSvg({ tree }: { tree: SingleTreeSpec }) {
  const nodeMap = new Map(tree.nodes.map((n) => [n.id, n]));
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex flex-col items-center">
      {(tree.badge || tree.title) && (
        <div className="w-full flex items-center justify-between gap-2 mb-1">
          {tree.badge && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-slate-100 border border-slate-300 text-[11px] font-mono font-bold text-slate-800">
              {tree.badge}
            </span>
          )}
          {tree.title && (
            <span className="text-[11px] font-semibold text-slate-700">{tree.title}</span>
          )}
        </div>
      )}
      <svg
        viewBox={`0 0 ${tree.viewBoxWidth} ${tree.viewBoxHeight}`}
        className="w-full max-w-[260px] h-auto block"
        role="img"
        aria-label={tree.title ?? (tree.badge ? `选项 ${tree.badge} 二叉树` : '二叉树图示')}
      >
        {tree.edges.map((e, i) => {
          const a = nodeMap.get(e.from);
          const b = nodeMap.get(e.to);
          if (!a || !b) return null;
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#64748b"
              strokeWidth="1.6"
              strokeDasharray={e.dashed ? '4 3' : undefined}
            />
          );
        })}
        {tree.nodes.map((n) => {
          const fill =
            n.highlight === 'root'
              ? '#dbeafe'
              : n.highlight === 'target'
                ? '#fef3c7'
                : n.highlight === 'leaf'
                  ? '#ecfdf5'
                  : '#ffffff';
          const stroke =
            n.highlight === 'root'
              ? '#1d4ed8'
              : n.highlight === 'target'
                ? '#d97706'
                : n.highlight === 'leaf'
                  ? '#059669'
                  : '#334155';
          const textColor =
            n.highlight === 'root'
              ? '#1e3a8a'
              : n.highlight === 'target'
                ? '#92400e'
                : n.highlight === 'leaf'
                  ? '#065f46'
                  : '#0f172a';
          return (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r="14" fill={fill} stroke={stroke} strokeWidth="1.8" />
              <text
                x={n.x}
                y={n.y + 4.5}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
                fill={textColor}
              >
                {n.label}
              </text>
              {n.sub && (
                <text
                  x={n.x}
                  y={n.y + 25}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                  fill="#64748b"
                >
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function BinaryTreeBlock({ diagram }: { diagram: BinaryTreeDiagram }) {
  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-xs font-semibold text-slate-800">{diagram.title}</div>
        {diagram.subtitle && <div className="text-[11px] text-slate-500 mt-0.5">{diagram.subtitle}</div>}
      </div>
      {diagram.mainTree && (
        <div className="max-w-xs">
          <MiniTreeSvg tree={diagram.mainTree} />
        </div>
      )}
      {diagram.optionTrees && diagram.optionTrees.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {diagram.optionTrees.map((t, idx) => (
            <MiniTreeSvg key={t.badge ?? idx} tree={t} />
          ))}
        </div>
      )}
    </div>
  );
}

function DataTableView({ diagram }: { diagram: DataTableDiagram }) {
  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-xs font-semibold text-slate-800">{diagram.title}</div>
        {diagram.subtitle && <div className="text-[11px] text-slate-500 mt-0.5">{diagram.subtitle}</div>}
      </div>
      <div
        className={`grid gap-3 ${
          diagram.tables.length > 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {diagram.tables.map((tbl, tIdx) => (
          <div key={tIdx} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600">
              {tbl.title}
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs border-collapse tabular-nums">
                <thead className="bg-slate-100/80 text-slate-700">
                  <tr>
                    {tbl.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className={`px-2.5 py-1.5 text-left font-semibold border-b border-r last:border-r-0 border-slate-200 whitespace-nowrap ${
                          tbl.highlightCol === hIdx ? 'bg-blue-50 text-blue-800' : ''
                        }`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono text-slate-700">
                  {tbl.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        tbl.highlightRows?.includes(rIdx)
                          ? 'bg-amber-50/70'
                          : rIdx % 2 === 1
                            ? 'bg-slate-50/40'
                            : 'bg-white'
                      }
                    >
                      {tbl.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-2.5 py-1.5 border-r last:border-r-0 border-slate-200 whitespace-nowrap ${
                            tbl.highlightCol === cIdx ? 'bg-blue-50/50 font-semibold text-blue-900' : ''
                          }`}
                        >
                          {row[cIdx] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {tbl.footnote && (
              <div className="px-3 py-1.5 bg-amber-50/60 border-t border-amber-100 text-[11px] text-amber-900">
                {tbl.footnote}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChartSvg({ diagram }: { diagram: LineChartDiagram }) {
  const W = 520;
  const H = 220;
  const padL = 46;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const spanY = Math.max(1, diagram.yMax - diagram.yMin);
  const toX = (idx: number) =>
    diagram.points.length <= 1
      ? padL + plotW / 2
      : padL + (idx / (diagram.points.length - 1)) * plotW;
  const toY = (val: number) => padT + plotH - ((val - diagram.yMin) / spanY) * plotH;

  const polyPts = diagram.points.map((p, idx) => `${toX(idx)},${toY(p.y)}`).join(' ');
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) =>
    Number((diagram.yMin + t * spanY).toFixed(1))
  );

  return (
    <div className="space-y-2">
      <div>
        <div className="text-xs font-semibold text-slate-800">{diagram.title}</div>
        {diagram.subtitle && <div className="text-[11px] text-slate-500 mt-0.5">{diagram.subtitle}</div>}
      </div>
      <div className="overflow-x-auto rounded-lg bg-white border border-slate-200 p-2.5 sm:p-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[540px] mx-auto h-auto block"
          role="img"
          aria-label={diagram.title}
        >
          {/* Horizontal Grid & Y ticks */}
          {yTicks.map((val, idx) => {
            const y = toY(val);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="9.5"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                  fill="#64748b"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1.4" />
          <line
            x1={padL}
            y1={H - padB}
            x2={W - padR}
            y2={H - padB}
            stroke="#475569"
            strokeWidth="1.4"
          />

          {/* Threshold Reference Line */}
          {diagram.threshold && (
            <g>
              <line
                x1={padL}
                y1={toY(diagram.threshold.value)}
                x2={W - padR}
                y2={toY(diagram.threshold.value)}
                stroke="#dc2626"
                strokeWidth="1.4"
                strokeDasharray="5 4"
              />
              <text
                x={W - padR - 4}
                y={toY(diagram.threshold.value) - 5}
                textAnchor="end"
                fontSize="10"
                fontWeight="700"
                fill="#dc2626"
              >
                {diagram.threshold.label}
              </text>
            </g>
          )}

          {/* Data Polyline */}
          <polyline
            points={polyPts}
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Data Points & X labels */}
          {diagram.points.map((p, idx) => {
            const cx = toX(idx);
            const cy = toY(p.y);
            const above = diagram.threshold ? p.y > diagram.threshold.value : false;
            return (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="4"
                  fill={above ? '#dc2626' : '#1d4ed8'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y={cy - 8}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                  fill={above ? '#b91c1c' : '#1e3a8a'}
                >
                  {p.y}
                </text>
                <text
                  x={cx}
                  y={H - padB + 15}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#475569"
                >
                  {p.x}
                </text>
              </g>
            );
          })}

          {/* Axis Labels */}
          <text x={padL} y={13} fontSize="9.5" fill="#64748b">
            {diagram.yLabel}
          </text>
          <text x={W - padR} y={H - 5} textAnchor="end" fontSize="9.5" fill="#64748b">
            {diagram.xLabel}
          </text>
        </svg>
      </div>
    </div>
  );
}

function LinkedGraphView({ diagram, uid }: { diagram: LinkedGraphDiagram; uid: string }) {
  const markerId = `lg-arrow-${uid}`;
  const toneColors = {
    blue: { fill: '#eff6ff', stroke: '#1d4ed8', text: '#1e3a8a' },
    emerald: { fill: '#ecfdf5', stroke: '#059669', text: '#065f46' },
    amber: { fill: '#fffbeb', stroke: '#d97706', text: '#92400e' },
    red: { fill: '#fef2f2', stroke: '#dc2626', text: '#991b1b' },
    slate: { fill: '#f8fafc', stroke: '#475569', text: '#0f172a' },
  };

  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-xs font-semibold text-slate-800">{diagram.title}</div>
        {diagram.subtitle && <div className="text-[11px] text-slate-500 mt-0.5">{diagram.subtitle}</div>}
      </div>
      <div className="space-y-2">
        {diagram.lanes.map((lane, lIdx) => {
          const nodeMap = new Map(lane.nodes.map((n) => [n.id, n]));
          return (
            <div key={lIdx} className="bg-white border border-slate-200 rounded-lg p-2.5 sm:p-3">
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">{lane.laneTitle}</div>
              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${lane.viewBoxWidth} ${lane.viewBoxHeight}`}
                  className="w-full max-w-[480px] h-auto block"
                  role="img"
                  aria-label={lane.laneTitle}
                >
                  <defs>
                    <marker
                      id={`${markerId}-${lIdx}`}
                      viewBox="0 0 10 10"
                      refX="8.5"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#475569" />
                    </marker>
                  </defs>

                  {lane.edges.map((e, eIdx) => {
                    const a = nodeMap.get(e.from);
                    const b = nodeMap.get(e.to);
                    if (!a || !b) return null;
                    return (
                      <line
                        key={eIdx}
                        x1={a.x + 28}
                        y1={a.y}
                        x2={b.x - 28}
                        y2={b.y}
                        stroke="#475569"
                        strokeWidth="1.6"
                        strokeDasharray={e.dashed ? '4 3' : undefined}
                        markerEnd={`url(#${markerId}-${lIdx})`}
                      />
                    );
                  })}

                  {lane.nodes.map((n) => {
                    const c = toneColors[n.tone ?? 'blue'];
                    return (
                      <g key={n.id}>
                        <rect
                          x={n.x - 28}
                          y={n.y - 16}
                          width="56"
                          height="32"
                          rx="6"
                          fill={c.fill}
                          stroke={c.stroke}
                          strokeWidth="1.6"
                        />
                        <text
                          x={n.x}
                          y={n.sub ? n.y - 1 : n.y + 4}
                          textAnchor="middle"
                          fontSize="11.5"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                          fill={c.text}
                        >
                          {n.label}
                        </text>
                        {n.sub && (
                          <text
                            x={n.x}
                            y={n.y + 11}
                            textAnchor="middle"
                            fontSize="8.5"
                            fill="#64748b"
                          >
                            {n.sub}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {lane.pointers?.map((ptr, pIdx) => {
                    const target = nodeMap.get(ptr.targetId);
                    if (!target) return null;
                    const pColor =
                      ptr.tone === 'emerald'
                        ? '#059669'
                        : ptr.tone === 'amber'
                          ? '#d97706'
                          : '#1d4ed8';
                    return (
                      <g key={pIdx}>
                        <text
                          x={target.x}
                          y={target.y - 22}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                          fill={pColor}
                        >
                          {ptr.name} ↓
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderPart(part: ExamFigurePart, uid: string) {
  switch (part.kind) {
    case 'flowchart':
      return <FlowchartSvg diagram={part} uid={uid} />;
    case 'binary_tree':
      return <BinaryTreeBlock diagram={part} />;
    case 'data_table':
      return <DataTableView diagram={part} />;
    case 'line_chart':
      return <LineChartSvg diagram={part} />;
    case 'linked_graph':
      return <LinkedGraphView diagram={part} uid={uid} />;
  }
}

export function ExamQuestionFigure({ figure }: ExamQuestionFigureProps) {
  return (
    <div
      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:p-4 space-y-3"
      data-exam-figure={figure.questionId}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-blue-700">{figure.caption}</span>
        <span className="text-[11px] text-slate-400">矢量图示 · 紧扣原题题意绘制</span>
      </div>
      <div className="space-y-3.5">
        {figure.parts.map((part, idx) => (
          <div key={idx}>{renderPart(part, `${figure.questionId}-${idx}`)}</div>
        ))}
      </div>
    </div>
  );
}
