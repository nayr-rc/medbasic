export type SubjectId = string;

export interface Subject {
  id: SubjectId;
  name: string;
  short: string;
  color: string; // Tailwind badge classes
  accentHex: string;
}

export type ModuleId =
  | 'dashboard'
  | 'flashcards'
  | 'qbank'
  | 'anatomia'
  | 'calculadoras'
  | 'notas'
  | 'radiologia'
  | 'simulacoes'
  | 'planner'
  | 'agenda'
  | 'casos'
  | 'ia'
  | 'admin';

export type FsrsRating = 1 | 2 | 3 | 4; // 1=Errei, 2=Difícil, 3=Bom, 4=Fácil

export interface Flashcard {
  id: string;
  subject: SubjectId;
  front: string;
  back: string;
  source?: string;
  tags: string[];
  // FSRS-lite state
  stability: number; // in days
  difficulty: number; // 1..10
  reps: number;
  lapses: number;
  dueDate: string; // ISO date YYYY-MM-DD
  lastReviewed?: string;
}

export interface Question {
  id: string;
  subject: SubjectId;
  stem: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source?: string;
  difficulty: 'Fácil' | 'Média' | 'Difícil';
  /** Tópico dentro da disciplina (ex.: "Farmacocinética"), usado nas métricas. */
  topic?: string;
}

export interface QuestionAttempt {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  timestamp: string;
  /** Tempo gasto na questão, em milissegundos (ausente em tentativas antigas). */
  timeSpentMs?: number;
}

/** Origem de uma questão no banco (derivada do id). */
export type QuestionOrigin = 'enamed' | 'aulas' | 'geral' | 'minhas';

export interface MockExamItem {
  questionId: string;
  /** null quando a questão ficou sem resposta. */
  selectedIndex: number | null;
  isCorrect: boolean;
  timeSpentMs: number;
  // Snapshot dos metadados: o relatório continua funcionando se a questão mudar ou for removida.
  subject: SubjectId;
  topic?: string;
  difficulty: Question['difficulty'];
  origin: QuestionOrigin;
}

export interface MockExam {
  id: string;
  createdAt: string;
  finishedAt: string;
  elapsedMs: number;
  /** Duração planejada em minutos; null quando o simulado foi sem cronômetro. */
  durationMinutes: number | null;
  /** true quando o tempo esgotou e o simulado foi entregue automaticamente. */
  autoSubmitted: boolean;
  subjectId: SubjectId | null;
  origin: QuestionOrigin | 'all';
  items: MockExamItem[];
}

export interface CornellNote {
  id: string;
  subject: SubjectId;
  folderId?: string;
  title: string;
  cues: string; // Perguntas / palavras-chave (coluna esquerda)
  content: string; // Anotações principais (Markdown)
  summary: string; // Resumo (rodapé)
  tags: string[];
  updatedAt: string;
}

export interface NoteFolder {
  id: string;
  name: string;
  subject: SubjectId;
}

export interface ExamPlan {
  id: string;
  subject: SubjectId;
  title: string;
  examDate: string; // YYYY-MM-DD
  topics: {
    id: string;
    name: string;
    confidence: 'baixa' | 'media' | 'alta';
    done: boolean;
  }[];
}

export interface PomodoroLog {
  id: string;
  subject: SubjectId;
  minutes: number;
  completedAt: string;
}

export type AgendaCategory = 'atividade' | 'prova' | 'trabalho' | 'outro';

export type AgendaReminderId = '3-days' | '2-days' | '1-day' | '1-hour';

export interface AgendaItem {
  id: string;
  title: string;
  category: AgendaCategory;
  startsAt: string;
  details: string;
  remindersSent: AgendaReminderId[];
}

export interface ClinicalCase {
  id: string;
  subject: SubjectId;
  title: string;
  vignette: string;
  vitals?: string;
  keyClues: string[];
  expectedMechanism: string;
  differentialList: string[];
  finalDiagnosis: string;
  feedback: string;
}

export interface AnatomyStructure {
  id: string;
  name: string;
  latinName: string;
  system: 'Cardiovascular' | 'Respiratório' | 'Nervoso' | 'Digestório' | 'Musculoesquelético' | 'Urinário';
  region: string;
  description: string;
  clinicalPearl: string;
  meshKey: string;
  color: string;
}
