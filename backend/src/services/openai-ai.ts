import { spawn } from 'node:child_process';
import { mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { ApiError } from '../http.js';

export type AiMedia = { mimeType: string; data: string };

const audioTypes = new Map([
  ['audio/wav', { extension: 'wav', demuxer: 'wav' }],
  ['audio/mpeg', { extension: 'mp3', demuxer: 'mp3' }],
  ['audio/mp4', { extension: 'm4a', demuxer: 'mov' }],
  ['audio/m4a', { extension: 'm4a', demuxer: 'mov' }],
  ['audio/x-m4a', { extension: 'm4a', demuxer: 'mov' }],
  ['audio/webm', { extension: 'webm', demuxer: 'matroska' }],
  ['audio/ogg', { extension: 'ogg', demuxer: 'ogg' }],
]);

function audioType(media: AiMedia) {
  const type = audioTypes.get(media.mimeType);
  if (!type) throw new ApiError(400, 'Định dạng bản ghi chưa được hỗ trợ.');
  return type;
}

async function toChatAudio(media: AiMedia, signal: AbortSignal) {
  const { extension, demuxer } = audioType(media);
  if (extension === 'wav' || extension === 'mp3') return { data: media.data, format: extension };

  const folder = await mkdtemp(join(tmpdir(), 'astralingo-audio-'));
  const input = join(folder, 'recording.' + extension);
  try {
    await writeFile(input, Buffer.from(media.data, 'base64'), { mode: 0o600, signal });
    const converted = await new Promise<Buffer>((resolve, reject) => {
      const child = spawn('ffmpeg', [
        '-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'file,pipe',
        '-f', demuxer, '-i', input, '-map', '0:a:0', '-ac', '1', '-ar', '24000',
        '-c:a', 'libmp3lame', '-b:a', '48k', '-f', 'mp3', 'pipe:1',
      ], { signal, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
      const chunks: Buffer[] = [];
      let bytes = 0;
      let failure: Error | undefined;
      child.stdout.on('data', (chunk: Buffer) => {
        if (failure) return;
        bytes += chunk.length;
        if (bytes > 6 * 1024 * 1024) {
          failure = new ApiError(413, 'Bản ghi sau khi chuyển đổi quá lớn. Hãy dùng một đoạn ngắn hơn.');
          child.kill();
        } else chunks.push(chunk);
      });
      child.on('error', (error: NodeJS.ErrnoException) => {
        failure ??= error.code === 'ENOENT'
          ? new ApiError(503, 'Máy chủ cần FFmpeg để xử lý định dạng bản ghi này.')
          : error;
      });
      child.on('close', (code) => {
        if (failure) reject(failure);
        else if (code === 0 && bytes > 0) resolve(Buffer.concat(chunks));
        else reject(new ApiError(422, 'Không đọc được âm thanh trong bản ghi. Hãy ghi lại hoặc thử tệp WAV/MP3.'));
      });
    });
    return { data: converted.toString('base64'), format: 'mp3' };
  } finally {
    await unlink(input).catch(() => {});
    await rmdir(folder).catch(() => {});
  }
}

async function openAiRequest(path: string, key: string, body: Record<string, unknown>, signal: AbortSignal): Promise<unknown> {
  const response = await fetch('https://api.openai.com/v1' + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (response.status === 429) throw new ApiError(502, 'OpenAI đang giới hạn lượt dùng hoặc project đã hết hạn mức.');
  if ([401, 403, 404].includes(response.status)) {
    throw new ApiError(502, 'OpenAI chưa sẵn sàng. Hãy kiểm tra API key và quyền sử dụng mô hình của project.');
  }
  if (!response.ok) throw new Error('OpenAI request failed');
  return response.json();
}

function parseJson(text: string) {
  const json = text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1');
  return JSON.parse(json) as unknown;
}

export async function requestOpenAiGeneration(
  key: string, model: string, instructions: string, text: string, media: AiMedia | undefined, signal: AbortSignal,
) {
  if (media?.mimeType.startsWith('audio/')) {
    const input = await toChatAudio(media, signal);
    const result = await openAiRequest('/chat/completions', key, {
      model, modalities: ['text'], store: false, max_completion_tokens: 4096,
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: [{ type: 'text', text }, { type: 'input_audio', input_audio: input }] },
      ],
    }, signal);
    const { choices } = z.object({ choices: z.array(z.object({
      finish_reason: z.string(),
      message: z.object({ content: z.string().nullable() }),
    })) }).parse(result);
    const choice = choices[0];
    if (choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string') throw new Error('Missing audio analysis');
    return parseJson(choice.message.content);
  }
  const result = await openAiRequest('/responses', key, {
    model, store: false, max_output_tokens: 4096, text: { format: { type: 'json_object' } },
    input: [
      { role: 'developer', content: [{ type: 'input_text', text: instructions }] },
      { role: 'user', content: [
        { type: 'input_text', text },
        ...(media ? [{ type: 'input_image', image_url: 'data:' + media.mimeType + ';base64,' + media.data, detail: 'auto' }] : []),
      ] },
    ],
  }, signal);
  const { output } = z.object({
    status: z.literal('completed'),
    output: z.array(z.object({
      type: z.string(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    })),
  }).parse(result);
  const answer = output.filter((item) => item.type === 'message')
    .flatMap((item) => item.content ?? []).filter((part) => part.type === 'output_text')
    .map((part) => part.text).join('');
  if (!answer) throw new Error('Missing text analysis');
  return parseJson(answer);
}
