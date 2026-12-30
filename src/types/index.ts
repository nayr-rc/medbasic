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
  | 'errata'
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

/** Imagem ilustrativa na frente ou no verso de um flashcard. */
export interface FlashcardImage {
  /** ID da mídia no IndexedDB local (e no Supabase Storage quando há conta). */
  mediaId: string;
  alt: string;
  position: 'front' | 'back';
  caption?: string;
}

/** Região retangular normalizada (0–1) sobre a imagem de um card de oclusão. */
export interface OcclusionRegion {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Resposta exibida ao revelar a região (opcional). */
  label?: string;
}

/** Image Occlusion: a imagem fica na frente com as regiões ocultas e é revelada no verso. */
export interface FlashcardOcclusion {
  mediaId: string;
  alt: string;
  hidden: OcclusionRegion[];
}

export interface Flashcard {
  id: string;
  subject: SubjectId;
  front: string;
  back: string;
  source?: string;
  tags: string[];
  /** Mídia (IndexedDB/Storage) exibida na frente ou no verso. */
  image?: FlashcardImage;
  /** Card de Image Occlusion (não coexiste com `image`). */
  occlusion?: FlashcardOcclusion;
  /** Selo de revisão editorial (nome de quem revisou). */
  reviewedBy?: string;
  /** Data da revisão (YYYY-MM-DD). */
  reviewedAt?: string;
  // FSRS-lite state
  stability: number; // in days
  difficulty: number; // 1..10
  reps: number;
  lapses: number;
  dueDate: string; // ISO date YYYY-MM-DD
  lastReviewed?: string;
}

export interface QuestionImage {
  /** Caminho relativo em `public/` (ex.: `radiology/rx-mao.webp`) ou URL `https://`. */
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
}

export interface QuestionTable {
  caption?: string;
  headers: string[];
  rows: string[][];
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
  /** Imagem exibida junto ao enunciado (ENAMED-like). */
  image?: QuestionImage;
  /** Tabela estruturada exibida junto ao enunciado (ENAMED-like). */
  table?: QuestionTable;
  /** Referências bibliográficas da questão (além da fonte). */
  references?: string[];
  /** Selo "Revisado por": nome de quem revisou o item. */
  reviewedBy?: string;
  /** Data da revisão (YYYY-MM-DD). */
  reviewedAt?: string;
}

/** Alvo de um relato de erro. */
export type ReportTargetType = 'question' | 'flashcard';

export type ReportReason =
  | 'gabarito'
  | 'enunciado'
  | 'alternativas'
  | 'explicacao'
  | 'imagem'
  | 'referencia'
  | 'outro';

/** Relato de erro salvo pelo aluno (local e sincronizado junto com os dados da conta). */
export interface ContentReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
  suggestion?: string;
  /** ISO datetime. */
  createdAt: string;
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
