import { z } from 'zod';
import type { GenerationConfig } from './ai-audit.js';
import type { AiMedia } from './openai-ai.js';
import { requestGeneration } from './generation.js';
export { aiCapabilities } from './generation.js';

export const question = z
  .object({
    prompt: z.string().trim().min(1).max(400),
    options: z.array(z.string().trim().min(1).max(200)).min(2).max(5),
    answer: z.number().int().min(0),
    explanation: z.string().trim().max(500).default(''),
  })
  .refine((item) => item.answer < item.options.length, 'Đáp án phải là một lựa chọn hợp lệ.');
export const flashcard = z.object({
  front: z.string().trim().min(1).max(180),
  back: z.string().trim().min(1).max(500),
});
const feedback = z.object({
  score: z.number().int().min(0).max(100),
  strengths: z.array(z.string()).max(8),
  improvements: z.array(z.string()).max(8),
  criteria: z
    .array(z.object({ name: z.string(), score: z.number().int().min(0).max(100), comment: z.string() }))
    .max(8),
  segments: z
    .array(z.object({ second: z.number().nonnegative(), comment: z.string() }))
    .max(20)
    .default([]),
});
const evidence=z.object({strengths:z.array(z.string()).max(6),improvements:z.array(z.string()).max(6)});
const analyses={
  'band-estimate':z.object({overallBand:z.number().min(0).max(9),cefrLevel:z.enum(['A1','A2','B1','B2','C1','C2']),confidence:z.string(),rationale:z.string()}),
  'error-map':z.object({errors:z.array(z.object({type:z.string(),original:z.string(),suggestion:z.string(),explanation:z.string()})).max(20)}),
  'improved-version':z.object({improvedText:z.string().min(1)}),
  'paragraph-breakdown':z.object({paragraphs:z.array(evidence.extend({paragraphIndex:z.number().int(),text:z.string(),summary:z.string()})).max(20)}),
  'vocab-analysis':evidence.extend({range:z.string(),precision:z.string(),repetition:z.string(),suggestedWords:z.array(z.object({word:z.string(),meaning:z.string(),example:z.string()})).max(10)}),
  'grammar-analysis':evidence.extend({accuracy:z.string(),sentenceControl:z.string(),errorPatterns:z.array(z.string()),correctionExamples:z.array(z.object({original:z.string(),corrected:z.string(),explanation:z.string()})).max(12)}),
  'cohesion-analysis':evidence.extend({organization:z.string(),linking:z.string(),flow:z.string(),linkingDevices:z.array(z.string())}),
  'task-achievement':evidence.extend({response:z.string(),coverage:z.string(),relevance:z.string(),missingPoints:z.array(z.string())}),
};
type WritingAnalysis = keyof typeof analyses;
export const writingAnalyses=Object.keys(analyses) as WritingAnalysis[];
export async function analyzeWriting(config:GenerationConfig,aspect:WritingAnalysis,assignment:string,text:string) {
  const schema=analyses[aspect];
  const instruction='Assess this English writing sample for '+aspect+'. Give specific feedback in Vietnamese with English examples. Use this JSON schema: '+JSON.stringify(z.toJSONSchema(schema));
  return await requestGeneration(config,instruction,schema,JSON.stringify({assignment,text}));
}
const tasks = {
  'speech-notes':{prompt:'Listen to the attached English learner recording. Identify actionable pronunciation, grammar, vocabulary or fluency problems grounded in the recording, with timestamp seconds, explanation and a suggestion in Vietnamese. Use JSON {"segments":[{"startSec":0,"endSec":1,"issueType":"fluency","message":"...","suggestion":"..."}]}. Return no issues when unsupported.',schema:z.object({segments:z.array(z.object({startSec:z.number().nonnegative(),endSec:z.number().nonnegative(),issueType:z.enum(['fluency','pronunciation','grammar','vocabulary']),message:z.string(),suggestion:z.string()})).max(25)})},
  transcription: {
    prompt:
      'Transcribe only the English actually audible in the attached recording. Return JSON {"segments":[{"startSec":0,"endSec":2,"text":"..."}]}. Use seconds measured from the beginning. For silence return an empty array.',
    schema: z.object({
      segments: z
        .array(
          z
            .object({
              startSec: z.number().nonnegative(),
              endSec: z.number().nonnegative(),
              text: z.string().min(1).max(1200),
            })
            .refine((s) => s.endSec >= s.startSec),
        )
        .max(180),
    }),
  },
  lexicon: {
    prompt:
      'Explain this English word. Give IPA when known, its Vietnamese translation, a short English definition and one original English example. Return JSON with word, phonetic, translation, definition, example.',
    schema: z.object({
      word: z.string(),
      phonetic: z.string().nullable(),
      translation: z.string(),
      definition: z.string(),
      example: z.string(),
    }),
  },
  tutor: {
    prompt:
      'Provide the specified English learning activity. Explanations should use Vietnamese and quote English examples. Return JSON {"text":"..."}.',
    schema: z.object({ text: z.string().min(1) }),
  },
  explain: {
    prompt:
      'Explain the English word or sentence in Vietnamese, with English examples and context. Return JSON {"text":"..."}.',
    schema: z.object({ text: z.string() }),
  },
  'image-vocabulary': {
    prompt:
      'Identify vocabulary from the attached image. Return JSON {"words":[{"front":"English word","back":"Vietnamese definition and example"}]}. Only include visible items.',
    schema: z.object({ words: z.array(flashcard).max(20) }),
  },
  outline: {
    prompt:
      'Help the learner prepare a writing response. Include brainstorm, outline, thesis, topic sentences, vocabulary and checklist, in Vietnamese with English examples. Return JSON {"text":"..."}.',
    schema: z.object({ text: z.string() }),
  },
  'listening-guide': {
    prompt:
      'Use the English transcript to prepare a listening study guide with key words, warm-up question, two post-listening discussion questions, one shadowing line and a pronunciation focus. Explain in Vietnamese and quote English phrases. Return JSON {"text":"..."}.',
    schema: z.object({ text: z.string() }),
  },
  'writing-revision': {
    prompt:
      'Help a learner revise a draft against the assignment. Explain grammar, vocabulary, coherence and tone choices, with short rewritten examples. Do not grade or write a full replacement essay. Answer in Vietnamese. Return JSON {"text":"..."}.',
    schema: z.object({ text: z.string() }),
  },
  flashcards: {
    prompt:
      'Generate useful English study flashcards with Vietnamese meanings. Return JSON {"cards":[{"front":"...","back":"..."}]}. Generate no more than 12 cards.',
    schema: z.object({ cards: z.array(flashcard).min(1).max(12) }),
  },
  questions: {
    prompt:
      'Write up to five multiple-choice questions grounded in the submitted English passage or transcript. Return JSON {"questions":[{"prompt":"...","options":["...","..."],"answer":0,"explanation":"..."}]}. Answer is a zero-based index.',
    schema: z.object({ questions: z.array(question).min(1).max(5) }),
  },
  'writing-feedback': {
    prompt:
      'Grade the essay against its assignment. Assess task completion, organization, grammar and vocabulary. Respond in Vietnamese. Return JSON with score (integer 0-100), strengths (strings), improvements (strings), criteria (array of name, score, comment).',
    schema: feedback,
  },
  'speaking-feedback': {
    prompt:
      'Listen to the recording and assess pronunciation, fluency, grammar, vocabulary, coherence and task completion against the assignment. Respond in Vietnamese using this JSON shape: {"score":0,"strengths":["..."],"improvements":["..."],"criteria":[{"name":"...","score":0,"comment":"..."}],"segments":[{"second":0,"comment":"..."}]}. All scores are integers from 0 to 100. Use at most 8 strengths, 8 improvements, 8 criteria and 20 timestamp comments. Timestamps are numeric seconds from the start of the recording. Omit unsupported observations by using empty arrays. If speech is inaudible, give a score of 0 and explain how to rerecord.',
    schema: feedback,
  },
};

type Task = keyof typeof tasks;

export async function generate<K extends Task>(
  config: GenerationConfig,
  task: K,
  text: string,
  media?: AiMedia,
): Promise<z.infer<(typeof tasks)[K]['schema']>> {
  const definition = tasks[task];
  return await requestGeneration(config, definition.prompt, definition.schema, text, media, task) as z.infer<(typeof tasks)[K]['schema']>;
}
