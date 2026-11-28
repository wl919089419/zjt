import { useState, useEffect, useMemo } from 'react';
import { Menu, X, BookMarked, LayoutGrid, FlaskConical, Code2 } from 'lucide-react';
import { LabId, SubjectCategory } from './lib/syllabusData';
import { LAB_PRACTICE_QUESTIONS } from './lib/practiceData';
import { evaluateLabMastery } from './lib/practiceEngine';
import {
  ExamProgressMap,
  ExamQuestionStatus,
  LabPresetPayload,
  summarizeExamProgress,
} from './lib/examLabEngine';
import { OverviewView } from './components/OverviewView';
import { LabWorkspace, WorkspaceMode } from './components/LabWorkspace';
import { ExamProgressDrawer } from './components/ExamProgressDrawer';

type AppPage = 'overview' | 'lab';

const MASTERED_STORAGE_KEY = 'zjt_mastered_labs_v1';
const PRACTICE_STORAGE_KEY = 'zjt_practice_answers_v1';
const EXAM_PROGRESS_STORAGE_KEY = 'zjt_exam_practice_progress_v1';

function loadMasteredLabs(): LabId[] {
  try {
    const raw = window.localStorage.getItem(MASTERED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LabId[]) : [];
  } catch {
    return [];
  }
}

function loadPracticeAnswers(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(PRACTICE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function loadExamProgress(): ExamProgressMap {
  try {
    const raw = window.localStorage.getItem(EXAM_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ExamProgressMap) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [page, setPage] = useState<AppPage>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'lab';
    }
    return 'overview';
  });
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectCategory>('all');
  const [activeLabId, setActiveLabId] = useState<LabId>('python');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('lab');
  const [masteredLabs, setMasteredLabs] = useState<LabId[]>(() => loadMasteredLabs());
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, number>>(() =>
    loadPracticeAnswers()
  );
  const [examProgress, setExamProgress] = useState<ExamProgressMap>(() => loadExamProgress());
  const [activeExamPreset, setActiveExamPreset] = useState<LabPresetPayload | null>(null);
  const [focusExamQuestionId, setFocusExamQuestionId] = useState<string | null>(null);
  const [progressDrawerOpen, setProgressDrawerOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const examSummary = useMemo(() => summarizeExamProgress(examProgress), [examProgress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(masteredLabs));
    } catch {
      // Ignore storage quota errors
    }
  }, [masteredLabs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(practiceAnswers));
    } catch {
      // Ignore storage quota errors
    }
  }, [practiceAnswers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EXAM_PROGRESS_STORAGE_KEY, JSON.stringify(examProgress));
    } catch {
      // Ignore storage quota errors
    }
  }, [examProgress]);

  const openLab = (labId: LabId, targetMode: WorkspaceMode = 'lab') => {
    if (labId !== activeLabId) {
      setActiveExamPreset(null);
      setFocusExamQuestionId(null);
    }
    setActiveLabId(labId);
    setWorkspaceMode(targetMode);
    setPage('lab');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateExamProgress = (
    questionId: string,
    patch: {
      status: ExamQuestionStatus;
      selectedOption?: string;
      inputs: string[];
      submitted: boolean;
      isAutoCorrect?: boolean;
    }
  ) => {
    setExamProgress((prev) => ({
      ...prev,
      [questionId]: {
        ...patch,
        updatedAt: Date.now(),
      },
    }));
  };

  const handleResetExamQuestion = (questionId: string) => {
    setExamProgress((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleLoadExamPreset = (payload: LabPresetPayload) => {
    setActiveExamPreset(payload);
    setWorkspaceMode('lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToExamQuestion = (labId: LabId, questionId: string) => {
    setActiveLabId(labId);
    setWorkspaceMode('exam');
    setFocusExamQuestionId(questionId);
    setPage('lab');
    setMobileMenuOpen(false);
  };

  const toggleMastered = (labId: LabId) => {
    setMasteredLabs((prev) =>
      prev.includes(labId) ? prev.filter((id) => id !== labId) : [...prev, labId]
    );
  };

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    setPracticeAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIndex };
      const q = LAB_PRACTICE_QUESTIONS.find((item) => item.id === questionId);
      if (q) {
        const report = evaluateLabMastery(q.labId, LAB_PRACTICE_QUESTIONS, next);
        if (report.level === 'mastered') {
          setMasteredLabs((mPrev) => (mPrev.includes(q.labId) ? mPrev : [...mPrev, q.labId]));
        }
      }
      return next;
    });
  };

  const handleResetLabPractice = (labId: LabId) => {
    const labQuestionIds = new Set(
      LAB_PRACTICE_QUESTIONS.filter((q) => q.labId === labId).map((q) => q.id)
    );
    setPracticeAnswers((prev) => {
      const next: Record<string, number> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!labQuestionIds.has(k)) {
          next[k] = v;
        }
      }
      return next;
    });
  };

  const goToOverview = (filter: 'all' | SubjectCategory) => {
    setSubjectFilter(filter);
    setPage('overview');
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-3.5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => goToOverview('all')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            浙技通
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="主导航"
          >
            <button
              type="button"
              onClick={() => goToOverview('all')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                page === 'overview' && subjectFilter === 'all'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              考纲图谱
            </button>
            <button
              type="button"
              onClick={() => goToOverview('it')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                page === 'overview' && subjectFilter === 'it'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              信息技术
            </button>
            <button
              type="button"
              onClick={() => goToOverview('gt')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                page === 'overview' && subjectFilter === 'gt'
                  ? 'border-teal-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              通用技术
            </button>
            <button
              type="button"
              onClick={() => openLab('python', 'lab')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                page === 'lab' && activeLabId === 'python'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Python 语法
            </button>
          </nav>

          {/* Zone 3: Global Exam Progress Drawer + Primary Action + Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setProgressDrawerOpen(true)}
              aria-label="打开错题本与真题刷题进度"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <BookMarked className="w-3.5 h-3.5 text-blue-700" />
              <span>错题本</span>
              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                {examSummary.review > 0
                  ? `${examSummary.review}待复盘`
                  : `${examSummary.mastered}/${examSummary.total}`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openLab(activeLabId, 'lab')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              开始实验
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? '关闭导航菜单' : '打开导航菜单'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center min-h-[40px] min-w-[40px] text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
            aria-label="移动端主导航"
          >
            <button
              type="button"
              onClick={() => goToOverview('all')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              考纲图谱
            </button>
            <button
              type="button"
              onClick={() => goToOverview('it')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              信息技术实验室
            </button>
            <button
              type="button"
              onClick={() => goToOverview('gt')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              通用技术实验室
            </button>
            <button
              type="button"
              onClick={() => openLab('python', 'lab')}
              className="text-left px-3 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50 rounded-lg"
            >
              Python 语法与数据结构
            </button>
          </nav>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {page === 'overview' && (
          <OverviewView
            subjectFilter={subjectFilter}
            onSubjectFilterChange={setSubjectFilter}
            masteredLabs={masteredLabs}
            practiceAnswers={practiceAnswers}
            examProgress={examProgress}
            onOpenLab={openLab}
          />
        )}

        {page === 'lab' && (
          <LabWorkspace
            activeLabId={activeLabId}
            mode={workspaceMode}
            onModeChange={setWorkspaceMode}
            masteredLabs={masteredLabs}
            practiceAnswers={practiceAnswers}
            examProgress={examProgress}
            activeExamPreset={activeExamPreset}
            focusExamQuestionId={focusExamQuestionId}
            onSelectAnswer={handleSelectAnswer}
            onResetLabPractice={handleResetLabPractice}
            onUpdateExamProgress={handleUpdateExamProgress}
            onResetExamQuestion={handleResetExamQuestion}
            onLoadExamPreset={handleLoadExamPreset}
            onClearExamPreset={() => setActiveExamPreset(null)}
            onSelectLab={openLab}
            onToggleMastered={toggleMastered}
            onBackToOverview={() => goToOverview('all')}
          />
        )}
      </main>

      {/* Global Exam Wrong-Question Notebook & Progress Drawer */}
      <ExamProgressDrawer
        open={progressDrawerOpen}
        onClose={() => setProgressDrawerOpen(false)}
        progressMap={examProgress}
        onJumpToQuestion={handleJumpToExamQuestion}
        onResetAllExamProgress={() => setExamProgress({})}
      />

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8 md:mt-12 pb-16 md:pb-0">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-slate-500">
          <span>浙技通 · 浙江省普通高中技术选考动态可视化学习实验室</span>
          <span>覆盖信息技术（Python 语法、数据结构与历年真题模型）与通用技术（三视图、受力与电子控制）</span>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar (56px, total sticky <= 15% viewport) */}
      <nav
        aria-label="移动端底部快捷导航"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          <button
            type="button"
            onClick={() => goToOverview('all')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              page === 'overview' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <LayoutGrid className="w-4.5 h-4.5" />
            <span>考纲图谱</span>
          </button>
          <button
            type="button"
            onClick={() => openLab(activeLabId, 'lab')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              page === 'lab' && activeLabId !== 'python'
                ? 'text-blue-700 font-semibold'
                : 'text-slate-500'
            }`}
          >
            <FlaskConical className="w-4.5 h-4.5" />
            <span>实验台</span>
          </button>
          <button
            type="button"
            onClick={() => openLab('python', 'lab')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              page === 'lab' && activeLabId === 'python'
                ? 'text-blue-700 font-semibold'
                : 'text-slate-500'
            }`}
          >
            <Code2 className="w-4.5 h-4.5" />
            <span>Python</span>
          </button>
          <button
            type="button"
            onClick={() => setProgressDrawerOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              progressDrawerOpen ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <BookMarked className="w-4.5 h-4.5" />
            <span>
              错题本{examSummary.review > 0 ? `(${examSummary.review})` : ''}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
