import { createClient } from '@supabase/supabase-js';
import type { Config } from '../config.js';

export function privateBucket(config: Config) {
  if (!config.SUPABASE_URL || !config.SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(25_000) }) },
  }).storage.from(config.SUPABASE_MEDIA_BUCKET ?? 'astralingo-media');
}
