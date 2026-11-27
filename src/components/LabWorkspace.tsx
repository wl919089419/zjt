import { ArrowLeft, CheckCircle2, Circle, BookOpen } from 'lucide-react';
import { LabId, SYLLABUS_MODULES } from '../lib/syllabusData';
import { EncodingLab } from './labs/EncodingLab';
import { AlgorithmsLab } from './labs/AlgorithmsLab';
import { DataStructuresLab } from './labs/DataStructuresLab';
import { BinaryTreeLab } from './labs/BinaryTreeLab';
import { NetworkLab } from './labs/NetworkLab';
import { ThreeViewLab } from './labs/ThreeViewLab';
import { MechanicsLab } from './labs/MechanicsLab';
import { ControlSystemLab } from './labs/ControlSystemLab';
import { ElectronicsLab } from './labs/ElectronicsLab';
import { LogicGateLab } from './labs/LogicGateLab';

interface LabWorkspaceProps {
  activeLabId: LabId;
  masteredLabs: LabId[];
  onSelectLab: (id: LabId) => void;
  onToggleMastered: (id: LabId) => void;
  onBackToOverview: () => void;
}

export function LabWorkspace({
  activeLabId,
  masteredLabs,
  onSelectLab,
  onToggleMastered,
  onBackToOverview,
}: LabWorkspaceProps) {
  const activeMod =
    SYLLABUS_MODULES.find((m) => m.id === activeLabId) ?? SYLLABUS_MODULES[0];
  const isMastered = masteredLabs.includes(activeMod.id);

  const itModules = SYLLABUS_MODULES.filter((m) => m.subject === 'it');
  const gtModules = SYLLABUS_MODULES.filter((m) => m.subject === 'gt');

  const renderLab = () => {
    switch (activeMod.id) {
      case 'encoding':
        return <EncodingLab />;
      case 'algorithms':
        return <AlgorithmsLab />;
      case 'datastructures':
        return <DataStructuresLab />;
      case 'binarytree':
        return <BinaryTreeLab />;
      case 'network':
        return <NetworkLab />;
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

  return (
    <div className="space-y-6">
      {/* Quick Lab Switcher Strip (Easy 1-click navigation between all 10 labs) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回考纲总览
          </button>
          <span className="text-xs text-slate-500">
            点击下方专题按钮随时切换动态实验室
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-blue-700 mr-1 whitespace-nowrap">信息技术：</span>
            {itModules.map((m) => {
              const active = m.id === activeMod.id;
              const done = masteredLabs.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectLab(m.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  {done && <CheckCircle2 className={`w-3 h-3 ${active ? 'text-blue-200' : 'text-emerald-600'}`} />}
                  {m.shortTitle}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-teal-700 mr-1 whitespace-nowrap">通用技术：</span>
            {gtModules.map((m) => {
              const active = m.id === activeMod.id;
              const done = masteredLabs.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectLab(m.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {done && <CheckCircle2 className={`w-3 h-3 ${active ? 'text-teal-200' : 'text-emerald-600'}`} />}
                  {m.shortTitle}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Module Title & Mastery Toggle Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
            <span className={activeMod.subject === 'it' ? 'font-semibold text-blue-700' : 'font-semibold text-teal-700'}>
              {activeMod.subjectLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeMod.book}</span>
            <span aria-hidden="true">·</span>
            <span>{activeMod.examWeight}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {activeMod.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onToggleMastered(activeMod.id)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto ${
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
          {isMastered ? '已标记掌握' : '标记本节已掌握'}
        </button>
      </div>

      {/* Main Dynamic Visualization Lab */}
      <div>{renderLab()}</div>

      {/* Concise High-Frequency Exam Keypoints Deck */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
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
    </div>
  );
}
