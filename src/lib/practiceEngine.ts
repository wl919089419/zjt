// Progressive Practice & Mastery Evaluation Engine (每个实验项目的由易到难「练一练」掌握度测评引擎)
import { LabId, SYLLABUS_MODULES } from './syllabusData';

export type DifficultyTier = 'basic' | 'intermediate' | 'challenge';

export interface PracticeQuestion {
  id: string;
  labId: LabId;
  tier: DifficultyTier;
  title: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type MasteryLevel =
  | 'unstarted'
  | 'needs-work'
  | 'basic-passed'
  | 'proficient'
  | 'mastered';

export interface TierProgress {
  answered: number;
  correct: number;
  total: number;
}

export interface LabMasteryReport {
  labId: LabId;
  answeredCount: number;
  correctCount: number;
  totalCount: number;
  weightedScore: number;
  maxWeightedScore: number;
  masteryPercent: number;
  level: MasteryLevel;
  levelLabel: string;
  tiers: Record<DifficultyTier, TierProgress>;
  wrongQuestionIds: string[];
  diagnosticAdvice: string;
}

export interface OverallPracticeSummary {
  totalQuestions: number;
  totalAnswered: number;
  totalCorrect: number;
  masteredLabCount: number;
  testedLabCount: number;
  averageMasteryPercent: number;
}

export const TIER_META: Record<
  DifficultyTier,
  { label: string; shortLabel: string; weight: number; description: string }
> = {
  basic: {
    label: '第 1 阶 · 基础巩固',
    shortLabel: '基础巩固',
    weight: 1,
    description: '检验核心概念、语法规则与直接计算',
  },
  intermediate: {
    label: '第 2 阶 · 进阶应用',
    shortLabel: '进阶应用',
    weight: 2,
    description: '检验代码追踪、多步分析与常见边界条件',
  },
  challenge: {
    label: '第 3 阶 · 选考压轴',
    shortLabel: '选考压轴',
    weight: 3,
    description: '攻克浙江选考高频陷阱、综合推理与易错细节',
  },
};

export function evaluateLabMastery(
  labId: LabId,
  questions: PracticeQuestion[],
  answers: Record<string, number>
): LabMasteryReport {
  const labQuestions = questions.filter((q) => q.labId === labId);
  const tiers: Record<DifficultyTier, TierProgress> = {
    basic: { answered: 0, correct: 0, total: 0 },
    intermediate: { answered: 0, correct: 0, total: 0 },
    challenge: { answered: 0, correct: 0, total: 0 },
  };

  let answeredCount = 0;
  let correctCount = 0;
  let weightedScore = 0;
  let maxWeightedScore = 0;
  const wrongQuestionIds: string[] = [];

  for (const q of labQuestions) {
    const w = TIER_META[q.tier].weight;
    tiers[q.tier].total += 1;
    maxWeightedScore += w;

    const picked = answers[q.id];
    if (picked !== undefined) {
      answeredCount += 1;
      tiers[q.tier].answered += 1;
      if (picked === q.correctIndex) {
        correctCount += 1;
        tiers[q.tier].correct += 1;
        weightedScore += w;
      } else {
        wrongQuestionIds.push(q.id);
      }
    }
  }

  const masteryPercent =
    maxWeightedScore > 0 ? Math.round((weightedScore / maxWeightedScore) * 100) : 0;

  let level: MasteryLevel = 'unstarted';
  let levelLabel = '未测试';
  let diagnosticAdvice = '按“基础巩固 → 进阶应用 → 选考压轴”顺序作答，系统将自动诊断你的薄弱环节。';

  if (answeredCount > 0) {
    const basicAllRight = tiers.basic.total > 0 && tiers.basic.correct === tiers.basic.total;
    const allRight = labQuestions.length > 0 && correctCount === labQuestions.length;

    if (allRight) {
      level = 'mastered';
      levelLabel = '完全掌握';
      diagnosticAdvice = '太棒了！基础、进阶与选考压轴三阶题型全部一次通关，本节知识点已完全掌握。';
    } else if (
      basicAllRight &&
      tiers.intermediate.correct >= Math.max(1, tiers.intermediate.total - 1) &&
      masteryPercent >= 75
    ) {
      level = 'proficient';
      levelLabel = '熟练应用';
      diagnosticAdvice =
        tiers.challenge.correct < tiers.challenge.total
          ? '基础与进阶掌握扎实，距离完全通关只差选考压轴陷阱题，建议结合解析并在实验台验证！'
          : '综合能力较强，建议复盘仅剩的错题，冲刺 100% 完全掌握。';
    } else if (basicAllRight || masteryPercent >= 45) {
      level = 'basic-passed';
      levelLabel = '基础掌握';
      diagnosticAdvice =
        tiers.intermediate.correct < tiers.intermediate.total
          ? '基础概念已经过关，进阶应用仍有失分，建议回到动态实验台亲手单步演练一遍再挑战！'
          : '基础稳固，继续攻克高阶题型即可完全掌握本专题。';
    } else {
      level = 'needs-work';
      levelLabel = '待巩固';
      diagnosticAdvice =
        '当前基础阶梯仍有明显漏洞，建议先回到“动态实验台”配合核心考点速记重新理解原理，再重新作答。';
    }
  }

  return {
    labId,
    answeredCount,
    correctCount,
    totalCount: labQuestions.length,
    weightedScore,
    maxWeightedScore,
    masteryPercent,
    level,
    levelLabel,
    tiers,
    wrongQuestionIds,
    diagnosticAdvice,
  };
}

export function evaluateOverallPracticeSummary(
  questions: PracticeQuestion[],
  answers: Record<string, number>
): OverallPracticeSummary {
  let totalAnswered = 0;
  let totalCorrect = 0;
  let masteredLabCount = 0;
  let testedLabCount = 0;
  let percentSum = 0;

  const tieredLabs = SYLLABUS_MODULES.filter((m) => !m.isSkeleton);

  for (const mod of tieredLabs) {
    const report = evaluateLabMastery(mod.id, questions, answers);
    totalAnswered += report.answeredCount;
    totalCorrect += report.correctCount;
    percentSum += report.masteryPercent;
    if (report.answeredCount > 0) testedLabCount += 1;
    if (report.level === 'mastered') masteredLabCount += 1;
  }

  return {
    totalQuestions: questions.length,
    totalAnswered,
    totalCorrect,
    masteredLabCount,
    testedLabCount,
    averageMasteryPercent:
      tieredLabs.length > 0 ? Math.round(percentSum / tieredLabs.length) : 0,
  };
}
