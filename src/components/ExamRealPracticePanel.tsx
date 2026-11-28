import { useState, useMemo, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FlaskConical,
  RotateCcw,
  BookOpenCheck,
  BookmarkCheck,
  Clock,
  Send,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  ExamModuleSpec,
  ExamModuleId,
  ExamQuestion,
  ExamProgressMap,
  ExamQuestionStatus,
  EXAM_MODULE_MAPPING,
  LabPresetPayload,
  parseQuestionInputSpec,
  gradeExamAnswer,
  classifyFrequencyLevel,
} from '../lib/examLabEngine';
import {
  buildExamExplanationSequence,
  buildPythonExecutionSequence,
} from '../lib/explanationVisualizer';
import { AnimatedExplanationTheater } from './AnimatedExplanationTheater';
import { ExamQuestionFigure } from './ExamQuestionFigure';
import { getExamQuestionFigure } from '../lib/examFigures';

interface ExamRealPracticePanelProps {
  modules: ExamModuleSpec[];
  progressMap: ExamProgressMap;
  onUpdateProgress: (
    questionId: string,
    patch: {
      status: ExamQuestionStatus;
      selectedOption?: string;
      inputs: string[];
      submitted: boolean;
      isAutoCorrect?: boolean;
    }
  ) => void;
  onResetQuestion: (questionId: string) => void;
  onLoadPresetToLab: (payload: LabPresetPayload) => void;
  focusQuestionId?: string | null;
}

type StatusFilter = 'all' | ExamQuestionStatus;
type YearRangeFilter = 'all' | '2024-2026' | '2021-2023' | '2015-2020';
type QuestionTypeFilter = 'all' | 'choice' | 'blanks';

const PAGE_SIZE = 10;

interface DraftState {
  selectedOption?: string;
  inputs: string[];
}

function renderHighlightedBlanks(text: string, variant: 'stem' | 'code') {
  const parts = text.split(/(____[^_\n]+____)/g);
  return parts.map((part, idx) => {
    if (/^____[^_\n]+____$/.test(part)) {
      return (
        <span
          key={idx}
          className={
            variant === 'code'
              ? 'inline-block px-1.5 py-0.5 mx-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/50 font-bold'
              : 'inline-block px-1.5 py-0.5 mx-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono text-xs font-semibold'
          }
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

type StemBlock =
  | { type: 'text'; content: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseStemBlocks(stem: string): StemBlock[] {
  const lines = stem.split('\n');
  const blocks: StemBlock[] = [];
  let textBuf: string[] = [];

  const flushText = () => {
    const joined = textBuf.join('\n').trim();
    if (joined) blocks.push({ type: 'text', content: joined });
    textBuf = [];
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : '';
    const isTableStart =
      line.startsWith('|') &&
      line.endsWith('|') &&
      /^\|[\s:|-]+\|$/.test(nextLine) &&
      nextLine.includes('---');

    if (isTableStart) {
      flushText();
      const splitRow = (rowLine: string) =>
        rowLine
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur.startsWith('|') || !cur.endsWith('|')) break;
        rows.push(splitRow(cur));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
    } else {
      textBuf.push(lines[i]);
      i += 1;
    }
  }
  flushText();
  return blocks;
}

function renderStemWithTables(stem: string) {
  const blocks = parseStemBlocks(stem);
  return (
    <div className="space-y-2.5">
      {blocks.map((block, bIdx) => {
        if (block.type === 'table') {
          return (
            <div key={bIdx} className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-2.5 py-1.5 text-left font-semibold border-b border-r last:border-r-0 border-slate-200 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white font-mono text-slate-700">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                      {block.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-2.5 py-1.5 border-r last:border-r-0 border-slate-200 whitespace-nowrap"
                        >
                          {row[cIdx] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <p
            key={bIdx}
            className="text-sm text-slate-700 leading-relaxed whitespace-pre-line"
          >
            {renderHighlightedBlanks(block.content, 'stem')}
          </p>
        );
      })}
    </div>
  );
}

function extractExamYear(yearExam: string): number {
  const m = yearExam.match(/(\d{4})/);
  return m ? Number(m[1]) : 2025;
}

export function ExamRealPracticePanel({
  modules,
  progressMap,
  onUpdateProgress,
  onResetQuestion,
  onLoadPresetToLab,
  focusQuestionId,
}: ExamRealPracticePanelProps) {
  const [moduleFilter, setModuleFilter] = useState<'all' | ExamModuleId>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [yearFilter, setYearFilter] = useState<YearRangeFilter>('all');
  const [typeFilter, setTypeFilter] = useState<QuestionTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [validationNotes, setValidationNotes] = useState<Record<string, string>>({});

  const allQuestions = useMemo(() => {
    const items: Array<{
      question: ExamQuestion;
      moduleSpec: ExamModuleSpec;
      hasVisualization: boolean;
    }> = [];
    for (const mod of modules) {
      const mapping = EXAM_MODULE_MAPPING[mod.id];
      for (const q of mod.typical_questions) {
        items.push({
          question: q,
          moduleSpec: mod,
          hasVisualization: mapping?.hasVisualization ?? false,
        });
      }
    }
    return items;
  }, [modules]);

  // Reset filters when switching labs
  useEffect(() => {
    setModuleFilter('all');
    setStatusFilter('all');
    setYearFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
    setPage(1);
  }, [modules.map((m) => m.id).join(',')]);

  // Reset to page 1 whenever filters/search change
  useEffect(() => {
    setPage(1);
  }, [moduleFilter, statusFilter, yearFilter, typeFilter, searchQuery]);

  // Smooth scroll & jump to the exact page of focused question when coming from global drawer
  useEffect(() => {
    if (!focusQuestionId) return;
    setModuleFilter('all');
    setStatusFilter('all');
    setYearFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
    const idx = allQuestions.findIndex((item) => item.question.id === focusQuestionId);
    if (idx !== -1) {
      setPage(Math.floor(idx / PAGE_SIZE) + 1);
    }
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`exam-q-${focusQuestionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [focusQuestionId, allQuestions]);

  const stats = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let unattempted = 0;
    for (const item of allQuestions) {
      const st = progressMap[item.question.id]?.status ?? 'unattempted';
      if (st === 'mastered') mastered += 1;
      else if (st === 'review') review += 1;
      else unattempted += 1;
    }
    return { total: allQuestions.length, mastered, review, unattempted };
  }, [allQuestions, progressMap]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (moduleFilter !== 'all' && item.moduleSpec.id !== moduleFilter) return false;
      const st = progressMap[item.question.id]?.status ?? 'unattempted';
      if (statusFilter !== 'all' && st !== statusFilter) return false;

      if (yearFilter !== 'all') {
        const y = extractExamYear(item.question.year_exam);
        if (yearFilter === '2024-2026' && y < 2024) return false;
        if (yearFilter === '2021-2023' && (y < 2021 || y > 2023)) return false;
        if (yearFilter === '2015-2020' && y > 2020) return false;
      }

      if (typeFilter !== 'all') {
        const spec = parseQuestionInputSpec(item.question);
        const isChoiceKind = spec.kind === 'choice' || spec.kind === 'multi_choice';
        if (typeFilter === 'choice' && !isChoiceKind) return false;
        if (typeFilter === 'blanks' && isChoiceKind) return false;
      }

      if (q) {
        const tokens = q.split(/\s+/).filter(Boolean);
        const haystack = `${item.question.id} ${item.question.year_exam} ${item.question.question_no} ${item.question.title} ${item.question.summary_stem} ${item.question.code_snippet}`.toLowerCase();
        if (!tokens.every((tok) => haystack.includes(tok))) return false;
      }

      return true;
    });
  }, [allQuestions, moduleFilter, statusFilter, yearFilter, typeFilter, searchQuery, progressMap]);

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return visibleItems.slice(start, start + PAGE_SIZE);
  }, [visibleItems, safePage]);

  const getDraft = (question: ExamQuestion): DraftState => {
    if (drafts[question.id]) return drafts[question.id];
    const saved = progressMap[question.id];
    if (saved) {
      return {
        selectedOption: saved.selectedOption,
        inputs: [...saved.inputs],
      };
    }
    const spec = parseQuestionInputSpec(question);
    return {
      selectedOption: undefined,
      inputs: spec.kind === 'blanks' ? spec.blanks.map(() => '') : [''],
    };
  };

  const setDraft = (questionId: string, next: DraftState) => {
    setDrafts((prev) => ({ ...prev, [questionId]: next }));
    setValidationNotes((prev) => {
      if (!prev[questionId]) return prev;
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  };

  const handleSubmit = (question: ExamQuestion) => {
    const spec = parseQuestionInputSpec(question);
    const draft = getDraft(question);

    const hasAnyInput =
      Boolean(draft.selectedOption) || draft.inputs.some((v) => v.trim().length > 0);
    if (!hasAnyInput) {
      setValidationNotes((prev) => ({
        ...prev,
        [question.id]:
          spec.kind === 'multi_choice'
            ? '本题为多选题，请先勾选所有符合条件的选项后再提交核对。'
            : spec.kind === 'choice'
              ? '请先选择 A/B/C/D 选项，或在下方填入推导结论后再提交核对。'
              : '请先在至少一个填空中输入你的答案后再提交核对。',
      }));
      return;
    }

    const graded = gradeExamAnswer(question, {
      selectedOption: draft.selectedOption,
      inputs: draft.inputs,
    });

    onUpdateProgress(question.id, {
      status: graded.isCorrect ? 'mastered' : 'review',
      selectedOption: draft.selectedOption,
      inputs: draft.inputs,
      submitted: true,
      isAutoCorrect: graded.isCorrect,
    });
  };

  const handleManualStatus = (question: ExamQuestion, nextStatus: ExamQuestionStatus) => {
    const saved = progressMap[question.id];
    const draft = getDraft(question);
    onUpdateProgress(question.id, {
      status: nextStatus,
      selectedOption: saved?.selectedOption ?? draft.selectedOption,
      inputs: saved?.inputs ?? draft.inputs,
      submitted: saved?.submitted ?? true,
      isAutoCorrect: saved?.isAutoCorrect,
    });
  };

  const handleReset = (question: ExamQuestion) => {
    const spec = parseQuestionInputSpec(question);
    setDraft(question.id, {
      selectedOption: undefined,
      inputs: spec.kind === 'blanks' ? spec.blanks.map(() => '') : [''],
    });
    onResetQuestion(question.id);
  };

  const resetAllFilters = () => {
    setModuleFilter('all');
    setStatusFilter('all');
    setYearFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
    setPage(1);
  };

  const hasActiveFilter =
    moduleFilter !== 'all' ||
    statusFilter !== 'all' ||
    yearFilter !== 'all' ||
    typeFilter !== 'all' ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-blue-700">高考真题实战 · 练一练</span>
              <span aria-hidden="true">·</span>
              <span>2015–2026 选考与学考历年真题全集</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {modules.map((m) => m.module_name).join(' & ')} · 真题互动自测（共 {stats.total} 题）
            </h2>
            <p className="text-xs text-slate-500">
              先隐藏答案独立作答，点击「提交核对」后展开动态可视化分步解析与易错陷阱，并支持按年份、题型或关键词快速检索。
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-center">
              <div className="text-[11px] text-emerald-700 font-medium">已掌握</div>
              <div className="text-lg font-mono font-bold text-emerald-800 tabular-nums">
                {stats.mastered}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-center">
              <div className="text-[11px] text-amber-800 font-medium">待复盘</div>
              <div className="text-lg font-mono font-bold text-amber-900 tabular-nums">
                {stats.review}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center">
              <div className="text-[11px] text-slate-500 font-medium">未作答</div>
              <div className="text-lg font-mono font-bold text-slate-700 tabular-nums">
                {stats.unattempted}
              </div>
            </div>
          </div>
        </div>

        {/* Row 1: Module Sub-filter & Status Filter */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
            {modules.length > 1 && (
              <div
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto no-scrollbar"
                role="tablist"
                aria-label="真题专题筛选"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={moduleFilter === 'all'}
                  onClick={() => setModuleFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    moduleFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  全部专题 ({allQuestions.length})
                </button>
                {modules.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={moduleFilter === mod.id}
                    onClick={() => setModuleFilter(mod.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      moduleFilter === mod.id
                        ? 'bg-white text-blue-700 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mod.module_name} ({mod.typical_questions.length})
                  </button>
                ))}
              </div>
            )}

            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg max-w-full overflow-x-auto no-scrollbar"
              role="tablist"
              aria-label="作答状态筛选"
            >
              {(
                [
                  ['all', `全部 (${stats.total})`],
                  ['unattempted', `未做 (${stats.unattempted})`],
                  ['review', `待复盘 (${stats.review})`],
                  ['mastered', `已掌握 (${stats.mastered})`],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === val}
                  onClick={() => setStatusFilter(val)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === val
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-xs text-slate-500">
            匹配 <strong className="text-slate-800 font-mono">{visibleItems.length}</strong> / {stats.total} 题
          </span>
        </div>

        {/* Row 2: Year Range Filter, Question Type Filter & Keyword Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto no-scrollbar"
              role="tablist"
              aria-label="年份区间筛选"
            >
              {(
                [
                  ['all', '全部年份'],
                  ['2024-2026', '2024–2026'],
                  ['2021-2023', '2021–2023'],
                  ['2015-2020', '2015–2020'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={yearFilter === val}
                  onClick={() => setYearFilter(val)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    yearFilter === val
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto no-scrollbar"
              role="tablist"
              aria-label="题型筛选"
            >
              {(
                [
                  ['all', '全部题型'],
                  ['choice', '选择题'],
                  ['blanks', '非选择题'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === val}
                  onClick={() => setTypeFilter(val)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === val
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索年份、题号、知识点或代码..."
              aria-label="搜索真题"
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="清除搜索"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Real Exam Question Cards */}
      {visibleItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2.5">
          <BookOpenCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-800">当前筛选条件下暂无匹配真题</div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
            >
              重置筛选，显示全部 {stats.total} 题
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {pagedItems.map(({ question, moduleSpec, hasVisualization }) => {
            const spec = parseQuestionInputSpec(question);
            const saved = progressMap[question.id];
            const draft = getDraft(question);
            const isSubmitted = Boolean(saved?.submitted);
            const status: ExamQuestionStatus = saved?.status ?? 'unattempted';
            const freqBadge = classifyFrequencyLevel(moduleSpec.exam_frequency.level);
            const validationMsg = validationNotes[question.id];

            const gradeSnapshot = isSubmitted
              ? gradeExamAnswer(question, {
                  selectedOption: saved?.selectedOption,
                  inputs: saved?.inputs ?? [],
                })
              : null;

            const multiSelectedSet = new Set(
              (draft.selectedOption ?? '')
                .toUpperCase()
                .replace(/[^ABCD]/g, '')
                .split('')
                .filter(Boolean)
            );

            const toggleMultiOption = (letter: 'A' | 'B' | 'C' | 'D') => {
              const nextSet = new Set(multiSelectedSet);
              if (nextSet.has(letter)) nextSet.delete(letter);
              else nextSet.add(letter);
              const nextVal = Array.from(nextSet).sort().join('');
              setDraft(question.id, {
                ...draft,
                selectedOption: nextVal || undefined,
              });
            };

            return (
              <article
                key={question.id}
                id={`exam-q-${question.id}`}
                className={`scroll-mt-24 bg-white border rounded-xl p-6 space-y-4 transition-colors ${
                  focusQuestionId === question.id
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-slate-200'
                }`}
              >
                {/* Top Metadata Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-500">
                    <span className="font-semibold text-blue-700">
                      {question.year_exam} · {question.question_no}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{moduleSpec.module_name}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        freqBadge.tone === 'red'
                          ? 'font-medium text-red-700'
                          : freqBadge.tone === 'amber'
                            ? 'font-medium text-amber-700'
                            : 'font-medium text-blue-700'
                      }
                    >
                      {freqBadge.shortLabel}考点
                    </span>
                    {spec.kind === 'multi_choice' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-indigo-700">多选题</span>
                      </>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                      status === 'mastered'
                        ? 'text-emerald-700'
                        : status === 'review'
                          ? 'text-amber-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {status === 'mastered' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已掌握
                      </>
                    ) : status === 'review' ? (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        待复盘
                      </>
                    ) : (
                      <span>未作答</span>
                    )}
                  </span>
                </div>

                {/* Title & Stem (supports inline markdown tables + bespoke SVG diagrams/tables) */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {question.title}
                  </h3>
                  {renderStemWithTables(question.summary_stem)}
                  {(() => {
                    const examFigure = getExamQuestionFigure(question.id);
                    return examFigure ? <ExamQuestionFigure figure={examFigure} /> : null;
                  })()}
                </div>

                {/* Strict ASCII Code Snippet with Highlighted Blanks */}
                {question.code_snippet && (
                  <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-900">
                    <div className="px-4 py-2 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-slate-400">考题程序片段（Python）</span>
                      {spec.kind === 'blanks' && (
                        <span className="text-amber-300 font-medium">
                          黄色高亮处（____①____ 等）即为需补全的代码位置
                        </span>
                      )}
                    </div>
                    <pre
                      className="p-3 sm:p-4 text-slate-100 text-[11px] sm:text-xs font-mono leading-relaxed overflow-x-auto"
                      style={{ fontVariantLigatures: 'none' }}
                    >
                      <code>{renderHighlightedBlanks(question.code_snippet, 'code')}</code>
                    </pre>
                  </div>
                )}

                {/* Interactive Answer Area (Answer stays strictly hidden before submit) */}
                <div className="p-3 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                  <div className="text-xs font-semibold text-slate-800">
                    {spec.kind === 'multi_choice'
                      ? '本题为多选题 · 请勾选所有符合条件的选项'
                      : spec.kind === 'choice'
                        ? '请先独立推演并选择正确选项'
                        : `请对照上方高亮空位逐空作答（共 ${spec.blanks.length} 空）`}
                  </div>

                  {spec.kind === 'choice' || spec.kind === 'multi_choice' ? (
                    question.options && question.options.length === 4 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => {
                          const isPicked =
                            spec.kind === 'multi_choice'
                              ? multiSelectedSet.has(letter)
                              : draft.selectedOption === letter;
                          const optText = question.options?.[idx] ?? '';
                          return (
                            <button
                              key={letter}
                              type="button"
                              onClick={() => {
                                if (spec.kind === 'multi_choice') {
                                  toggleMultiOption(letter);
                                } else {
                                  setDraft(question.id, {
                                    ...draft,
                                    selectedOption: isPicked ? undefined : letter,
                                  });
                                }
                              }}
                              className={`flex items-start gap-2.5 p-3 text-left rounded-lg border transition-colors ${
                                isPicked
                                  ? 'bg-blue-50 text-blue-950 border-blue-600 ring-1 ring-blue-600'
                                  : 'bg-white text-slate-800 border-slate-300 hover:border-blue-400 hover:bg-blue-50/30'
                              }`}
                            >
                              <span
                                className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-mono font-bold shrink-0 mt-0.5 ${
                                  isPicked
                                    ? 'bg-blue-700 text-white'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {letter}
                              </span>
                              <span
                                className="text-xs leading-relaxed font-mono whitespace-pre-wrap break-words"
                                style={{ fontVariantLigatures: 'none' }}
                              >
                                {optText}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-4 gap-2 max-w-md">
                          {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                            const isPicked =
                              spec.kind === 'multi_choice'
                                ? multiSelectedSet.has(letter)
                                : draft.selectedOption === letter;
                            return (
                              <button
                                key={letter}
                                type="button"
                                onClick={() => {
                                  if (spec.kind === 'multi_choice') {
                                    toggleMultiOption(letter);
                                  } else {
                                    setDraft(question.id, {
                                      ...draft,
                                      selectedOption: isPicked ? undefined : letter,
                                    });
                                  }
                                }}
                                className={`py-2.5 text-sm font-mono font-bold rounded-lg border transition-colors ${
                                  isPicked
                                    ? 'bg-blue-700 text-white border-blue-700'
                                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-500 hover:text-blue-700'
                                }`}
                              >
                                {letter}
                              </button>
                            );
                          })}
                        </div>

                        {spec.kind === 'choice' && (
                          <div className="max-w-lg space-y-1">
                            <label
                              htmlFor={`choice-note-${question.id}`}
                              className="block text-[11px] text-slate-500"
                            >
                              也可直接填写关键结论/数值（可选，如 4、22、R、a[16]）：
                            </label>
                            <input
                              id={`choice-note-${question.id}`}
                              type="text"
                              value={draft.inputs[0] ?? ''}
                              onChange={(e) =>
                                setDraft(question.id, {
                                  ...draft,
                                  inputs: [e.target.value],
                                })
                              }
                              placeholder="输入你的推导结论..."
                              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600"
                            />
                          </div>
                        )}
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {spec.blanks.map((blank, bIdx) => {
                        const matchState = gradeSnapshot?.blankMatches?.[bIdx];
                        return (
                          <div key={bIdx} className="space-y-1">
                            <label
                              htmlFor={`blank-${question.id}-${bIdx}`}
                              className="flex items-center justify-between text-xs font-medium text-slate-700"
                            >
                              <span>{blank.label}</span>
                              {isSubmitted && matchState !== undefined && (
                                <span
                                  className={
                                    matchState
                                      ? 'text-emerald-700 font-semibold'
                                      : 'text-amber-700 font-semibold'
                                  }
                                >
                                  {matchState ? '匹配参考答案' : '请对照核对'}
                                </span>
                              )}
                            </label>
                            <input
                              id={`blank-${question.id}-${bIdx}`}
                              type="text"
                              value={draft.inputs[bIdx] ?? ''}
                              onChange={(e) => {
                                const nextInputs = [...draft.inputs];
                                nextInputs[bIdx] = e.target.value;
                                setDraft(question.id, { ...draft, inputs: nextInputs });
                              }}
                              placeholder={blank.placeholder}
                              className={`w-full px-3 py-2 text-xs font-mono rounded-lg border bg-white focus:border-blue-600 ${
                                isSubmitted && matchState === true
                                  ? 'border-emerald-400 bg-emerald-50/40'
                                  : isSubmitted && matchState === false
                                    ? 'border-amber-400 bg-amber-50/40'
                                    : 'border-slate-300'
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {validationMsg && (
                    <p className="text-xs font-medium text-red-700">{validationMsg}</p>
                  )}

                  {/* Action Row: Submit + Reset + Load Preset to Lab */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSubmit(question)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {isSubmitted ? '重新提交核对' : '提交核对'}
                      </button>

                      {isSubmitted && (
                        <button
                          type="button"
                          onClick={() => handleReset(question)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          重新隐藏作答
                        </button>
                      )}
                    </div>

                    {/* Core Highlight: Practice <-> Interactive Lab Preset Linkage */}
                    {hasVisualization ? (
                      <button
                        type="button"
                        onClick={() =>
                          onLoadPresetToLab({
                            questionId: question.id,
                            questionTitle: question.title,
                            yearExam: question.year_exam,
                            questionNo: question.question_no,
                            examModuleId: moduleSpec.id,
                            presetParams: question.preset_params,
                            nonce: Date.now(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        载入实验室模拟
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="该模块可视化动画正在完善中，当前可正常刷题与复盘"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-400 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed whitespace-nowrap"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        即将支持联动
                      </button>
                    )}
                  </div>
                </div>

                {/* Revealed Feedback, Step-by-Step Analysis & Common Traps (ONLY after submit!) */}
                {isSubmitted && gradeSnapshot && (
                  <div className="space-y-3 pt-1">
                    {/* Grading Result & Reference Answer */}
                    <div
                      className={`p-4 rounded-xl border text-xs space-y-2.5 ${
                        gradeSnapshot.isCorrect
                          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                          : 'bg-red-50/70 border-red-200 text-red-950'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {gradeSnapshot.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                          )}
                          <span>{gradeSnapshot.feedbackText}</span>
                        </div>

                        {/* Manual Dual-Track Status Toggle */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleManualStatus(question, 'mastered')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors ${
                              status === 'mastered'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'
                            }`}
                          >
                            <BookmarkCheck className="w-3 h-3" />
                            标为已掌握
                          </button>
                          <button
                            type="button"
                            onClick={() => handleManualStatus(question, 'review')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors ${
                              status === 'review'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-50'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            加入待复盘
                          </button>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-white/80 border border-slate-200/80 font-mono text-xs text-slate-900">
                        <span className="font-sans font-semibold text-slate-500 mr-1.5">
                          官方参考答案：
                        </span>
                        {question.answer}
                      </div>
                    </div>

                    {/* Interactive Animated Step-by-Step Visual Analysis */}
                    {(() => {
                      const primarySeq = buildExamExplanationSequence(question, moduleSpec.id);
                      const hasCode = question.code_snippet.trim().length > 0;
                      const isAlreadyPyExec =
                        primarySeq.steps[0]?.visual.kind === 'python_exec';
                      const pySeq =
                        !isAlreadyPyExec && hasCode
                          ? buildPythonExecutionSequence(question, moduleSpec.id)
                          : undefined;
                      return (
                        <AnimatedExplanationTheater
                          sequence={primarySeq}
                          altSequence={pySeq}
                          primaryLabel="算法结构图解"
                          altLabel="Python 执行步进"
                          fullText={question.step_by_step_analysis}
                          accent="blue"
                        />
                      );
                    })()}

                    {/* Prominent Examiner Trap Warning Card */}
                    <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-300 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-amber-900">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>命题人易错陷阱</span>
                      </div>
                      <p className="text-amber-950 leading-relaxed">{question.common_traps}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <nav
              aria-label="真题列表分页"
              className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="text-xs text-slate-600">
                第 <strong className="font-mono text-slate-900">{safePage}</strong> / {totalPages} 页 · 当前显示第{' '}
                <span className="font-mono">
                  {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, visibleItems.length)}
                </span>{' '}
                题（共 {visibleItems.length} 题）
              </span>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage(Math.max(1, safePage - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  上一页
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPage(p);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-w-[30px] px-2 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors ${
                      p === safePage
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage(Math.min(totalPages, safePage + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  下一页
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
