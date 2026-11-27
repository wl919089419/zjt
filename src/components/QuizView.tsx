import { useState } from 'react';
import { CheckCircle2, XCircle, FlaskConical, RotateCcw } from 'lucide-react';
import {
  EXAM_QUIZ_QUESTIONS,
  LabId,
  SubjectCategory,
  SYLLABUS_MODULES,
} from '../lib/syllabusData';

interface QuizViewProps {
  onJumpToLab: (labId: LabId) => void;
}

export function QuizView({ onJumpToLab }: QuizViewProps) {
  const [filter, setFilter] = useState<'all' | SubjectCategory>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const questions = EXAM_QUIZ_QUESTIONS.filter(
    (q) => filter === 'all' || q.subject === filter
  );

  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  const handleSelect = (qId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Score Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">浙江技术选考仿真题实战演练</h1>
          <p className="text-xs text-slate-500">
            覆盖进制编码、算法数据结构、三视图、受力分析、控制系统与电子控制高频原题型，每题支持一键跳转对应实验台验证
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-slate-500">当前答题正确率</div>
            <div className="text-xl font-mono font-bold text-blue-700 tabular-nums">
              {correctCount} / {answeredCount}
              <span className="text-xs font-sans font-normal text-slate-500 ml-1">
                （共 {questions.length} 题）
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAnswers({})}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重新作答
          </button>
        </div>
      </div>

      {/* Subject Filter */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg" role="tablist" aria-label="题库学科筛选">
        {(
          [
            ['all', `综合套题 (${EXAM_QUIZ_QUESTIONS.length})`],
            ['it', `信息技术 (${EXAM_QUIZ_QUESTIONS.filter((q) => q.subject === 'it').length})`],
            ['gt', `通用技术 (${EXAM_QUIZ_QUESTIONS.filter((q) => q.subject === 'gt').length})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            role="tab"
            aria-selected={filter === val}
            onClick={() => setFilter(val)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === val
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((q, index) => {
          const picked = answers[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect = picked === q.correctIndex;
          const linkedLab = SYLLABUS_MODULES.find((m) => m.id === q.labId);

          return (
            <article
              key={q.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div>
                  <span
                    className={
                      q.subject === 'it'
                        ? 'font-semibold text-blue-700'
                        : 'font-semibold text-teal-700'
                    }
                  >
                    {q.subject === 'it' ? '信息技术' : '通用技术'}
                  </span>
                  <span className="mx-1.5">·</span>
                  <span>第 {index + 1} 题</span>
                  {linkedLab && (
                    <>
                      <span className="mx-1.5">·</span>
                      <span>关联专题：{linkedLab.shortTitle}</span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToLab(q.labId)}
                  aria-label={`前往「${linkedLab?.shortTitle ?? '实验台'}」验证第 ${index + 1} 题`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  在实验室中动态验证
                </button>
              </div>

              <h2 className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                {q.title}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const letter = String.fromCharCode(65 + optIdx);
                  const isSelected = picked === optIdx;
                  const isRightOpt = optIdx === q.correctIndex;

                  let optClass =
                    'bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-slate-50';
                  if (isAnswered) {
                    if (isRightOpt) {
                      optClass = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-medium';
                    } else if (isSelected && !isRightOpt) {
                      optClass = 'bg-red-50 border-red-400 text-red-900';
                    } else {
                      optClass = 'bg-white border-slate-200 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelect(q.id, optIdx)}
                      className={`text-left px-4 py-3 text-xs sm:text-sm rounded-lg border transition-colors flex items-start gap-2.5 ${optClass}`}
                    >
                      <span className="font-mono font-bold shrink-0">{letter}.</span>
                      <span>{opt}</span>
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
                          回答有误，正确答案是 {String.fromCharCode(65 + q.correctIndex)}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-slate-700">{q.explanation}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
