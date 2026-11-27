import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { LabId, SubjectCategory } from './lib/syllabusData';
import { OverviewView } from './components/OverviewView';
import { LabWorkspace } from './components/LabWorkspace';
import { QuizView } from './components/QuizView';

type AppPage = 'overview' | 'lab' | 'quiz';

const STORAGE_KEY = 'zjt_mastered_labs_v1';

function loadMasteredLabs(): LabId[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LabId[]) : [];
  } catch {
    return [];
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
  const [activeLabId, setActiveLabId] = useState<LabId>('algorithms');
  const [masteredLabs, setMasteredLabs] = useState<LabId[]>(() => loadMasteredLabs());
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(masteredLabs));
    } catch {
      // Ignore storage quota errors
    }
  }, [masteredLabs]);

  const openLab = (labId: LabId) => {
    setActiveLabId(labId);
    setPage('lab');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleMastered = (labId: LabId) => {
    setMasteredLabs((prev) =>
      prev.includes(labId) ? prev.filter((id) => id !== labId) : [...prev, labId]
    );
  };

  const goToOverview = (filter: 'all' | SubjectCategory) => {
    setSubjectFilter(filter);
    setPage('overview');
    setMobileMenuOpen(false);
  };

  const goToQuiz = () => {
    setPage('quiz');
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => goToOverview('all')}
            className="text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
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
              onClick={goToQuiz}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                page === 'quiz'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              真题演练
            </button>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openLab(activeLabId)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              开始实验
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? '关闭导航菜单' : '打开导航菜单'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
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
              onClick={goToQuiz}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              真题演练
            </button>
          </nav>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8">
        {page === 'overview' && (
          <OverviewView
            subjectFilter={subjectFilter}
            onSubjectFilterChange={setSubjectFilter}
            masteredLabs={masteredLabs}
            onOpenLab={openLab}
            onOpenQuiz={goToQuiz}
          />
        )}

        {page === 'lab' && (
          <LabWorkspace
            activeLabId={activeLabId}
            masteredLabs={masteredLabs}
            onSelectLab={openLab}
            onToggleMastered={toggleMastered}
            onBackToOverview={() => goToOverview('all')}
          />
        )}

        {page === 'quiz' && <QuizView onJumpToLab={openLab} />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>浙技通 · 浙江省普通高中技术选考动态可视化学习实验室</span>
          <span>覆盖信息技术（必修1/2、选必1）与通用技术（技术与设计1/2、电子控制技术）</span>
        </div>
      </footer>
    </div>
  );
}
