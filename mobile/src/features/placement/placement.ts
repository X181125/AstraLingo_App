import { api } from '@/core/api';

export const placementBands = ['A1', 'A2', 'B1', 'B2'] as const;
export type Band = (typeof placementBands)[number];
type PlacementQuestion = {
  id: string;
  skill: 'READING' | 'LISTENING';
  level: Band;
  text: string;
  passage?: string;
  audioUrl?: string;
  options: string[];
};
export type SampleResult = {
  status: 'missing' | 'pending' | 'reviewed';
  level: Band | null;
  attemptId: string | null;
};
export type PlacementResult = {
  level: Band;
  reading: Band;
  listening: Band;
  readingBelowA1: boolean;
  listeningBelowA1: boolean;
  writing: SampleResult;
  speaking: SampleResult;
};
export type Placement = {
  version: string;
  questions: PlacementQuestion[];
  writingPrompt: string;
  speakingPrompt: string;
  result: PlacementResult | null;
};
export type Answers = Record<string, number>;

export function submitPlacement(
  token: string | null,
  version: string,
  answers: Answers,
  writingText: string,
  audioId?: string,
) {
  return api<PlacementResult>('/placement/submit', {
    token, method: 'POST', body: { version, answers, writingText: writingText.trim(), audioId },
  });
}

export function addSpeakingSample(token: string | null, audioId: string) {
  return api<PlacementResult>('/placement/speaking', { token, method: 'POST', body: { audioId } });
}

// Keep questions about the same text or recording together so a learner can refer back to it.
export function stimulusGroups(questions: PlacementQuestion[]) {
  const groups: PlacementQuestion[][] = [];
  for (const question of questions) {
    const group = groups[groups.length - 1];
    const previous = group?.[0];
    if (previous && previous.skill === question.skill && previous.level === question.level
        && previous.passage === question.passage && previous.audioUrl === question.audioUrl) {
      group.push(question);
    } else {
      groups.push([question]);
    }
  }
  return groups;
}
