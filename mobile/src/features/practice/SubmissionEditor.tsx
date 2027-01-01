import { WritingDraftTools } from './WritingTools';
import { Choice, Copy, Input, Section } from '@/ui/Learning';
import { Listen, Recorder } from '@/ui/PracticeAudio';
import { Button } from '@/ui/UI';
import { type Practice } from '@/models/learning';
import type { PracticeSession } from './usePracticeSession';

export function SubmissionEditor({ session, lesson }: { session: PracticeSession; lesson: Practice }) {
  const { writing, section, resumable, draftId, text, audio, audioId, recording, setRecording,
    action, ai, selectAttempt, autoSpeakingFeedback, setAutoSpeakingFeedback, save,
    updateWriting, updateRecording } = session;
  const disabled = recording || (writing ? !text.trim() : !audio && !audioId);
  return (
    <Section title={writing ? 'Soạn bài viết' : 'Ghi âm và nộp bài'}>
      {section === 'practice' && resumable && !draftId && !text && !audio && !audioId && (
        <Button secondary label="Tiếp tục bản nháp" onPress={() => selectAttempt(resumable)} />
      )}
      {writing ? (
        <>
          <Input
            label="Bài viết của bạn"
            multiline
            value={text}
            onChangeText={updateWriting}
            maxLength={15_000}
            editable={!action.busy}
          />
          <Copy>{text.trim().split(/\s+/).filter(Boolean).length} từ</Copy>
          {ai.data?.available && (
            <WritingDraftTools key={draftId ?? 'new'} promptId={lesson.publicId} draft={text} />
          )}
        </>
      ) : (
        <>
          <Recorder
            key={draftId ?? 'new'}
            disabled={action.busy}
            onRecordingChange={setRecording}
            onRecorded={updateRecording}
          />
          {!!audioId && !audio && <Listen key={audioId} audioId={audioId} />}
          <Copy>Bản ghi đã nộp sẽ được gửi tới giáo viên để nghe và chấm.</Copy>
          {ai.data?.available && (
            <>
              <Choice label="Chấm thử với AI khi nộp" selected={autoSpeakingFeedback}
                onPress={() => setAutoSpeakingFeedback((value) => !value)} />
              {autoSpeakingFeedback && <Copy>Bản ghi sẽ được gửi tới {ai.data.provider === 'openai' ? 'OpenAI' : 'Gemini'} để nhận góp ý tự động.</Copy>}
            </>
          )}
        </>
      )}
      <Button
        label="Lưu bản nháp"
        secondary
        loading={action.busy}
        disabled={disabled}
        onPress={() => void action.run(() => save(false))}
      />
      <Button
        label="Nộp bài"
        loading={action.busy}
        disabled={disabled}
        onPress={() => void action.run(() => save(true))}
      />
    </Section>
  );
}
