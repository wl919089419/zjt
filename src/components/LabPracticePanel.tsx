import { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  FlaskConical,
  Award,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { LabId } from '../lib/syllabusData';
import { LAB_PRACTICE_QUESTIONS } from '../lib/practiceData';
import {
  DifficultyTier,
  TIER_META,
  evaluateLabMastery,
  MasteryLevel,
} from '../lib/practiceEngine';
import { buildPracticeExplanationSequence } from '../lib/explanationVisualizer';
import { AnimatedExplanationTheater } from './AnimatedExplanationTheater';

interface LabPracticePanelProps {
  labId: LabId;
  labTitle: string;
  subject: 'it' | 'gt';
  answers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onResetLabPractice: (labId: LabId) => void;
  onBackToLab: () => void;
}

type PracticeFilter = 'all' | DifficultyTier | 'wrong';

const LEVEL_STYLE: Record<
  MasteryLevel,
  { container: string; text: string; bar: string }
> = {
  unstarted: {
    container: 'bg-slate-50 border-slate-200',
    text: 'text-slate-700',
    bar: 'bg-slate-300',
  },
  'needs-work': {
    container: 'bg-red-50/70 border-red-200',
    text: 'text-red-800',
    bar: 'bg-red-500',
  },
  'basic-passed': {
    container: 'bg-amber-50/70 border-amber-200',
    text: 'text-amber-900',
    bar: 'bg-amber-500',
  },
  proficient: {
    container: 'bg-blue-50/70 border-blue-200',
    text: 'text-blue-900',
    bar: 'bg-blue-600',
  },
  mastered: {
    container: 'bg-emerald-50/70 border-emerald-300',
    text: 'text-emerald-900',
    bar: 'bg-emerald-600',
  },
};

export function LabPracticePanel({
  labId,
  labTitle,
  subject,
  answers,
  onSelectAnswer,
  onResetLabPractice,
  onBackToLab,
}: LabPracticePanelProps) {
  const [tierFilter, setTierFilter] = useState<PracticeFilter>('all');

  const labQuestions = useMemo(
    () => LAB_PRACTICE_QUESTIONS.filter((q) => q.labId === labId),
    [labId]
  );

  const report = useMemo(
    () => evaluateLabMastery(labId, LAB_PRACTICE_QUESTIONS, answers),
    [labId, answers]
  );

  const visibleQuestions = useMemo(() => {
    if (tierFilter === 'all') return labQuestions;
    if (tierFilter === 'wrong') {
      return labQuestions.filter((q) => report.wrongQuestionIds.includes(q.id));
    }
    return labQuestions.filter((q) => q.tier === tierFilter);
  }, [labQuestions, tierFilter, report.wrongQuestionIds]);

  const accentBtn =
    subject === 'it'
      ? 'bg-blue-700 hover:bg-blue-800 text-white'
      : 'bg-teal-700 hover:bg-teal-800 text-white';

  const levelStyle = LEVEL_STYLE[report.level];

  return (
    <div className="space-y-6">
      {/* Progressive Mastery Assessment Dashboard */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span>本节练一练</span>
              <span aria-hidden="true">·</span>
              <span>由易到难三阶掌握度诊断</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">{labTitle} · 阶梯测评</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToLab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              返回实验台验证
            </button>
            <button
              type="button"
              onClick={() => {
                onResetLabPractice(labId);
                setTierFilter('all');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置本节练习
            </button>
          </div>
        </div>

        {/* 3-Tier Ladder + Mastery Score */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Overall Mastery Status Card */}
          <div className={`p-4 rounded-xl border ${levelStyle.container} space-y-2`}>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">综合掌握度</span>
              <span className={`inline-flex items-center gap-1 font-bold ${levelStyle.text}`}>
                {report.level === 'mastered' ? (
                  <Award className="w-3.5 h-3.5" />
                ) : report.level === 'needs-work' ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {report.levelLabel}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className={`text-2xl font-mono font-bold tabular-nums ${levelStyle.text}`}>
                {report.masteryPercent}%
              </span>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                答对 {report.correctCount} / {report.totalCount}
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/80 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${levelStyle.bar}`}
                style={{ width: `${report.masteryPercent}%` }}
              />
            </div>
          </div>

          {/* 3 Difficulty Tiers */}
          {(['basic', 'intermediate', 'challenge'] as const).map((tier, idx) => {
            const meta = TIER_META[tier];
            const stat = report.tiers[tier];
            const passed = stat.total > 0 && stat.correct === stat.total;
            return (
              <div
                key={tier}
                className={`p-4 rounded-xl border transition-colors ${
                  passed
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-slate-50/70 border-slate-200'
                } space-y-1.5`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">
                    Lv.{idx + 1} {meta.shortLabel}
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      passed ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {stat.correct}/{stat.total}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">{meta.description}</p>
                <div className="text-[11px] font-medium pt-0.5">
                  {passed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" />
                      本阶已通关
                    </span>
                  ) : stat.answered > 0 ? (
                    <span className="text-amber-700">
                      已作答 {stat.answered}/{stat.total}，待全对通关
                    </span>
                  ) : (
                    <span className="text-slate-400">尚未作答</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Personalized Diagnostic Banner */}
        <div className="px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <span>
            <strong className="text-slate-900">掌握度诊断：</strong>
            {report.diagnosticAdvice}
          </span>
          {report.wrongQuestionIds.length > 0 && tierFilter !== 'wrong' && (
            <button
              type="button"
              onClick={() => setTierFilter('wrong')}
              className="font-semibold text-red-700 hover:text-red-900 whitespace-nowrap"
            >
              仅看 {report.wrongQuestionIds.length} 道错题 →
            </button>
          )}
        </div>
      </section>

      {/* Difficulty Tier Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
          role="tablist"
          aria-label="练习难度筛选"
        >
          {(
            [
              ['all', `全部阶梯 (${labQuestions.length})`],
              ['basic', `第 1 阶·基础 (${report.tiers.basic.correct}/${report.tiers.basic.total})`],
              [
                'intermediate',
                `第 2 阶·进阶 (${report.tiers.intermediate.correct}/${report.tiers.intermediate.total})`,
              ],
              [
                'challenge',
                `第 3 阶·压轴 (${report.tiers.challenge.correct}/${report.tiers.challenge.total})`,
              ],
              ['wrong', `错题本 (${report.wrongQuestionIds.length})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              role="tab"
              aria-selected={tierFilter === val}
              onClick={() => setTierFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === val
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          支持点击任意选项即时批改与查看解析，重选可订正
        </span>
      </div>

      {/* Practice Question Cards */}
      {visibleQuestions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <div className="text-sm font-semibold text-slate-900">当前筛选下没有错题</div>
          <p className="text-xs text-slate-500">点击下方按钮查看全部阶梯练习或继续挑战压轴题。</p>
          <button
            type="button"
            onClick={() => setTierFilter('all')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg ${accentBtn}`}
          >
            查看全部阶梯练习
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.map((q) => {
            const globalIdx = labQuestions.findIndex((item) => item.id === q.id);
            const picked = answers[q.id];
            const isAnswered = picked !== undefined;
            const isCorrect = picked === q.correctIndex;
            const tierMeta = TIER_META[q.tier];

            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                {/* Clean Unboxed Metadata Header (Zero-Pill) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    <span
                      className={
                        q.tier === 'challenge'
                          ? 'font-semibold text-red-700'
                          : q.tier === 'intermediate'
                            ? 'font-semibold text-amber-700'
                            : 'font-semibold text-blue-700'
                      }
                    >
                      {tierMeta.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">第 {globalIdx + 1} 题</span>
                    <span aria-hidden="true">·</span>
                    <span>权重 {tierMeta.weight} 分</span>
                  </div>
                  {isAnswered && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isCorrect ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已通过
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          待订正
                        </>
                      )}
                    </span>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                  {q.title}
                </h3>

                {q.code && (
                  <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
                    <code>{q.code}</code>
                  </pre>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx);
                    const isSelected = picked === optIdx;
                    const isRightOpt = optIdx === q.correctIndex;

                    let optClass =
                      'bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-slate-50';
                    if (isAnswered) {
                      if (isRightOpt && isSelected) {
                        optClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
                      } else if (isSelected && !isRightOpt) {
                        optClass = 'bg-red-50 border-red-400 text-red-900';
                      } else if (isRightOpt) {
                        optClass = 'bg-emerald-50/50 border-emerald-300 text-emerald-900';
                      } else {
                        optClass = 'bg-white border-slate-200 text-slate-500 hover:border-slate-300';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => onSelectAnswer(q.id, optIdx)}
                        className={`text-left px-4 py-3 text-xs sm:text-sm rounded-lg border transition-colors flex items-start gap-2.5 ${optClass}`}
                      >
                        <span className="font-mono font-bold shrink-0">{letter}.</span>
                        <span className="leading-relaxed">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`p-4 rounded-lg border text-xs leading-relaxed space-y-1 ${
                      isCorrect
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-red-50/70 border-red-200 text-red-950'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>回答正确！</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-600" />
                          <span>
                            回答有误，正确答案是 {String.fromCharCode(65 + q.correctIndex)}（可直接点击正确选项完成订正）
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-slate-700">{q.explanation}</p>
                    <AnimatedExplanationTheater
                      sequence={buildPracticeExplanationSequence(q)}
                      accent={subject === 'it' ? 'blue' : 'teal'}
                      compact
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Completion Summary Bar */}
      {report.answeredCount === report.totalCount && report.totalCount > 0 && (
        <section
          className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${levelStyle.container}`}
        >
          <div className="space-y-1">
            <div className={`text-sm font-bold flex items-center gap-1.5 ${levelStyle.text}`}>
              <Award className="w-4 h-4 shrink-0" />
              <span>
                本节 {report.totalCount} 道阶梯题已全部作答 · 掌握度 {report.masteryPercent}%（{report.levelLabel}）
              </span>
            </div>
            <p className="text-xs text-slate-700">{report.diagnosticAdvice}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              查看顶部三阶雷达
            </button>
            <button
              type="button"
              onClick={onBackToLab}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap ${accentBtn}`}
            >
              返回实验台巩固
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
