import { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  BookOpen,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import {
  ExamModuleSpec,
  ExamControlSpec,
  classifyFrequencyLevel,
} from '../lib/examLabEngine';

interface ExamModuleSkeletonLabProps {
  moduleSpec: ExamModuleSpec;
  onJumpToExamPractice: () => void;
  masteredCount: number;
  reviewCount: number;
}

function buildDefaultControlValues(controls: ExamControlSpec[]): Record<string, unknown> {
  const initial: Record<string, unknown> = {};
  for (const ctrl of controls) {
    initial[ctrl.name] = ctrl.default;
  }
  return initial;
}

export function ExamModuleSkeletonLab({
  moduleSpec,
  onJumpToExamPractice,
  masteredCount,
  reviewCount,
}: ExamModuleSkeletonLabProps) {
  const { interactive_lab_design: design, exam_frequency: freq, core_principles } = moduleSpec;

  const [values, setValues] = useState<Record<string, unknown>>(() =>
    buildDefaultControlValues(design.controls)
  );

  // Reset control values cleanly when switching between skeleton modules
  useEffect(() => {
    setValues(buildDefaultControlValues(design.controls));
  }, [moduleSpec.id, design.controls]);

  const badge = classifyFrequencyLevel(freq.level);
  const badgeColor =
    badge.tone === 'red'
      ? 'bg-red-50 text-red-700 border-red-200'
      : badge.tone === 'amber'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-blue-50 text-blue-700 border-blue-200';

  const handleReset = () => {
    setValues(buildDefaultControlValues(design.controls));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Stage Skeleton + Core Principles */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{design.lab_title}</h3>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded border whitespace-nowrap ${badgeColor}`}
                  >
                    考频：{badge.shortLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{freq.recent_trend}</p>
              </div>
              <button
                type="button"
                onClick={onJumpToExamPractice}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                去刷本模块真题 ({masteredCount}/{moduleSpec.typical_questions.length})
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Standardized Blueprint Canvas Skeleton */}
            <div className="p-6 blueprint-grid space-y-5">
              <div className="bg-white/95 border border-dashed border-blue-300 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
                    <Sparkles className="w-4 h-4" />
                    <span>动态交互动画画布骨架 · 待深化动画</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {design.visualization_type}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  当前模块已完成考纲导航、参数调控协议、核心规律提炼与历年高考真题练习区搭建。你可以先在右侧调试实验参数并前往「真题实战·练一练」刷题复盘，后续可在此画布直接接入分步可视化动画。
                </p>

                {/* Live Parameter Snapshot Box */}
                <div className="bg-slate-900 text-slate-100 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-200">当前调控参数实时预览（Step 0 协议状态）</span>
                    <span className="font-mono">
                      step_mode: {design.step_mode_supported ? 'true' : 'false'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    {design.controls.map((ctrl) => (
                      <div
                        key={ctrl.name}
                        className="px-2.5 py-1.5 rounded bg-slate-800/90 border border-slate-700/80 flex items-center justify-between gap-2 overflow-hidden"
                      >
                        <span className="text-slate-400 shrink-0">{ctrl.name} =</span>
                        <span className="text-sky-300 truncate">
                          {typeof values[ctrl.name] === 'string'
                            ? `"${values[ctrl.name]}"`
                            : JSON.stringify(values[ctrl.name])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Planned Live Outputs */}
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>规划实时可视化输出清单</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {design.live_outputs.map((out, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                        <span>{out}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Core Principles Card (core_principles) */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <BookOpen className="w-4 h-4 text-blue-700" />
                <span>历年真题核心规律 · {moduleSpec.module_name}</span>
              </div>
              <span className="text-xs text-slate-500">共 {core_principles.length} 条高频建模规律</span>
            </div>
            <ol className="space-y-2.5">
              {core_principles.map((rule, idx) => (
                <li
                  key={idx}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-800 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right Interactive Parameter Control Deck */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                <h4 className="text-sm font-semibold text-slate-900">实验参数调控区</h4>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <RotateCcw className="w-3 h-3" />
                重置默认
              </button>
            </div>

            <div className="space-y-3.5">
              {design.controls.map((ctrl) => {
                const inputId = `skeleton-${moduleSpec.id}-${ctrl.name}`;
                const val = values[ctrl.name];

                if (ctrl.type === 'select' && ctrl.options) {
                  return (
                    <div key={ctrl.name} className="space-y-1">
                      <label htmlFor={inputId} className="block text-xs font-medium text-slate-700">
                        {ctrl.label}
                      </label>
                      <select
                        id={inputId}
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [ctrl.name]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-600"
                      >
                        {ctrl.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                if (ctrl.type === 'slider') {
                  return (
                    <div key={ctrl.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor={inputId} className="font-medium text-slate-700">
                          {ctrl.label}
                        </label>
                        <span className="font-mono font-bold text-blue-700 tabular-nums">
                          {String(val ?? ctrl.default)}
                        </span>
                      </div>
                      <input
                        id={inputId}
                        type="range"
                        min={ctrl.min ?? 0}
                        max={ctrl.max ?? 100}
                        step={ctrl.step ?? 1}
                        value={Number(val ?? ctrl.default)}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [ctrl.name]: Number(e.target.value) }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>
                  );
                }

                if (ctrl.type === 'number') {
                  return (
                    <div key={ctrl.name} className="space-y-1">
                      <label htmlFor={inputId} className="block text-xs font-medium text-slate-700">
                        {ctrl.label}
                      </label>
                      <input
                        id={inputId}
                        type="number"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step ?? 1}
                        value={Number(val ?? ctrl.default)}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [ctrl.name]: Number(e.target.value) }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600"
                      />
                    </div>
                  );
                }

                return (
                  <div key={ctrl.name} className="space-y-1">
                    <label htmlFor={inputId} className="block text-xs font-medium text-slate-700">
                      {ctrl.label}
                    </label>
                    <input
                      id={inputId}
                      type="text"
                      value={typeof val === 'string' ? val : JSON.stringify(val ?? '')}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [ctrl.name]: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exam Frequency & Question Types Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">历年考情与题型画像</h4>
            <div className="text-xs text-slate-600 space-y-1.5">
              <div>
                <span className="text-slate-500">考频级别：</span>
                <strong className="text-slate-900">{freq.level}</strong>
              </div>
              <div>
                <span className="text-slate-500">本模块真题进度：</span>
                <span className="font-mono text-emerald-700 font-semibold">
                  已掌握 {masteredCount}
                </span>
                <span className="mx-1.5 text-slate-300">/</span>
                <span className="font-mono text-amber-700 font-semibold">
                  待复盘 {reviewCount}
                </span>
                <span className="mx-1.5 text-slate-300">/</span>
                <span className="font-mono text-slate-600">
                  共 {moduleSpec.typical_questions.length} 题
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500">高频考查题型</div>
              <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                {freq.question_types.map((qt, idx) => (
                  <li key={idx}>{qt}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
