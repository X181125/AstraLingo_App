import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { Answers, Placement } from './placement';

// Only answer choices are cached. Text and recordings stay in memory until explicitly submitted.
const key = (userId: string) => 'astralingo.placement.' + userId;

export async function restoreAnswers(userId: string, test: Placement): Promise<Answers> {
  try {
    const data = Platform.OS === 'web'
      ? sessionStorage.getItem(key(userId))
      : await SecureStore.getItemAsync(key(userId));
    if (!data) return {};
    const draft = JSON.parse(data);
    if (draft.version !== test.version || !Array.isArray(draft.choices)) return {};
    const answers: Answers = {};
    test.questions.forEach(({ id, options }, index) => {
      const value = draft.choices[index];
      if (Number.isInteger(value) && value >= 0 && value < options.length) answers[id] = value;
    });
    return answers;
  } catch {
    return {};
  }
}

export async function storeAnswers(userId: string, test: Placement, answers: Answers | null) {
  const value = answers && JSON.stringify({ version: test.version, choices: test.questions.map(q => answers[q.id] ?? null) });
  if (Platform.OS === 'web') {
    if (value) sessionStorage.setItem(key(userId), value);
    else sessionStorage.removeItem(key(userId));
  } else if (value) await SecureStore.setItemAsync(key(userId), value);
  else await SecureStore.deleteItemAsync(key(userId));
}
