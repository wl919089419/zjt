import { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowRight, CheckCircle2, XCircle, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  ArrayLinkedListState,
  traverseArrayLinkedList,
  insertAfterNode,
  deleteNodeByIndex,
  validateStackPopSequence,
} from '../../lib/itSimulations';
import { LinkedListAlgoPanel } from './LinkedListAlgoPanel';
import type { LabPresetPayload } from '../../lib/examLabEngine';

type DsMode = 'linkedlist-algos' | 'linkedlist-sandbox' | 'stack' | 'queue';

const INITIAL_LIST: ArrayLinkedListState = {
  head: 0,
  nodes: [
    { data: '杭州', next: 2 },
    { data: '温州', next: -1 },
    { data: '宁波', next: 1 },
  ],
};

interface DataStructuresLabProps {
  examPreset?: LabPresetPayload | null;
  onClearPreset?: () => void;
}

export function DataStructuresLab({ examPreset, onClearPreset }: DataStructuresLabProps = {}) {
  const [mode, setMode] = useState<DsMode>('linkedlist-algos');
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  // 1. Free Sandbox Linked List state
  const [listState, setListState] = useState<ArrayLinkedListState>(INITIAL_LIST);
  const [insertTarget, setInsertTarget] = useState<number>(0);
  const [newNodeVal, setNewNodeVal] = useState<string>('绍兴');
  const [lastOpNote, setLastOpNote] = useState<string>(
    '初始链表逻辑顺序：杭州(0) → 宁波(2) → 温州(1) → -1（注意物理下标与逻辑顺序不同！）'
  );

  // 2. Stack LIFO validator state
  const [pushOrder, setPushOrder] = useState<string[]>(['A', 'B', 'C', 'D']);
  const [targetPopStr, setTargetPopStr] = useState<string>('C,B,D,A');
  const targetPopArr = targetPopStr
    .split(/[,，\s]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const stackResult = validateStackPopSequence(pushOrder, targetPopArr);

  // 3. Circular Queue state (capacity = 6, usable = 5)
  const queueCap = 6;
  const [queueSlots, setQueueSlots] = useState<(string | null)[]>([
    'T1',
    'T2',
    'T3',
    null,
    null,
    null,
  ]);
  const [qHead, setQHead] = useState<number>(0);
  const [qTail, setQTail] = useState<number>(3);
  const [nextTaskNum, setNextTaskNum] = useState<number>(4);
  const [queueMsg, setQueueMsg] = useState<string>('当前队列有 3 个元素，满足先进先出 (FIFO)');

  useEffect(() => {
    if (!examPreset) return;
    const params = examPreset.presetParams;

    if (examPreset.examModuleId === 'linked_list') {
      setMode('linkedlist-sandbox');
      const rawNodes = Array.isArray(params.nodes) ? params.nodes : [];
      const headVal = typeof params.head === 'number' ? params.head : 0;
      if (rawNodes.length > 0) {
        const mappedNodes = rawNodes.map((row: unknown) => {
          if (Array.isArray(row) && row.length >= 3) {
            const [start, end, next] = row;
            return {
              data: start === -1 && end === -1 ? '哑头' : `${start}~${end}`,
              next: Number(next),
            };
          }
          if (Array.isArray(row) && row.length >= 2) {
            return { data: String(row[0]), next: Number(row[1]) };
          }
          return { data: String(row), next: -1 };
        });
        setListState({ head: headVal, nodes: mappedNodes });
        setInsertTarget(headVal);
        const modeText = typeof params.mode === 'string' ? params.mode : '链表模拟';
        const extraPid = params.new_pid !== undefined ? ` · 新到达 pid=${params.new_pid}` : '';
        setLastOpNote(`已载入真题静态链表（模式：${modeText}${extraPid}），可点击节点删除或观察下方物理数组表与指针域变化。`);
        setActivePresetNote(
          `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（模式：${modeText}${extraPid}，已重置初始状态）`
        );
      }
    } else if (examPreset.examModuleId === 'stack_queue') {
      const modeText = typeof params.mode === 'string' ? params.mode : '';
      if (modeText.includes('队列') || modeText.includes('缓冲')) {
        setMode('queue');
        const seq =
          typeof params.input_seq === 'string'
            ? params.input_seq.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean)
            : ['D1', 'D2', 'D3', 'D4'];
        const slots: (string | null)[] = Array.from({ length: queueCap }, (_, i) => seq[i] ?? null);
        setQueueSlots(slots);
        setQHead(0);
        setQTail(Math.min(seq.length, queueCap - 1));
        setNextTaskNum(seq.length + 1);
        setQueueMsg(`已载入真题缓冲队列 [${seq.join(', ')}]，可点击「出队」模拟网络恢复后的 FIFO 上传顺序。`);
        setActivePresetNote(
          `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」（已切至循环队列并载入初始序列）`
        );
      } else {
        setMode('stack');
        if (typeof params.input_seq === 'string') {
          const seq = params.input_seq.split(/[,，\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
          if (seq.length > 0) {
            setPushOrder(seq);
            setTargetPopStr(
              seq.join(',') === '1,2,3,4,5,6,7' ? '1,4,3,7,6,5,2' : [...seq].reverse().join(',')
            );
          }
        }
        const rpnExtra = typeof params.rpn_expr === 'string' ? ` · 后缀式：${params.rpn_expr}` : '';
        setActivePresetNote(
          `已载入真题「${examPreset.yearExam} ${examPreset.questionNo} · ${examPreset.questionTitle}」${rpnExtra}（已切至栈动态校验台）`
        );
      }
    }
  }, [examPreset]);

  const order = traverseArrayLinkedList(listState);

  const handleInsert = () => {
    const val = newNodeVal.trim();
    if (!val || listState.nodes.length >= 7) return;
    const oldNext = listState.nodes[insertTarget]?.next ?? -1;
    const newIdx = listState.nodes.length;
    setListState((prev) => insertAfterNode(prev, insertTarget, val));
    setLastOpNote(
      `先连后：nodes[${newIdx}].next = ${oldNext}；再断前：nodes[${insertTarget}].next = ${newIdx}（无需移动其它元素！）`
    );
    setNewNodeVal(['嘉兴', '金华', '台州', '湖州'][newIdx % 4]);
  };

  const handleDelete = (idx: number) => {
    if (order.length <= 1) return;
    const name = listState.nodes[idx]?.data;
    setListState((prev) => deleteNodeByIndex(prev, idx));
    setLastOpNote(`删除节点「${name}」(下标 ${idx})：仅修改前驱节点的 next 指针跳过下标 ${idx}！`);
    if (insertTarget === idx) setInsertTarget(listState.head);
  };

  const isQueueFull = (qTail + 1) % queueCap === qHead;
  const isQueueEmpty = qHead === qTail;

  const handleEnqueue = () => {
    if (isQueueFull) {
      setQueueMsg('循环队列已满：(tail + 1) % 6 == head，无法入队！');
      return;
    }
    const label = `T${nextTaskNum}`;
    const updated = [...queueSlots];
    updated[qTail] = label;
    const nextTail = (qTail + 1) % queueCap;
    setQueueSlots(updated);
    setQTail(nextTail);
    setNextTaskNum((n) => n + 1);
    setQueueMsg(`元素 ${label} 从队尾入队，tail 更新为 (${qTail} + 1) % ${queueCap} = ${nextTail}`);
  };

  const handleDequeue = () => {
    if (isQueueEmpty) {
      setQueueMsg('循环队列为空：head == tail，无可出队元素！');
      return;
    }
    const removed = queueSlots[qHead];
    const updated = [...queueSlots];
    updated[qHead] = null;
    const nextHead = (qHead + 1) % queueCap;
    setQueueSlots(updated);
    setQHead(nextHead);
    setQueueMsg(`队首元素 ${removed} 出队，head 更新为 (${qHead} + 1) % ${queueCap} = ${nextHead}`);
  };

  return (
    <div className="space-y-5">
      {/* Top 4-Mode Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="数据结构实验模式">
          {(
            [
              ['linkedlist-algos', '链表六大考点模板与动画'],
              ['linkedlist-sandbox', '链表自由增删演练'],
              ['stack', '栈 (LIFO) 出栈检验'],
              ['queue', '循环队列 (FIFO)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                mode === id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          涵盖选必1链表插入、删除、去重、相同数据合并计数、归并、排序全套 Python 代码模板
        </span>
      </div>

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

      {mode === 'linkedlist-algos' ? (
        <LinkedListAlgoPanel />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Interactive Stage */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                {mode === 'linkedlist-sandbox'
                  ? '数组模拟链表 · 自由增删演练台'
                  : mode === 'stack'
                    ? '栈 (LIFO) 合法出栈序列动态校验台'
                    : '循环队列 (FIFO) 指针绕回仿真台'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === 'linkedlist-sandbox'
                  ? '自由在任意节点后插入或删除节点，直观对比逻辑链顺序与底层物理数组下标'
                  : mode === 'stack'
                    ? '输入任意出栈顺序，逐帧模拟 push 与 pop 判断是否违背后进先出规律'
                    : '体验循环队列如何通过取模运算解决“假溢出”问题'}
              </p>
            </div>

            <div className="p-6 blueprint-grid min-h-[390px]">
              {mode === 'linkedlist-sandbox' && (
                <div className="space-y-6">
                  <div className="bg-white/95 border border-slate-200 rounded-xl p-5">
                    <div className="text-xs font-medium text-slate-500 mb-3 flex items-center justify-between">
                      <span>逻辑结构视图（按 head = {listState.head} 与 next 指针串联）</span>
                      <span className="font-mono text-blue-700">有效节点数：{order.length}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-blue-700 mr-1">
                        head({listState.head}) →
                      </span>
                      {order.map((nodeIdx, pos) => {
                        const node = listState.nodes[nodeIdx];
                        return (
                          <div key={nodeIdx} className="flex items-center gap-2">
                            <div className="flex items-center border border-blue-200 rounded-lg overflow-hidden bg-white shadow-2xs">
                              <div className="px-2.5 py-2 bg-blue-50 text-xs font-mono text-blue-800 border-r border-blue-200">
                                [{nodeIdx}]
                              </div>
                              <div className="px-3 py-2 text-sm font-semibold text-slate-900">
                                {node.data}
                              </div>
                              <div className="px-2.5 py-2 bg-slate-50 text-xs font-mono text-slate-600 border-l border-slate-200">
                                next:{node.next}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDelete(nodeIdx)}
                                disabled={order.length <= 1}
                                aria-label={`删除节点 ${node.data}`}
                                className="px-2 py-2 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-30"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {pos < order.length - 1 ? (
                              <ArrowRight className="w-4 h-4 text-blue-500 shrink-0" />
                            ) : (
                              <span className="text-xs font-mono text-slate-400">→ None (-1)</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white/95 border border-slate-200 rounded-xl p-5">
                    <div className="text-xs font-medium text-slate-500 mb-3">
                      底层物理存储表（浙江选考 Python 常见写法：
                      <code className="font-mono text-slate-800">a = [[data, next], ...]</code>）
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-center text-xs font-mono border-collapse tabular-nums">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500">
                            <th className="border border-slate-200 py-2 px-3 text-left font-sans">物理下标 i</th>
                            {listState.nodes.map((_, i) => (
                              <th key={i} className="border border-slate-200 py-2 px-3">
                                {i}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-slate-200 py-2 px-3 text-left font-sans text-slate-600">
                              数据域 a[i][0]
                            </td>
                            {listState.nodes.map((n, i) => (
                              <td
                                key={i}
                                className={`border border-slate-200 py-2 px-3 font-sans font-semibold ${
                                  order.includes(i)
                                    ? 'text-slate-900 bg-white'
                                    : 'text-slate-400 bg-slate-50 line-through'
                                }`}
                              >
                                {n.data}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="border border-slate-200 py-2 px-3 text-left font-sans text-slate-600">
                              指针域 a[i][1]
                            </td>
                            {listState.nodes.map((n, i) => (
                              <td
                                key={i}
                                className={`border border-slate-200 py-2 px-3 font-semibold ${
                                  order.includes(i) ? 'text-blue-700' : 'text-slate-400 bg-slate-50'
                                }`}
                              >
                                {n.next}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                      {lastOpNote}
                    </div>
                  </div>
                </div>
              )}

              {mode === 'stack' && (
                <div className="space-y-5">
                  <div className="bg-white/95 border border-slate-200 rounded-xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="text-xs text-slate-600">
                        当前入栈序列：<strong className="font-mono text-slate-900">{pushOrder.join(' → ')}</strong>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          stackResult.valid ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {stackResult.valid ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        <span>{stackResult.valid ? '合法出栈序列' : '非法出栈序列'}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 mb-4">
                      {stackResult.reason}
                    </p>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {stackResult.steps.map((st, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-3 text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg"
                        >
                          <span className="font-medium text-slate-800">
                            {idx + 1}. {st.action}
                          </span>
                          <div className="flex items-center gap-4 font-mono">
                            <span className="text-blue-700">栈内(底→顶): [{st.stack.join(', ')}]</span>
                            <span className="text-teal-700">已出栈: [{st.output.join(', ')}]</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {mode === 'queue' && (
                <div className="space-y-5">
                  <div className="bg-white/95 border border-slate-200 rounded-xl p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
                      <span>循环队列存储数组（总长 n = {queueCap}，牺牲 1 格区分空/满）</span>
                      <span className="font-mono text-blue-700">
                        head = {qHead} · tail = {qTail}
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-2.5">
                      {queueSlots.map((item, idx) => {
                        const isHead = idx === qHead;
                        const isTail = idx === qTail;
                        return (
                          <div key={idx} className="flex flex-col items-center">
                            <div className="h-5 text-[11px] font-mono font-bold text-blue-700">
                              {isHead ? 'head' : ''}
                              {isHead && isTail ? '/' : ''}
                              {isTail ? 'tail' : ''}
                            </div>
                            <div
                              className={`w-full h-16 rounded-lg border flex items-center justify-center font-mono text-sm font-semibold transition-colors ${
                                item
                                  ? 'bg-blue-600 text-white border-blue-700'
                                  : isTail
                                    ? 'bg-amber-50 text-amber-700 border-amber-300 border-dashed'
                                    : 'bg-slate-50 text-slate-400 border-slate-200'
                              }`}
                            >
                              {item ?? '空'}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 mt-1">[{idx}]</div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleEnqueue}
                          className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          入队 (Enqueue)
                        </button>
                        <button
                          type="button"
                          onClick={handleDequeue}
                          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          出队 (Dequeue)
                        </button>
                      </div>
                      <div className="text-xs font-mono text-slate-600 tabular-nums">
                        元素个数 (tail - head + n) % n = {(qTail - qHead + queueCap) % queueCap}
                      </div>
                    </div>
                    <div className="mt-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                      {queueMsg}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Control Deck */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h4 className="text-sm font-semibold text-slate-900">操作控制面板</h4>

              {mode === 'linkedlist-sandbox' && (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="ll-target" className="block text-xs font-medium text-slate-700 mb-1">
                      在哪个节点之后插入？
                    </label>
                    <select
                      id="ll-target"
                      value={insertTarget}
                      onChange={(e) => setInsertTarget(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {order.map((idx) => (
                        <option key={idx} value={idx}>
                          下标 [{idx}] - {listState.nodes[idx].data}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ll-val" className="block text-xs font-medium text-slate-700 mb-1">
                      新节点数据域值
                    </label>
                    <input
                      id="ll-val"
                      type="text"
                      value={newNodeVal}
                      onChange={(e) => setNewNodeVal(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleInsert}
                      disabled={listState.nodes.length >= 7}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      插入新节点
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setListState(INITIAL_LIST);
                        setInsertTarget(0);
                        setLastOpNote('已恢复初始链表结构。');
                      }}
                      aria-label="重置链表"
                      className="px-3 py-2 text-xs text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {mode === 'stack' && (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="stack-seq" className="block text-xs font-medium text-slate-700 mb-1">
                      输入待检测出栈序列（逗号分隔）
                    </label>
                    <input
                      id="stack-seq"
                      type="text"
                      value={targetPopStr}
                      onChange={(e) => setTargetPopStr(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="text-xs text-slate-500">点击快速测试浙江选考经典序列：</div>
                  <div className="grid grid-cols-2 gap-2">
                    {['C,B,D,A', 'B,A,D,C', 'D,B,C,A', 'C,A,B,D'].map((seq) => (
                      <button
                        key={seq}
                        type="button"
                        onClick={() => setTargetPopStr(seq)}
                        className="py-1.5 px-2 text-xs font-mono border border-slate-200 rounded-md hover:border-blue-500 hover:text-blue-700 transition-colors"
                      >
                        {seq}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'queue' && (
                <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                  <p>
                    观察循环队列下标到达末尾 <code className="font-mono text-slate-900">[5]</code> 后，下一次如何通过取模运算{' '}
                    <code className="font-mono text-slate-900">% 6</code> 绕回下标{' '}
                    <code className="font-mono text-slate-900">[0]</code>，从而解决“假溢出”问题。
                  </p>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 font-mono text-[11px] space-y-1 text-slate-800">
                    <div>判空条件：head == tail</div>
                    <div>判满条件：(tail + 1) % n == head</div>
                    <div>长度公式：(tail - head + n) % n</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
