export type OptionLetter = "A" | "B" | "C" | "D";

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctAnswer: OptionLetter;
  explanation: string;
}

export interface ActiveTest {
  title: string;
  subject: string;
  topic: string;
  durationMinutes: number;
  updatedAt: string;
  questions: QuizQuestion[];
}

export interface StudentSubmission {
  id: string;
  fullName: string;
  email: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeTakenSeconds: number;
  submittedAt: string;
  testTitle: string;
  subject?: string;
  topic?: string;
}
