import { useState } from 'react';
import { Button } from '../UI';
import { ActionNotice, Copy, Panel, useAction } from '../Learning';
import { Recorder } from '../PracticeAudio';
import { uploadRecording, type Recording } from '../../src/audio';
import { useAuth } from '../../src/auth';

export function SpeakingSample({ prompt, onSubmit, onDefer }: {
  prompt: string;
  onSubmit: (audioId: string) => Promise<void>;
  onDefer?: () => Promise<void>;
}) {
  const { token } = useAuth();
  const [recording, setRecording] = useState<Recording>();
  const [uploadedId, setUploadedId] = useState<string>();
  const [isRecording, setIsRecording] = useState(false);
  const action = useAction();

  return (
    <Panel>
      <Copy>{prompt}</Copy>
      <Recorder allowFile disabled={action.busy} onRecordingChange={setIsRecording}
        onRecorded={value => { setRecording(value); setUploadedId(undefined); }} />
      <ActionNotice action={action} />
      <Button label={onDefer ? 'Nộp bài kiểm tra' : 'Gửi bài nói'} icon="send-outline"
        loading={action.busy} disabled={!recording || isRecording}
        onPress={() => void action.run(async () => {
          if (!recording) return;
          const id = uploadedId ?? await uploadRecording(token, recording);
          setUploadedId(id);
          await onSubmit(id);
        })} />
      {onDefer && <>
        <Copy>Nếu chưa thể ghi âm, bạn có thể gửi phần Nói sau từ Hồ sơ.</Copy>
        <Button secondary label="Nộp trước, bổ sung phần Nói sau" disabled={action.busy || isRecording}
          onPress={() => void action.run(onDefer)} />
      </>}
    </Panel>
  );
}
