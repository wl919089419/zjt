import { ArrowRight, CheckCircle2, ClipboardCheck, GraduationCap, Search } from 'lucide-react';
import { useState, useMemo } from 'react';
import { LabId, SYLLABUS_MODULES, SubjectCategory } from '../lib/syllabusData';
import { LAB_PRACTICE_QUESTIONS } from '../lib/practiceData';
import { evaluateLabMastery, evaluateOverallPracticeSummary } from '../lib/practiceEngine';
import {
  ExamProgressMap,
  getExamModulesForLab,
  getFrequencyBadgeForLab,
  summarizeExamProgress,
} from '../lib/examLabEngine';
import { WorkspaceMode } from './LabWorkspace';

interface OverviewViewProps {
  subjectFilter: 'all' | SubjectCategory;
  onSubjectFilterChange: (next: 'all' | SubjectCategory) => void;
  masteredLabs: LabId[];
  practiceAnswers: Record<string, number>;
  examProgress: ExamProgressMap;
  onOpenLab: (id: LabId, mode?: WorkspaceMode) => void;
}

export function OverviewView({
  subjectFilter,
  onSubjectFilterChange,
  masteredLabs,
  practiceAnswers,
  examProgress,
  onOpenLab,
}: OverviewViewProps) {
  const [query, setQuery] = useState('');

  const filteredModules = SYLLABUS_MODULES.filter((m) => {
    const matchSubject = subjectFilter === 'all' || m.subject === subjectFilter;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.summary.toLowerCase().includes(q) ||
      m.book.toLowerCase().includes(q) ||
      m.keypoints.some((k) => k.toLowerCase().includes(q));
    return matchSubject && matchQuery;
  });

  const itTotal = SYLLABUS_MODULES.filter((m) => m.subject === 'it').length;
  const gtTotal = SYLLABUS_MODULES.filter((m) => m.subject === 'gt').length;

  const itMastered = SYLLABUS_MODULES.filter(
    (m) => m.subject === 'it' && masteredLabs.includes(m.id)
  ).length;
  const gtMastered = SYLLABUS_MODULES.filter(
    (m) => m.subject === 'gt' && masteredLabs.includes(m.id)
  ).length;

  const overallPractice = useMemo(
    () => evaluateOverallPracticeSummary(LAB_PRACTICE_QUESTIONS, practiceAnswers),
    [practiceAnswers]
  );

  const examSummary = useMemo(
    () => summarizeExamProgress(examProgress),
    [examProgress]
  );

  return (
    <div className="space-y-6 sm:space-y-10">
      {/* Editorial Hero Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-10 blueprint-dots">
        <div className="max-w-3xl space-y-3.5 sm:space-y-4">
          <div className="text-xs font-medium text-blue-700 tracking-wide">
            浙江省普通高中技术选考 · 信息技术 50分 + 通用技术 50分
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
            把枯燥的技术选考考纲，变成可拖拽、可单步调试的动态实验
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            紧扣浙江新高考技术考纲重难点：专为信息技术核心难点打造 Python 语法与数据结构可视化实验室，覆盖算法、链表、二叉树与三视图、受力、电子电路等全部专题，且每个实验均配备由易到难的“练一练”即时诊断掌握度。
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
            <button
              type="button"
              onClick={() => onOpenLab('python', 'lab')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              进入 Python 语法与数据结构实验台
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenLab('threeview', 'lab')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              体验通用技术 3D 三视图
            </button>
          </div>
        </div>

        {/* Clean 4-column Progress & Syllabus Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-slate-200/80">
          <div>
            <div className="text-xs text-slate-500">考纲动态实验与真题模型</div>
            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
              {SYLLABUS_MODULES.length}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                个专题 · {examSummary.total} 道真题
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">信息技术掌握进度</div>
            <div className="text-2xl font-mono font-bold text-blue-700 tabular-nums mt-1">
              {itMastered} / {itTotal}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">通用技术掌握进度</div>
            <div className="text-2xl font-mono font-bold text-teal-700 tabular-nums mt-1">
              {gtMastered} / {gtTotal}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">练一练 & 高考真题掌握</div>
            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
              {overallPractice.averageMasteryPercent}%{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                (真题 {examSummary.mastered}/{examSummary.total})
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar & Syllabus Grid */}
      <section className="space-y-5" aria-label="浙江省技术选考动态实验目录">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start max-w-full overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="学科筛选"
          >
            {(
              [
                ['all', `全部考纲 (${SYLLABUS_MODULES.length})`],
                ['it', `信息技术 (${itTotal})`],
                ['gt', `通用技术 (${gtTotal})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={subjectFilter === val}
                onClick={() => onSubjectFilterChange(val)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subjectFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden lg:flex items-center gap-2.5 text-[11px] text-slate-500">
              <span>底色考频：</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-100 border border-rose-300" />
                极高频
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-100 border border-amber-300" />
                高频
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-100 border border-sky-300" />
                中高频
              </span>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索知识点，如：Python、切片、链表、三视图..."
                aria-label="搜索考纲知识点"
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {filteredModules.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
            <div className="text-sm font-medium text-slate-800">未找到匹配的知识点</div>
            <p className="text-xs text-slate-500">请尝试搜索“Python”、“切片”、“二叉树”、“受力”或“555”</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredModules.map((mod, idx) => {
              const isMastered = masteredLabs.includes(mod.id);
              const isIT = mod.subject === 'it';
              const isSkeleton = Boolean(mod.isSkeleton);
              const report = evaluateLabMastery(mod.id, LAB_PRACTICE_QUESTIONS, practiceAnswers);
              const linkedExamMods = getExamModulesForLab(mod.id);
              const freqBadge = getFrequencyBadgeForLab(mod.id);

              let examTotal = 0;
              let examMastered = 0;
              for (const em of linkedExamMods) {
                for (const q of em.typical_questions) {
                  examTotal += 1;
                  if (examProgress[q.id]?.status === 'mastered') examMastered += 1;
                }
              }

              const cardToneClass = isSkeleton
                ? 'bg-white border-dashed border-slate-300 hover:border-blue-400'
                : isIT && freqBadge?.tone === 'red'
                  ? 'bg-rose-50/55 border-rose-200/90 hover:border-rose-300'
                  : isIT && freqBadge?.tone === 'amber'
                    ? 'bg-amber-50/55 border-amber-200/90 hover:border-amber-300'
                    : isIT && freqBadge?.tone === 'blue'
                      ? 'bg-sky-50/55 border-sky-200/90 hover:border-sky-300'
                      : 'bg-white border-slate-200 hover:border-slate-300';

              return (
                <article
                  key={mod.id}
                  title={isIT && freqBadge ? `${mod.title}（${freqBadge.shortLabel}考点）` : undefined}
                  className={`border rounded-xl p-4 sm:p-6 flex flex-col justify-between transition-colors ${cardToneClass}`}
                >
                  <div className="space-y-3">
                    {/* Unboxed clean metadata line */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-500 truncate">
                        <span className={isIT ? 'font-semibold text-blue-700' : 'font-semibold text-teal-700'}>
                          {mod.subjectLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{mod.book}</span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 ${
                          isMastered || report.level === 'mastered'
                            ? 'text-emerald-700'
                            : isSkeleton
                              ? examMastered > 0
                                ? 'text-blue-700'
                                : 'text-slate-500'
                              : report.answeredCount > 0
                                ? 'text-blue-700'
                                : 'text-slate-400'
                        }`}
                      >
                        {(isMastered || report.level === 'mastered') && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {isSkeleton
                          ? `骨架 · 真题 ${examMastered}/${examTotal}`
                          : isMastered && report.level !== 'mastered'
                            ? `已掌握 · 练一练 ${report.correctCount}/${report.totalCount}`
                            : report.answeredCount > 0
                              ? `${report.levelLabel} · ${report.correctCount}/${report.totalCount}`
                              : '练一练 未测试'}
                      </span>
                    </div>

                    <h2 className="text-lg font-semibold text-slate-900 leading-snug">
                      {String(idx + 1).padStart(2, '0')}. {mod.title}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed">{mod.summary}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">{mod.examWeight}</span>
                    <div className="flex items-center gap-3.5">
                      {examTotal > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenLab(mod.id, 'exam')}
                          aria-label={`进入「${mod.title}」真题实战`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          真题 ({examMastered}/{examTotal})
                        </button>
                      )}
                      {!isSkeleton && (
                        <button
                          type="button"
                          onClick={() => onOpenLab(mod.id, 'practice')}
                          aria-label={`进入「${mod.title}」练一练`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          练一练 ({report.correctCount}/{report.totalCount})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenLab(mod.id, 'lab')}
                        aria-label={`进入「${mod.title}」动态实验`}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isIT
                            ? 'text-blue-700 hover:text-blue-900'
                            : 'text-teal-700 hover:text-teal-900'
                        }`}
                      >
                        {isSkeleton ? '查看实验骨架' : '开始动态实验'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
