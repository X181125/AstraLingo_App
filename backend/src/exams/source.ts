import { ApiError } from '../http.js';
import { officialPapers } from './official-papers.js';
import { liveQuizzes, loadLiveQuiz } from './grammar-exam.js';
import reserved from '../data/quiz-reserve.json' with { type: 'json' };

type Question = { recording?: {audio:string; sourceUrl:string; license:{name:string;url:string}}; context?: string; prompt: string; options: string[]; correct: number; explanation: string };
export type Exam = { paper?: (typeof officialPapers)[number]["paper"]; savedSet?: boolean; id: string; title: string; tags: string[]; durationMin: number; audio: string | null; passage: string; questions: Question[] };
export const catalog: Exam[] = officialPapers;
const reserve: Exam[] = reserved;

export async function selectExam(
  id: string,
  load: (id: string) => Promise<Exam> = loadLiveQuiz,
  fallback: readonly Exam[] = reserve,
): Promise<Exam> {
  if (liveQuizzes.some(quiz => quiz.id === id)) {
    try {
      return await load(id);
    } catch {
      const saved = fallback.find(quiz => quiz.id === id);
      if (!saved) throw new ApiError(503, 'Tạm thời không tải được câu hỏi.');
      return { ...saved, savedSet: true };
    }
  }
  const paper = catalog.find(exam => exam.id === id);
  if (!paper) throw new ApiError(404, 'Không tìm thấy đề thi.');
  return paper;
}

export function scoreSnapshot(snapshot: Pick<Exam, 'questions'>, answers: number[]) {
  return snapshot.questions.filter((q, i) => q.correct === answers[i]).length;
}
