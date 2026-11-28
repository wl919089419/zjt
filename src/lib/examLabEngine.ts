// Pure data loader, module mapping, interactive answer parser, grader, and progress summarizer
// for src/data/exam_lab_data.json (2015-2026 Zhejiang High School IT Real Exam Model Library)

import rawExamData from '../data/exam_lab_data.json';
import type { LabId } from './syllabusData';

export type ExamModuleId =
  | 'linked_list'
  | 'stack_queue'
  | 'binary_tree'
  | 'binary_search'
  | 'sorting_partition'
  | 'two_pointers_window_interval'
  | 'recursion_statemachine_tournament'
  | 'string_crypto_data';

export interface ExamFrequencyInfo {
  level: string;
  question_types: string[];
  recent_trend: string;
}

export interface ExamControlSpec {
  name: string;
  label: string;
  type: 'select' | 'slider' | 'text' | 'number' | 'editable_list';
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  default: unknown;
}

export interface ExamInteractiveLabDesign {
  lab_title: string;
  visualization_type: string;
  controls: ExamControlSpec[];
  live_outputs: string[];
  step_mode_supported: boolean;
}

export interface ExamQuestion {
  id: string;
  year_exam: string;
  question_no: string;
  title: string;
  preset_params: Record<string, unknown>;
  summary_stem: string;
  code_snippet: string;
  options?: string[];
  answer: string;
  step_by_step_analysis: string;
  common_traps: string;
}

export interface ExamModuleSpec {
  id: ExamModuleId;
  module_name: string;
  theme_color: string;
  exam_frequency: ExamFrequencyInfo;
  core_principles: string[];
  interactive_lab_design: ExamInteractiveLabDesign;
  typical_questions: ExamQuestion[];
}

export interface ExamLabDataset {
  meta: {
    title: string;
    subject: string;
    exam_scope: string;
    year_range: string;
    module_count: number;
  };
  modules: ExamModuleSpec[];
}

export const EXAM_LAB_DATA = rawExamData as ExamLabDataset;

export interface ExamModuleMappingEntry {
  examModuleId: ExamModuleId;
  labId: LabId;
  hasVisualization: boolean;
  reusedComponentName: string | null;
}

export const EXAM_MODULE_MAPPING: Record<ExamModuleId, ExamModuleMappingEntry> = {
  linked_list: {
    examModuleId: 'linked_list',
    labId: 'datastructures',
    hasVisualization: true,
    reusedComponentName: 'DataStructuresLab',
  },
  stack_queue: {
    examModuleId: 'stack_queue',
    labId: 'datastructures',
    hasVisualization: true,
    reusedComponentName: 'DataStructuresLab',
  },
  binary_tree: {
    examModuleId: 'binary_tree',
    labId: 'binarytree',
    hasVisualization: true,
    reusedComponentName: 'BinaryTreeLab',
  },
  binary_search: {
    examModuleId: 'binary_search',
    labId: 'algorithms',
    hasVisualization: true,
    reusedComponentName: 'AlgorithmsLab',
  },
  sorting_partition: {
    examModuleId: 'sorting_partition',
    labId: 'algorithms',
    hasVisualization: true,
    reusedComponentName: 'AlgorithmsLab',
  },
  two_pointers_window_interval: {
    examModuleId: 'two_pointers_window_interval',
    labId: 'two_pointers_window_interval',
    hasVisualization: true,
    reusedComponentName: 'TwoPointersWindowLab',
  },
  recursion_statemachine_tournament: {
    examModuleId: 'recursion_statemachine_tournament',
    labId: 'recursion_statemachine_tournament',
    hasVisualization: true,
    reusedComponentName: 'RecursionStateMachineLab',
  },
  string_crypto_data: {
    examModuleId: 'string_crypto_data',
    labId: 'string_crypto_data',
    hasVisualization: true,
    reusedComponentName: 'StringCryptoDataLab',
  },
};

export interface LabPresetPayload {
  questionId: string;
  questionTitle: string;
  yearExam: string;
  questionNo: string;
  examModuleId: ExamModuleId;
  presetParams: Record<string, unknown>;
  nonce: number;
}

export function getExamModulesForLab(labId: LabId): ExamModuleSpec[] {
  return EXAM_LAB_DATA.modules.filter(
    (m) => EXAM_MODULE_MAPPING[m.id]?.labId === labId
  );
}

export function getExamModuleById(examModuleId: ExamModuleId): ExamModuleSpec | undefined {
  return EXAM_LAB_DATA.modules.find((m) => m.id === examModuleId);
}

export function getAllExamQuestions(): Array<ExamQuestion & { examModuleId: ExamModuleId; moduleName: string; labId: LabId; hasVisualization: boolean }> {
  const result: Array<
    ExamQuestion & {
      examModuleId: ExamModuleId;
      moduleName: string;
      labId: LabId;
      hasVisualization: boolean;
    }
  > = [];
  for (const mod of EXAM_LAB_DATA.modules) {
    const mapping = EXAM_MODULE_MAPPING[mod.id];
    for (const q of mod.typical_questions) {
      result.push({
        ...q,
        examModuleId: mod.id,
        moduleName: mod.module_name,
        labId: mapping.labId,
        hasVisualization: mapping.hasVisualization,
      });
    }
  }
  return result;
}

export interface FrequencyBadgeInfo {
  shortLabel: string;
  fullLevel: string;
  tone: 'red' | 'amber' | 'blue';
}

export function getFrequencyBadgeForLab(labId: LabId): FrequencyBadgeInfo | null {
  const mods = getExamModulesForLab(labId);
  if (mods.length === 0) return null;
  // Pick highest priority frequency among associated modules
  const levels = mods.map((m) => m.exam_frequency.level);
  const picked =
    levels.find((l) => l.startsWith('极高')) ??
    levels.find((l) => l.startsWith('高')) ??
    levels[0];
  return classifyFrequencyLevel(picked);
}

export function classifyFrequencyLevel(level: string): FrequencyBadgeInfo {
  const trimmed = level.trim();
  if (trimmed.startsWith('极高')) {
    return { shortLabel: '极高频', fullLevel: trimmed, tone: 'red' };
  }
  if (trimmed.startsWith('中高')) {
    return { shortLabel: '中高频', fullLevel: trimmed, tone: 'blue' };
  }
  return { shortLabel: '高频', fullLevel: trimmed, tone: 'amber' };
}

// ============================================================================
// Interactive Answer Input Spec Parser & Auto-Grader
// ============================================================================

export interface BlankFieldSpec {
  label: string;
  expected: string;
  placeholder: string;
}

export type QuestionInputSpec =
  | {
      kind: 'choice';
      expectedLetter: 'A' | 'B' | 'C' | 'D';
      expectedConclusion: string | null;
    }
  | {
      kind: 'multi_choice';
      expectedLetters: Array<'A' | 'B' | 'C' | 'D'>;
      expectedConclusion: string | null;
    }
  | {
      kind: 'blanks';
      blanks: BlankFieldSpec[];
    };

/**
 * Parses an exam question's `answer` string into either:
 * - `choice`: single A/B/C/D selection + optional conclusion text input
 * - `multi_choice`: multiple A/B/C/D selections (e.g., "BD（选 B、D）")
 * - `blanks`: structured per-blank inputs for multi-part / code fill-in questions
 */
export function parseQuestionInputSpec(question: ExamQuestion): QuestionInputSpec {
  const ans = question.answer.trim();

  // Case 1a: Single choice letter A/B/C/D (e.g., "C", "B（4）", "D（a[16]）")
  const choiceMatch = ans.match(/^([ABCD])(?:[（(]([\s\S]+)[)）])?$/);
  if (choiceMatch) {
    return {
      kind: 'choice',
      expectedLetter: choiceMatch[1] as 'A' | 'B' | 'C' | 'D',
      expectedConclusion: choiceMatch[2] ? choiceMatch[2].trim() : null,
    };
  }

  // Case 1b: Multi-select choice letters (e.g., "BD（选 B、D）")
  const multiChoiceMatch = ans.match(/^([ABCD]{2,4})(?:[（(]([\s\S]+)[)）])?$/);
  if (multiChoiceMatch) {
    const letters = Array.from(new Set(multiChoiceMatch[1].split(''))).sort() as Array<
      'A' | 'B' | 'C' | 'D'
    >;
    return {
      kind: 'multi_choice',
      expectedLetters: letters,
      expectedConclusion: multiChoiceMatch[2] ? multiChoiceMatch[2].trim() : null,
    };
  }

  // Case 2: Multi-part / code fill-in blanks separated by ； or numbered markers ①②③ / (1)(2)(3)
  const blanks: BlankFieldSpec[] = [];
  const majorParts = ans.split(/[；;]/).map((s) => s.trim()).filter(Boolean);

  for (const part of majorParts) {
    // Check if this part contains circled numbers ① ② ③ ④
    if (/[①②③④⑤]/.test(part)) {
      const prefixMatch = part.match(/^((?:第?\(\d+\)问|\(\d+\))\s*[：:]?\s*)?(.*)$/);
      const prefix = prefixMatch?.[1]?.replace(/[：:\s]+$/g, '').trim() ?? '';
      const body = prefixMatch?.[2] ?? part;

      const tokenRegex = /([①②③④⑤])\s*([^①②③④⑤]+)/g;
      let match: RegExpExecArray | null;
      while ((match = tokenRegex.exec(body)) !== null) {
        const marker = match[1];
        const expected = match[2].trim();
        const label = prefix ? `${prefix} ${marker}` : `填空 ${marker}`;
        blanks.push({
          label,
          expected,
          placeholder: `请输入 ${label} 的代码或结果`,
        });
      }
    } else {
      // Single sub-part like "(1) D3" or "第(1)问：206" or "(2) line[i:i+wlen]"
      const subMatch = part.match(/^(第?\(\d+\)问|\(\d+\))\s*[：:]?\s*(.+)$/);
      if (subMatch) {
        const label = subMatch[1].trim();
        const expected = subMatch[2].trim();
        blanks.push({
          label,
          expected,
          placeholder: `请输入 ${label} 答案`,
        });
      } else {
        blanks.push({
          label: `第 ${blanks.length + 1} 空`,
          expected: part,
          placeholder: '请输入你的答案',
        });
      }
    }
  }

  if (blanks.length === 0) {
    blanks.push({
      label: '作答内容',
      expected: ans,
      placeholder: '请输入你的结论或代码',
    });
  }

  return { kind: 'blanks', blanks };
}

export function normalizeAnswerToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/，/g, ',')
    .replace(/“|”|‘|’/g, "'")
    .replace(/"/g, "'")
    .replace(/\s+/g, '')
    .replace(/次$/g, '');
}

export interface GradeResult {
  isCorrect: boolean;
  blankMatches?: boolean[];
  matchedCount: number;
  totalCount: number;
  feedbackText: string;
}

export function gradeExamAnswer(
  question: ExamQuestion,
  submission: { selectedOption?: string; inputs: string[] }
): GradeResult {
  const spec = parseQuestionInputSpec(question);

  if (spec.kind === 'choice') {
    const pickedLetter = (submission.selectedOption ?? '').trim().toUpperCase();
    const typedText = (submission.inputs[0] ?? '').trim();

    if (!pickedLetter && !typedText) {
      return {
        isCorrect: false,
        matchedCount: 0,
        totalCount: 1,
        feedbackText: '请先选择选项或填写推导结论后再提交核对。',
      };
    }

    const letterMatches = pickedLetter === spec.expectedLetter;
    let textMatches = false;
    if (typedText) {
      const normTyped = normalizeAnswerToken(typedText);
      if (normTyped === spec.expectedLetter.toLowerCase()) {
        textMatches = true;
      } else if (spec.expectedConclusion) {
        const normExpected = normalizeAnswerToken(spec.expectedConclusion);
        // Allow matching either exact normalized conclusion or leading numeric/token conclusion (e.g. "1" for "1 个，仅 a[6] < a[7] 必然成立")
        const shortLead = normExpected.split(/[，,（(]/)[0];
        if (
          normTyped === normExpected ||
          (shortLead.length > 0 && normTyped === shortLead) ||
          (normTyped.length >= 2 && normExpected.includes(normTyped))
        ) {
          textMatches = true;
        }
      }
    }

    const isCorrect = pickedLetter ? letterMatches : textMatches;
    return {
      isCorrect,
      matchedCount: isCorrect ? 1 : 0,
      totalCount: 1,
      feedbackText: isCorrect
        ? `核对正确！参考答案：${question.answer}`
        : `作答与参考答案不一致，请结合下方分步解析与易错陷阱复盘。`,
    };
  }

  if (spec.kind === 'multi_choice') {
    const pickedLetters = Array.from(
      new Set(
        (submission.selectedOption ?? '')
          .toUpperCase()
          .replace(/[^ABCD]/g, '')
          .split('')
          .filter(Boolean)
      )
    ).sort();

    if (pickedLetters.length === 0) {
      return {
        isCorrect: false,
        matchedCount: 0,
        totalCount: spec.expectedLetters.length,
        feedbackText: '本题为多选题，请先勾选所有符合条件的选项后再提交核对。',
      };
    }

    const isCorrect = pickedLetters.join('') === spec.expectedLetters.join('');
    const matchedCount = pickedLetters.filter((l) =>
      spec.expectedLetters.includes(l as 'A' | 'B' | 'C' | 'D')
    ).length;

    return {
      isCorrect,
      matchedCount: isCorrect ? spec.expectedLetters.length : matchedCount,
      totalCount: spec.expectedLetters.length,
      feedbackText: isCorrect
        ? `多选核对正确！参考答案：${question.answer}`
        : `已选 ${pickedLetters.join('、')}，与参考答案不一致，请结合下方分步解析复盘。`,
    };
  }

  // Multi-blank code / short-answer grading (supports "或"-separated alternative official answers)
  const expandAug = (s: string) =>
    s
      .replace(/^([a-z0-9_\[\]]+)\+=([a-z0-9_\[\]]+)$/, '$1=$1+$2')
      .replace(/^([a-z0-9_\[\]]+)-=([a-z0-9_\[\]]+)$/, '$1=$1-$2');

  const blankMatches = spec.blanks.map((blank, idx) => {
    const userVal = submission.inputs[idx] ?? '';
    if (!userVal.trim()) return false;
    const normUser = normalizeAnswerToken(userVal);
    const expandedUser = expandAug(normUser);
    const alternatives = blank.expected
      .split(/\s+或\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    return alternatives.some((alt) => {
      const normExp = normalizeAnswerToken(alt);
      return normUser === normExp || expandedUser === expandAug(normExp);
    });
  });

  const matchedCount = blankMatches.filter(Boolean).length;
  const totalCount = spec.blanks.length;
  const isCorrect = matchedCount === totalCount;

  return {
    isCorrect,
    blankMatches,
    matchedCount,
    totalCount,
    feedbackText: isCorrect
      ? `全部 ${totalCount} 空核对正确！`
      : `核对通过 ${matchedCount} / ${totalCount} 空。Python 存在等价写法，如思路等价可手动点击「标为已掌握」。`,
  };
}

// ============================================================================
// Dual-Track Local Progress State & Global Summary
// ============================================================================

export type ExamQuestionStatus = 'unattempted' | 'mastered' | 'review';

export interface ExamQuestionProgress {
  status: ExamQuestionStatus;
  selectedOption?: string;
  inputs: string[];
  submitted: boolean;
  isAutoCorrect?: boolean;
  updatedAt: number;
}

export type ExamProgressMap = Record<string, ExamQuestionProgress>;

export interface ExamProgressSummary {
  total: number;
  mastered: number;
  review: number;
  unattempted: number;
  completionPercent: number;
  byModule: Array<{
    examModuleId: ExamModuleId;
    moduleName: string;
    labId: LabId;
    hasVisualization: boolean;
    total: number;
    mastered: number;
    review: number;
  }>;
}

export function summarizeExamProgress(progressMap: ExamProgressMap): ExamProgressSummary {
  let total = 0;
  let mastered = 0;
  let review = 0;

  const byModule = EXAM_LAB_DATA.modules.map((mod) => {
    const mapping = EXAM_MODULE_MAPPING[mod.id];
    let mMastered = 0;
    let mReview = 0;
    for (const q of mod.typical_questions) {
      total += 1;
      const rec = progressMap[q.id];
      if (rec?.status === 'mastered') {
        mastered += 1;
        mMastered += 1;
      } else if (rec?.status === 'review') {
        review += 1;
        mReview += 1;
      }
    }
    return {
      examModuleId: mod.id,
      moduleName: mod.module_name,
      labId: mapping.labId,
      hasVisualization: mapping.hasVisualization,
      total: mod.typical_questions.length,
      mastered: mMastered,
      review: mReview,
    };
  });

  const unattempted = total - mastered - review;
  const completionPercent = total > 0 ? Math.round((mastered / total) * 100) : 0;

  return {
    total,
    mastered,
    review,
    unattempted,
    completionPercent,
    byModule,
  };
}
