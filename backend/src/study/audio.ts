import type { Prisma, PrismaClient } from '@prisma/client';
import type { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import { ApiError, ok } from '../http.js';
import { privateBucket } from '../services/learning-services.js';
import { studyId, visibleLessons } from './lesson-content.js';

const audioMime = z.enum(['audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg']);
const audioBody = z.object({ mimeType: audioMime, data: z.base64().min(8).max(5_592_408) });
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

function metadata(media: { id: string; mimeType: string; objectKey: string | null }) {
  return { id: media.id, mimeType: media.mimeType, provider: media.objectKey ? 'supabase' : 'database' };
}

const mediaSelect = { id: true, mimeType: true, objectKey: true, ownerId: true } as const;

export async function requireOwnedAudio(db: Prisma.TransactionClient, audioId: string, userId: string) {
  const item = await db.studyMedia.findFirst({ where: { id: audioId, ownerId: userId }, select: { id: true } });
  if (!item) throw new ApiError(404, 'Không tìm thấy tệp âm thanh của bạn.');
}

export async function readAudio(db: Prisma.TransactionClient, config: Config, audioId: string) {
  const item = await db.studyMedia.findUnique({ where: { id: audioId } });
  if (!item) throw new ApiError(404, 'Không tìm thấy tệp âm thanh.');
  if (!item.objectKey && item.bytes) return { mimeType: item.mimeType, data: Buffer.from(item.bytes).toString('base64') };
  const bucket = privateBucket(config);
  if (!bucket || !item.objectKey) throw new ApiError(503, 'Kho âm thanh chưa sẵn sàng.');
  const { data, error } = await bucket.download(item.objectKey);
  if (error || !data || data.size > MAX_AUDIO_BYTES) throw new ApiError(502, 'Không tải được tệp âm thanh.');
  return { mimeType: item.mimeType, data: Buffer.from(await data.arrayBuffer()).toString('base64') };
}

function validAudio(bytes: Buffer, type: string) {
  if (bytes.length > MAX_AUDIO_BYTES || bytes.length < 12) return false;
  if (type.includes('m4a') || type === 'audio/mp4') return bytes.subarray(4, 8).toString('ascii') === 'ftyp';
  if (type === 'audio/wav') return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WAVE';
  if (type === 'audio/ogg') return bytes.subarray(0, 4).toString('ascii') === 'OggS';
  if (type === 'audio/webm') return bytes.subarray(0, 4).toString('hex') === '1a45dfa3';
  return bytes.subarray(0, 3).toString('ascii') === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
}

export async function storeAudio(
  db: PrismaClient,
  config: Config,
  userId: string,
  mimeType: string,
  bytes: Buffer<ArrayBuffer>,
) {
  if (!audioMime.safeParse(mimeType).success || !validAudio(bytes, mimeType)) {
    throw new ApiError(400, 'Tệp âm thanh không hợp lệ hoặc lớn hơn 4 MB.');
  }
  const bucket = privateBucket(config);
  const mediaId = crypto.randomUUID();
  const objectKey = bucket ? `${userId}/${mediaId}` : null;
  if (bucket && objectKey) {
    const { error } = await bucket.upload(objectKey, bytes, { contentType: mimeType, upsert: false });
    if (error) throw new ApiError(502, 'Không lưu được âm thanh lên Supabase Storage.');
  }
  try {
    const item = await db.studyMedia.create({
      data: { id: mediaId, ownerId: userId, mimeType, objectKey, bytes: objectKey ? null : bytes },
      select: mediaSelect,
    });
    return metadata(item);
  } catch (error) {
    if (bucket && objectKey) await bucket.remove([objectKey]).catch(() => undefined);
    throw error;
  }
}

export function registerAudioRoutes(router: Router, db: PrismaClient, config: Config) {
  router.post('/audio', async (req, res) => {
    const userId = res.locals.user.id as string;
    const { data, mimeType } = audioBody.parse(req.body);
    const bytes = Buffer.from(data, 'base64');
    ok(res, await storeAudio(db, config, userId, mimeType, bytes), 201);
  });

  router.get('/audio/:id', async (req, res) => {
    const userId = res.locals.user.id as string;
    const audioId = studyId.parse(req.params.id);
    const item = await db.studyMedia.findUnique({ where: { id: audioId }, select: mediaSelect });
    if (!item) throw new ApiError(404, 'Không tìm thấy tệp âm thanh.');
    if (item.ownerId !== userId) {
      const lesson = await db.contentItem.findFirst({ where: { ...visibleLessons(userId), practice: { path: ['audioId'], equals: audioId } }, select: { id: true } });
      if (!lesson) throw new ApiError(404, 'Không tìm thấy tệp âm thanh.');
    }
    const bucket = privateBucket(config);
    if (item.objectKey && bucket) {
      const { data, error } = await bucket.createSignedUrl(item.objectKey, 300);
      if (error || !data) throw new ApiError(502, 'Không mở được âm thanh.');
      return ok(res, { url: data.signedUrl, mimeType: item.mimeType });
    }
    ok(res, await readAudio(db, config, audioId));
  });
}
