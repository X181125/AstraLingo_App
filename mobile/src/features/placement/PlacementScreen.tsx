import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { Pending } from '@/ui/Learning';
import { PlacementExam } from './PlacementExam';
import { PlacementResult } from './PlacementResult';
import { useAuth } from '@/core/auth';
import { api } from '@/core/api';
import { addSpeakingSample, type Placement, type PlacementResult as Result } from './placement';
import type { User } from '@/models/types';

export default function PlacementScreen() {
  const { user } = useAuth();
  const { from } = useLocalSearchParams<{ from?: string }>();
  if (!user) return <LearningScreen title="Kiểm tra đầu vào" back />;
  return <Assessment key={user.id} userId={user.id} fromOnboarding={from === 'onboarding'} />;
}

function Assessment({ userId, fromOnboarding }: { userId: string; fromOnboarding: boolean }) {
  const auth = useAuth();
  const query = useFocusedData<Placement>('/placement');
  const [submitted, setSubmitted] = useState<Placement>();
  const test = query.data ?? submitted;
  const result = submitted?.result ?? test?.result;
  useEffect(() => {
    if (query.data?.result) setSubmitted(query.data);
  }, [query.data]);
  useEffect(() => {
    if (!result) return;
    const abort = new AbortController();
    void api<User>('/auth/me', { token: auth.token, signal: abort.signal })
      .then(user => { if (!abort.signal.aborted) auth.updateUser(user); })
      .catch(() => undefined);
    return () => abort.abort();
  }, [result, auth.token]);
  function apply(result: Result) {
    if (test) setSubmitted({ ...test, result });
    if (auth.user && !test?.result) auth.updateUser({ ...auth.user, level: result.level });
    query.reload();
  }
  if (test && !result) return <PlacementExam key={test.version} test={test} userId={userId} onComplete={apply} />;
  return <LearningScreen title={result ? 'Kết quả đầu vào' : 'Kiểm tra đầu vào'} back>
    <Pending loading={!result && query.loading} error={query.error} reload={query.reload} />
    {result && test && <PlacementResult result={result} speakingPrompt={test.speakingPrompt}
      fromOnboarding={fromOnboarding} onRefresh={query.reload} refreshing={query.loading}
      onAddSpeaking={async id => apply(await addSpeakingSample(auth.token, id))} />}
  </LearningScreen>;
}
