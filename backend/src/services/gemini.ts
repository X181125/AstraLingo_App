import { ApiError } from '../http.js';
import type { AiMedia } from './openai-ai.js';

export async function requestGemini(
  key: string, model: string, instruction: string, text: string, media: AiMedia | undefined, signal: AbortSignal,
) {
  const mediaPart = media && {
    data: media.data,
    mimeType: ['audio/mp4', 'audio/x-m4a'].includes(media.mimeType) ? 'audio/m4a' : media.mimeType,
  };
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instruction }] },
        contents: [{ parts: [{ text }, ...(mediaPart ? [{ inlineData: mediaPart }] : [])] }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 4096 },
      }),
    },
  );
  if (response.status === 429) throw new ApiError(502, 'Gemini đang giới hạn lượt xử lý. Hãy chờ rồi thử lại.');
  if ([401, 403, 404].includes(response.status)) {
    throw new ApiError(502, 'Gemini chưa sẵn sàng. Quản trị viên cần kiểm tra quyền của API key và tên mô hình.');
  }
  if (!response.ok) throw new Error('Provider returned an error');
  const payload = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };
  const json = payload.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('');
  if (!json) throw new Error('Missing content');
  return JSON.parse(json) as unknown;
}
