import type { Ex2Exam, Ex2Problem, ExamId, Question, TopicId } from '../types/curriculum';
import { EX2_2024_1 } from './ex2_2024_1';
import { EX2_2024_2 } from './ex2_2024_2';
import { EX2_2025_1 } from './ex2_2025_1';
import { EX2_2025_2 } from './ex2_2025_2';
import { EX2_2026_1 } from './ex2_2026_1';

export const ALL_EXAMS: Ex2Exam[] = [
  EX2_2024_1,
  EX2_2024_2,
  EX2_2025_1,
  EX2_2025_2,
  EX2_2026_1,
];

export const ALL_PROBLEMS: Ex2Problem[] = ALL_EXAMS.flatMap((exam) => exam.problems);

export const ALL_QUESTIONS: Question[] = ALL_PROBLEMS.flatMap((problem) => problem.questions);

export interface TopicMeta {
  id: TopicId;
  shortLabel: string;
  label: string;
  color: string;
  dark: string;
  description: string;
}

export const TOPICS: TopicMeta[] = [
  {
    id: 'estacionariedad',
    shortLabel: 'Estacionariedad',
    label: 'Procesos y Estacionariedad (WSS/SSS)',
    color: '#58CC02',
    dark: '#46A302',
    description: 'Trayectorias, escalones, alternantes, armónicos, medias móviles y Cauchy.',
  },
  {
    id: 'bernoulli_tlc',
    shortLabel: 'Bernoulli & TLC',
    label: 'Bernoulli, Combinatoria y TLC',
    color: '#1CB0F6',
    dark: '#1282B8',
    description: 'TLC, Binomial, Pascal/Geométrica, Hipergeométrica y parada truncada.',
  },
  {
    id: 'poisson',
    shortLabel: 'Poisson',
    label: 'Proceso de Poisson y Asociados',
    color: '#FF9600',
    dark: '#CC7700',
    description: 'Superposición, incrementos, Exponencial, Gamma, condicional Binomial y Refinería.',
  },
  {
    id: 'gaussiano_wiener',
    shortLabel: 'Gauss & Wiener',
    label: 'Proceso Gaussiano y Wiener',
    color: '#A855F7',
    dark: '#7E22CE',
    description: 'Autocovarianza, Normal Bivariada condicional, ortogonalidad Cov=0 y Wiener.',
  },
];

export const TOPIC_MAP: Record<TopicId, TopicMeta> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
) as Record<TopicId, TopicMeta>;

export function getExamById(examId: ExamId): Ex2Exam {
  return ALL_EXAMS.find((e) => e.id === examId) ?? ALL_EXAMS[0];
}

export function getProblemById(problemId: string): Ex2Problem | undefined {
  return ALL_PROBLEMS.find((p) => p.id === problemId);
}

export function getProblemsByTopic(topicId: TopicId): Ex2Problem[] {
  return ALL_PROBLEMS.filter(
    (p) => p.topicId === topicId || p.secondaryTopicId === topicId
  );
}
