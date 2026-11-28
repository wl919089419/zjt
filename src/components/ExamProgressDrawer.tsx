import { useState, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  Circle,
  ArrowRight,
  RotateCcw,
  BookMarked,
  Search,
} from 'lucide-react';
import {
  EXAM_LAB_DATA,
  ExamModuleId,
  ExamProgressMap,
  ExamQuestionStatus,
  getAllExamQuestions,
  summarizeExamProgress,
} from '../lib/examLabEngine';
import type { LabId } from '../lib/syllabusData';

interface ExamProgressDrawerProps {
  open: boolean;
  onClose: () => void;
  progressMap: ExamProgressMap;
  onJumpToQuestion: (labId: LabId, questionId: string) => void;
  onResetAllExamProgress: () => void;
}

type DrawerTab = 'review' | 'all' | 'mastered';

export function ExamProgressDrawer({
  open,
  onClose,
  progressMap,
  onJumpToQuestion,
  onResetAllExamProgress,
}: ExamProgressDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('review');
  const [moduleFilter, setModuleFilter] = useState<'all' | ExamModuleId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const summary = useMemo(() => summarizeExamProgress(progressMap), [progressMap]);
  const allQuestions = useMemo(() => getAllExamQuestions(), []);

  const filteredQuestions = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return allQuestions.filter((q) => {
      const st: ExamQuestionStatus = progressMap[q.id]?.status ?? 'unattempted';
      if (tab === 'review' && st !== 'review') return false;
      if (tab === 'mastered' && st !== 'mastered') return false;
      if (moduleFilter !== 'all' && q.examModuleId !== moduleFilter) return false;
      if (keyword) {
        const tokens = keyword.split(/\s+/).filter(Boolean);
        const hay = `${q.id} ${q.year_exam} ${q.question_no} ${q.moduleName} ${q.title}`.toLowerCase();
        if (!tokens.every((tok) => hay.includes(tok))) return false;
      }
      return true;
    });
  }, [allQuestions, progressMap, tab, moduleFilter, searchQuery]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="错题本与高考真题刷题进度"
    >
      {/* Backdrop click to close */}
      <button
        type="button"
        aria-label="关闭抽屉"
        onClick={onClose}
        className="hidden sm:block flex-1 cursor-default"
      />

      {/* Slide-over Panel */}
      <div className="w-full sm:max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col pb-safe">
        {/* Drawer Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BookMarked className="w-4 h-4 text-blue-700 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              错题本 / 真题刷题进度
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭错题本抽屉"
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Dashboard */}
        <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3 bg-slate-50/70">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-lg bg-white border border-emerald-200">
              <div className="text-[11px] text-emerald-700 font-medium">已掌握</div>
              <div className="text-xl font-mono font-bold text-emerald-800 tabular-nums mt-0.5">
                {summary.mastered}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white border border-amber-200">
              <div className="text-[11px] text-amber-800 font-medium">待复盘（错题）</div>
              <div className="text-xl font-mono font-bold text-amber-900 tabular-nums mt-0.5">
                {summary.review}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium">未作答</div>
              <div className="text-xl font-mono font-bold text-slate-700 tabular-nums mt-0.5">
                {summary.unattempted}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">
                历年真题掌握度（2015–2026 共 {summary.total} 题）
              </span>
              <span className="font-mono font-bold text-blue-700 tabular-nums">
                {summary.completionPercent}%
              </span>
            </div>
            <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-all duration-300"
                style={{ width: `${summary.completionPercent}%` }}
              />
            </div>
          </div>

          {/* Tabs */}
          <div
            className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-lg"
            role="tablist"
            aria-label="错题本视图筛选"
          >
            {(
              [
                ['review', `待复盘 (${summary.review})`],
                ['all', `全部真题 (${summary.total})`],
                ['mastered', `已掌握 (${summary.mastered})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  tab === key
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search + Module Selector */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索年份、题号或考点..."
                aria-label="在错题本中搜索真题"
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清空搜索词"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value as 'all' | ExamModuleId)}
              aria-label="按专题筛选真题"
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-blue-500 max-w-[165px]"
            >
              <option value="all">全部专题 ({summary.total})</option>
              {EXAM_LAB_DATA.modules.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.module_name} ({mod.typical_questions.length})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrollable Question List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {filteredQuestions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">
                {searchQuery || moduleFilter !== 'all'
                  ? '没有匹配当前搜索或专题筛选的真题'
                  : tab === 'review'
                    ? '当前没有待复盘的错题'
                    : '暂无已掌握记录'}
              </div>
              <p className="text-xs text-slate-500">
                {searchQuery || moduleFilter !== 'all'
                  ? '可清空搜索词或切换专题查看全部真题。'
                  : tab === 'review'
                    ? '答错或手动标为「待复盘」的真题会自动汇总到这里。'
                    : '前往任意信息技术模块的「真题实战·练一练」开始刷题吧。'}
              </p>
            </div>
          ) : (
            filteredQuestions.map((q) => {
              const status: ExamQuestionStatus = progressMap[q.id]?.status ?? 'unattempted';
              return (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-blue-700">
                      {q.year_exam} {q.question_no} · {q.moduleName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                        status === 'mastered'
                          ? 'text-emerald-700'
                          : status === 'review'
                            ? 'text-amber-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {status === 'mastered' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          已掌握
                        </>
                      ) : status === 'review' ? (
                        <>
                          <Clock className="w-3 h-3" />
                          待复盘
                        </>
                      ) : (
                        <>
                          <Circle className="w-3 h-3" />
                          未作答
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-900 leading-snug">
                    {q.title}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-500">
                      {q.hasVisualization ? '支持实验室参数联动' : '实验骨架 · 真题可刷'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToQuestion(q.labId, q.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      {status === 'review' ? '立即复盘' : '前往作答'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between text-xs">
          <span className="text-slate-500">
            当前列表 {filteredQuestions.length} 题 · 进度本地自动保存
          </span>
          <button
            type="button"
            onClick={onResetAllExamProgress}
            disabled={summary.mastered === 0 && summary.review === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
          >
            <RotateCcw className="w-3 h-3" />
            清空真题进度
          </button>
        </div>
      </div>
    </div>
  );
}
