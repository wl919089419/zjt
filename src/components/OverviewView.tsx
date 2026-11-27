import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { useState } from 'react';
import { LabId, SYLLABUS_MODULES, SubjectCategory } from '../lib/syllabusData';

interface OverviewViewProps {
  subjectFilter: 'all' | SubjectCategory;
  onSubjectFilterChange: (next: 'all' | SubjectCategory) => void;
  masteredLabs: LabId[];
  onOpenLab: (id: LabId) => void;
  onOpenQuiz: () => void;
}

export function OverviewView({
  subjectFilter,
  onSubjectFilterChange,
  masteredLabs,
  onOpenLab,
  onOpenQuiz,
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

  const itMastered = SYLLABUS_MODULES.filter(
    (m) => m.subject === 'it' && masteredLabs.includes(m.id)
  ).length;
  const gtMastered = SYLLABUS_MODULES.filter(
    (m) => m.subject === 'gt' && masteredLabs.includes(m.id)
  ).length;

  return (
    <div className="space-y-10">
      {/* Editorial Hero Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 blueprint-dots">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-medium text-blue-700 tracking-wide">
            浙江省普通高中技术选考 · 信息技术 50分 + 通用技术 50分
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
            把枯燥的技术选考考纲，变成可拖拽、可单步调试的动态实验
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            紧扣浙江新高考技术考纲重难点：从二进制位权、Python 对分查找、数组模拟链表与二叉树遍历，到 3D 正投影三视图、构件受力分析、闭环控制与三极管电子电路，一站式交互理解核心原理。
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenLab('algorithms')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              进入动态实验室
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenQuiz}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              选考真题实战演练
            </button>
          </div>
        </div>

        {/* Clean 4-column Progress & Syllabus Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-200/80">
          <div>
            <div className="text-xs text-slate-500">考纲动态实验覆盖</div>
            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
              10 <span className="text-xs font-sans font-normal text-slate-500">个核心专题</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">信息技术掌握进度</div>
            <div className="text-2xl font-mono font-bold text-blue-700 tabular-nums mt-1">
              {itMastered} / 5
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">通用技术掌握进度</div>
            <div className="text-2xl font-mono font-bold text-teal-700 tabular-nums mt-1">
              {gtMastered} / 5
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">总计已掌握专题</div>
            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
              {masteredLabs.length} / {SYLLABUS_MODULES.length}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar & Syllabus Grid */}
      <section className="space-y-5" aria-label="浙江省技术选考动态实验目录">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start" role="tablist" aria-label="学科筛选">
            {(
              [
                ['all', '全部考纲 (10)'],
                ['it', '信息技术 (5)'],
                ['gt', '通用技术 (5)'],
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

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索知识点，如：三极管、链表、三视图..."
              aria-label="搜索考纲知识点"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-600"
            />
          </div>
        </div>

        {filteredModules.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
            <div className="text-sm font-medium text-slate-800">未找到匹配的知识点</div>
            <p className="text-xs text-slate-500">请尝试搜索“二叉树”、“对分查找”、“受力”或“555”</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredModules.map((mod, idx) => {
              const isMastered = masteredLabs.includes(mod.id);
              const isIT = mod.subject === 'it';
              return (
                <article
                  key={mod.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Unboxed clean metadata line (Zero-Pill Discipline) */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-500 truncate">
                        <span className={isIT ? 'font-semibold text-blue-700' : 'font-semibold text-teal-700'}>
                          {mod.subjectLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{mod.book}</span>
                      </div>
                      {isMastered && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已掌握
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-semibold text-slate-900 leading-snug">
                      {String(idx + 1).padStart(2, '0')}. {mod.title}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed">{mod.summary}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">{mod.examWeight}</span>
                    <button
                      type="button"
                      onClick={() => onOpenLab(mod.id)}
                      aria-label={`进入「${mod.title}」动态实验`}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isIT
                          ? 'text-blue-700 hover:text-blue-900'
                          : 'text-teal-700 hover:text-teal-900'
                      }`}
                    >
                      开始动态实验
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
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
