import { z } from 'zod';
import { ApiError } from '../http.js';

const identifier = z.coerce.number().int().positive().max(2147483647);
const options = z
  .array(
    z.object({
      id: z.number().int().positive().optional(),
      optionText: z.string().trim().min(1).max(500),
      isCorrect: z.boolean(),
    }),
  )
  .min(2)
  .max(8);
export const authored = z
  .object({
    id: z.number().int().positive().optional(),
    questionText: z.string().trim().min(1).max(1000),
    questionType: z.enum(['MCQ', 'TF', 'FILL', 'SHORT', 'ORDERING']),
    explanation: z.string().max(1000).nullish(),
    options: options.optional(),
    answerText: z.string().trim().max(500).optional(),
  })
  .refine(
    (q) =>
      q.questionType === 'MCQ' || q.questionType === 'TF'
        ? q.options?.filter((o) => o.isCorrect).length === 1
        : !!q.answerText || q.options?.some((o) => o.isCorrect),
    'Mỗi câu cần có đáp án để chấm.',
  );
export type AssessmentQuestion = z.infer<typeof authored>;
const answers = z
  .array(
    z.object({
      questionId: identifier,
      selectedOptionId: identifier.optional(),
      answerText: z.string().max(500).optional(),
    }),
  )
  .max(40);

// The server-issued snapshot is authoritative even after a teacher edits the source set.
export function parseAnswers(questions: AssessmentQuestion[], raw: unknown) {
  const submitted = Array.isArray(raw)
    ? raw.map((v) => ({ ...v, selectedOptionId: v?.selectedOptionId ?? v?.optionId ?? undefined }))
    : Object.entries(z.record(z.string(), z.union([z.number(), z.string(), z.null()])).parse(raw))
        .filter(([, v]) => v != null)
        .map(([questionId, selectedOptionId]) => ({ questionId, selectedOptionId }));
  const choices = answers.parse(submitted);
  const ids = new Set(choices.map((a) => a.questionId));
  if (
    ids.size !== choices.length ||
    choices.some((a) => {
      const q = questions.find((q, i) => (q.id ?? i + 1) === a.questionId);
      return (
        !q ||
        (a.selectedOptionId !== undefined &&
          !q.options?.some((o, j) => (o.id ?? j + 1) === a.selectedOptionId))
      );
    })
  ) throw new ApiError(400, 'Đáp án không khớp bộ câu hỏi.');
  return choices;
}

export function gradeAssessment(questions: AssessmentQuestion[], choices: z.infer<typeof answers>) {
  if (!questions.length) throw new ApiError(409, 'Lượt làm không có câu hỏi để chấm.');
  const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');
  const graded = questions.map((q, i) => {
    const choice = choices.find((a) => a.questionId === (q.id ?? i + 1)),
      correctOptionIds = (q.options ?? []).flatMap((o, j) => (o.isCorrect ? [o.id ?? j + 1] : []));
    const expected = q.answerText ?? q.options?.find((o) => o.isCorrect)?.optionText ?? '';
    return {
      questionId: q.id ?? i + 1,
      questionType: q.questionType,
      selectedOptionId: choice?.selectedOptionId ?? null,
      correctOptionIds,
      isCorrect:
        !!choice &&
        (choice.selectedOptionId !== undefined
          ? correctOptionIds.includes(choice.selectedOptionId)
          : !!choice.answerText && normalize(choice.answerText) === normalize(expected)),
      explanation: q.explanation ?? null,
    };
  });
  const correctCount = graded.filter((q) => q.isCorrect).length,
    score = Math.round((100 * correctCount) / questions.length);
  const details = questions.map((q, i) => ({
    prompt: q.questionText,
    options: q.options?.map((o) => o.optionText) ?? [q.answerText ?? ''],
    answer: q.options?.findIndex((o) => o.isCorrect) ?? 0,
    explanation: q.explanation ?? '',
    selected: q.options?.findIndex((o, j) => (o.id ?? j + 1) === graded[i].selectedOptionId) ?? -1,
    correct: graded[i].isCorrect,
  }));
  return { graded, correctCount, score, details };
}
