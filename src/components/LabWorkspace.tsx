import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  BookOpen,
  FlaskConical,
  ClipboardCheck,
  ArrowRight,
  GraduationCap,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LabId, SYLLABUS_MODULES } from '../lib/syllabusData';
import { LAB_PRACTICE_QUESTIONS } from '../lib/practiceData';
import { evaluateLabMastery } from '../lib/practiceEngine';
import {
  ExamProgressMap,
  ExamQuestionStatus,
  LabPresetPayload,
  getExamModulesForLab,
  getFrequencyBadgeForLab,
} from '../lib/examLabEngine';
import { EncodingLab } from './labs/EncodingLab';
import { PythonLab } from './labs/PythonLab';
import { AlgorithmsLab } from './labs/AlgorithmsLab';
import { DataStructuresLab } from './labs/DataStructuresLab';
import { BinaryTreeLab } from './labs/BinaryTreeLab';
import { NetworkLab } from './labs/NetworkLab';
import { ThreeViewLab } from './labs/ThreeViewLab';
import { MechanicsLab } from './labs/MechanicsLab';
import { ControlSystemLab } from './labs/ControlSystemLab';
import { ElectronicsLab } from './labs/ElectronicsLab';
import { LogicGateLab } from './labs/LogicGateLab';
import { TwoPointersWindowLab } from './labs/TwoPointersWindowLab';
import { RecursionStateMachineLab } from './labs/RecursionStateMachineLab';
import { StringCryptoDataLab } from './labs/StringCryptoDataLab';
import { PandasLab } from './labs/PandasLab';
import { LabPracticePanel } from './LabPracticePanel';
import { ExamRealPracticePanel } from './ExamRealPracticePanel';

export type WorkspaceMode = 'lab' | 'practice' | 'exam';

interface LabWorkspaceProps {
  activeLabId: LabId;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  masteredLabs: LabId[];
  practiceAnswers: Record<string, number>;
  examProgress: ExamProgressMap;
  activeExamPreset: LabPresetPayload | null;
  focusExamQuestionId: string | null;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onResetLabPractice: (labId: LabId) => void;
  onUpdateExamProgress: (
    questionId: string,
    patch: {
      status: ExamQuestionStatus;
      selectedOption?: string;
      inputs: string[];
      submitted: boolean;
      isAutoCorrect?: boolean;
    }
  ) => void;
  onResetExamQuestion: (questionId: string) => void;
  onLoadExamPreset: (payload: LabPresetPayload) => void;
  onClearExamPreset: () => void;
  onSelectLab: (id: LabId, targetMode?: WorkspaceMode) => void;
  onToggleMastered: (id: LabId) => void;
  onBackToOverview: () => void;
}

export function LabWorkspace({
  activeLabId,
  mode,
  onModeChange,
  masteredLabs,
  practiceAnswers,
  examProgress,
  activeExamPreset,
  focusExamQuestionId,
  onSelectAnswer,
  onResetLabPractice,
  onUpdateExamProgress,
  onResetExamQuestion,
  onLoadExamPreset,
  onClearExamPreset,
  onSelectLab,
  onToggleMastered,
  onBackToOverview,
}: LabWorkspaceProps) {
  const activeMod =
    SYLLABUS_MODULES.find((m) => m.id === activeLabId) ?? SYLLABUS_MODULES[0];
  const isMastered = masteredLabs.includes(activeMod.id);
  const isSkeleton = Boolean(activeMod.isSkeleton);
  const [mobileSwitcherOpen, setMobileSwitcherOpen] = useState(false);

  const itModules = SYLLABUS_MODULES.filter((m) => m.subject === 'it');
  const gtModules = SYLLABUS_MODULES.filter((m) => m.subject === 'gt');

  const activeReport = useMemo(
    () => evaluateLabMastery(activeMod.id, LAB_PRACTICE_QUESTIONS, practiceAnswers),
    [activeMod.id, practiceAnswers]
  );

  const linkedExamModules = useMemo(
    () => getExamModulesForLab(activeMod.id),
    [activeMod.id]
  );

  const examStats = useMemo(() => {
    let total = 0;
    let mastered = 0;
    let review = 0;
    for (const mod of linkedExamModules) {
      for (const q of mod.typical_questions) {
        total += 1;
        const st = examProgress[q.id]?.status;
        if (st === 'mastered') mastered += 1;
        else if (st === 'review') review += 1;
      }
    }
    return { total, mastered, review };
  }, [linkedExamModules, examProgress]);

  const effectiveMode: WorkspaceMode =
    mode === 'practice' && isSkeleton
      ? 'exam'
      : mode === 'exam' && linkedExamModules.length === 0
        ? 'lab'
        : mode;

  const renderLab = () => {
    switch (activeMod.id) {
      case 'encoding':
        return <EncodingLab />;
      case 'python':
        return <PythonLab />;
      case 'algorithms':
        return (
          <AlgorithmsLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'datastructures':
        return (
          <DataStructuresLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'binarytree':
        return (
          <BinaryTreeLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'network':
        return <NetworkLab />;
      case 'two_pointers_window_interval':
        return (
          <TwoPointersWindowLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'recursion_statemachine_tournament':
        return (
          <RecursionStateMachineLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'string_crypto_data':
        return (
          <StringCryptoDataLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'pandas':
        return (
          <PandasLab
            examPreset={activeExamPreset}
            onClearPreset={onClearExamPreset}
          />
        );
      case 'threeview':
        return <ThreeViewLab />;
      case 'mechanics':
        return <MechanicsLab />;
      case 'control':
        return <ControlSystemLab />;
      case 'electronics':
        return <ElectronicsLab />;
      case 'logic':
        return <LogicGateLab />;
    }
  };

  const getItButtonToneClass = (active: boolean, freqTone?: 'red' | 'amber' | 'blue') => {
    if (active) return 'bg-blue-700 text-white border-blue-700 shadow-xs';
    if (freqTone === 'red') {
      return 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100 hover:border-rose-300';
    }
    if (freqTone === 'amber') {
      return 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 hover:border-amber-300';
    }
    if (freqTone === 'blue') {
      return 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100 hover:border-sky-300';
    }
    return 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300';
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Mobile Compact Lab Switcher (Reclaims ~300px above the fold on smartphones) */}
      <div className="md:hidden bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            考纲
          </button>

          <button
            type="button"
            onClick={() => setMobileSwitcherOpen((v) => !v)}
            aria-expanded={mobileSwitcherOpen}
            className="flex-1 min-w-0 inline-flex items-center justify-between gap-2 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <span className="truncate">
              切换专题：
              <span className={activeMod.subject === 'it' ? 'text-blue-700' : 'text-teal-700'}>
                {activeMod.shortTitle}
              </span>
            </span>
            {mobileSwitcherOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
            )}
          </button>
        </div>

        {/* Single-row swipeable quick-jump strip when collapsed */}
        {!mobileSwitcherOpen && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {SYLLABUS_MODULES.map((m) => {
              const active = m.id === activeMod.id;
              const isIT = m.subject === 'it';
              const freqBadge = isIT ? getFrequencyBadgeForLab(m.id) : null;
              return (
                <button
                  key={m.id}
                  type="button"
                  title={freqBadge ? `${m.shortTitle}（${freqBadge.shortLabel}考点）` : m.shortTitle}
                  onClick={() => onSelectLab(m.id, 'lab')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isIT
                      ? getItButtonToneClass(active, freqBadge?.tone)
                      : active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {m.shortTitle}
                </button>
              );
            })}
          </div>
        )}

        {/* Expanded Categorized Lab Picker on Mobile */}
        {mobileSwitcherOpen && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="text-[11px] font-semibold text-blue-700">
                  信息技术（{itModules.length} 专题 · 由易到难）
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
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
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-100 border border-slate-300" />
                    基础
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {itModules.map((m) => {
                  const active = m.id === activeMod.id;
                  const freqBadge = getFrequencyBadgeForLab(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      title={freqBadge ? `${m.shortTitle}（${freqBadge.shortLabel}考点）` : m.shortTitle}
                      onClick={() => {
                        onSelectLab(m.id, 'lab');
                        setMobileSwitcherOpen(false);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${getItButtonToneClass(
                        active,
                        freqBadge?.tone
                      )}`}
                    >
                      <span>{m.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-teal-700">通用技术（{gtModules.length} 专题）</div>
              <div className="flex flex-wrap gap-1.5">
                {gtModules.map((m) => {
                  const active = m.id === activeMod.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onSelectLab(m.id, 'lab');
                        setMobileSwitcherOpen(false);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {m.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop Quick Lab Switcher Strip (Easy -> Hard, Color-Coded by Exam Frequency) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回考纲总览
          </button>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
            <span>信息技术由易到难排列 · 底色区分考频：</span>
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
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-100 border border-slate-300" />
              基础常考
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-blue-700 w-16 shrink-0 whitespace-nowrap">
              信息技术：
            </span>
            {itModules.map((m) => {
              const active = m.id === activeMod.id;
              const done = masteredLabs.includes(m.id);
              const freqBadge = getFrequencyBadgeForLab(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  title={freqBadge ? `${m.shortTitle}（${freqBadge.shortLabel}考点）` : `${m.shortTitle}（基础常考）`}
                  onClick={() => onSelectLab(m.id, 'lab')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${getItButtonToneClass(
                    active,
                    freqBadge?.tone
                  )}`}
                >
                  {done && (
                    <CheckCircle2
                      className={`w-3 h-3 ${active ? 'text-blue-200' : 'text-emerald-600'}`}
                    />
                  )}
                  <span>{m.shortTitle}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-teal-700 w-16 shrink-0 whitespace-nowrap">
              通用技术：
            </span>
            {gtModules.map((m) => {
              const active = m.id === activeMod.id;
              const done = masteredLabs.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectLab(m.id, 'lab')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {done && (
                    <CheckCircle2
                      className={`w-3 h-3 ${active ? 'text-teal-200' : 'text-emerald-600'}`}
                    />
                  )}
                  {m.shortTitle}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Module Title, Mode Switcher (实验台 vs 练一练 vs 真题实战), & Mastery Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
            <span
              className={
                activeMod.subject === 'it'
                  ? 'font-semibold text-blue-700'
                  : 'font-semibold text-teal-700'
              }
            >
              {activeMod.subjectLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeMod.book}</span>
            <span aria-hidden="true">·</span>
            <span>{activeMod.examWeight}</span>
            {!isSkeleton && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">
                  掌握度：{activeReport.levelLabel} ({activeReport.masteryPercent}%)
                </span>
              </>
            )}
            {linkedExamModules.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-blue-700">
                  高考真题：{examStats.mastered}/{examStats.total} 已掌握
                </span>
              </>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {activeMod.title}
          </h1>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto shrink-0">
          {/* Mode Switcher */}
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg max-w-full overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="当前专题学习模式"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === 'lab'}
              onClick={() => onModeChange('lab')}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                effectiveMode === 'lab'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              {isSkeleton ? '实验骨架与参数' : '动态实验台'}
            </button>

            {!isSkeleton && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === 'practice'}
                onClick={() => onModeChange('practice')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  effectiveMode === 'practice'
                    ? activeMod.subject === 'it'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>
                  练一练 ({activeReport.correctCount}/{activeReport.totalCount})
                </span>
              </button>
            )}

            {linkedExamModules.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === 'exam'}
                onClick={() => onModeChange('exam')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  effectiveMode === 'exam'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>
                  真题实战·练一练 ({examStats.mastered}/{examStats.total})
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleMastered(activeMod.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isMastered
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isMastered ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <Circle className="w-4 h-4 text-slate-400" />
            )}
            {isMastered ? '已掌握' : '标记掌握'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      {effectiveMode === 'lab' && (
        <>
          <div>{renderLab()}</div>

          {/* Inline Call-to-Practice Strip */}
          {!isSkeleton && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900">
                  学完「{activeMod.shortTitle}」了？立刻做一套练习检验掌握程度
                </div>
                <p className="text-xs text-slate-500">
                  阶梯练一练当前进度：{activeReport.levelLabel} · 答对 {activeReport.correctCount}/
                  {activeReport.totalCount} 题
                  {linkedExamModules.length > 0 &&
                    ` ｜ 高考真题库已关联 ${examStats.total} 道原题（支持参数一键载入实验台）`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                {linkedExamModules.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onModeChange('exam');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    刷历年高考真题 ({examStats.mastered}/{examStats.total})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onModeChange('practice');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap ${
                    activeMod.subject === 'it'
                      ? 'bg-blue-700 hover:bg-blue-800'
                      : 'bg-teal-700 hover:bg-teal-800'
                  }`}
                >
                  进入本节练一练
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          )}

          {/* Linked Real-Exam Core Principles Deck (for reused labs mapped to exam_lab_data.json) */}
          {!isSkeleton && linkedExamModules.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <GraduationCap className="w-4 h-4 text-blue-700" />
                  <span>2015–2026 高考真题核心规律（关联模型库）</span>
                </div>
                <span className="text-xs text-slate-500">
                  {linkedExamModules.map((m) => m.module_name).join(' / ')}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {linkedExamModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{mod.module_name}</span>
                      <span className="text-[11px] font-medium text-blue-700">
                        {mod.exam_frequency.level}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {mod.exam_frequency.recent_trend}
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                      {mod.core_principles.map((p, idx) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Existing High-Frequency Exam Keypoints Deck (Preserved Intact) */}
          {!isSkeleton && (
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <BookOpen className="w-4 h-4 text-slate-500" />
                <span>浙江选考核心考点速记</span>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                {activeMod.keypoints.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {effectiveMode === 'practice' && !isSkeleton && (
        <LabPracticePanel
          labId={activeMod.id}
          labTitle={activeMod.title}
          subject={activeMod.subject}
          answers={practiceAnswers}
          onSelectAnswer={onSelectAnswer}
          onResetLabPractice={onResetLabPractice}
          onBackToLab={() => onModeChange('lab')}
        />
      )}

      {effectiveMode === 'exam' && linkedExamModules.length > 0 && (
        <ExamRealPracticePanel
          modules={linkedExamModules}
          progressMap={examProgress}
          onUpdateProgress={onUpdateExamProgress}
          onResetQuestion={onResetExamQuestion}
          onLoadPresetToLab={onLoadExamPreset}
          focusQuestionId={focusExamQuestionId}
        />
      )}
    </div>
  );
}

