export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export type ApiOptions = { method?: string; body?: unknown; token?: string | null; signal?: AbortSignal; timeoutMs?: number };
export function createApiClient(baseUrl: string, requireHttps = false) {
  return async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
    if (!baseUrl || (requireHttps && !/^https:\/\//i.test(baseUrl))) throw new ApiError('Bản ứng dụng chưa được cấu hình địa chỉ API HTTPS. Liên hệ người cung cấp bản cài.', 0);
    const controller = new AbortController();
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort);
    if (options.signal?.aborted) controller.abort();
    const timeout = setTimeout(abort, options.timeoutMs ?? 15_000);
    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
        method: options.method ?? 'GET', signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) },
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      });
      // Nginx can return HTML for 413/502; preserve the HTTP status.
      const payload = await response.json().catch(error => {
        if (controller.signal.aborted) throw error;
        return null;
      });
      if (!response.ok) {
        const fallback = response.status === 413 ? 'Dữ liệu gửi lên quá lớn.' : response.status === 429 ? 'Bạn thử quá nhiều lần. Vui lòng thử lại sau.' : 'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.';
        throw new ApiError(typeof payload?.error?.message === 'string' ? payload.error.message : fallback, response.status);
      }
      if (payload?.success !== true || payload.data == null) throw new ApiError('Phản hồi từ máy chủ không hợp lệ.', response.status);
      return payload.data as T;
    } catch (error) {
      if (error instanceof ApiError || options.signal?.aborted) throw error;
      throw new ApiError('Chưa kết nối được máy chủ. Kiểm tra kết nối mạng rồi thử lại.', 0);
    } finally { clearTimeout(timeout); options.signal?.removeEventListener('abort', abort); }
  };
}

type Renew = (token: string) => Promise<string | null>;

// A retry always goes straight to the transport. Never replay a request in a
// different account after sign-out or an interrupted navigation.
export function withSessionRefresh(directApi: ReturnType<typeof createApiClient>, getRefresh: () => Renew | undefined) {
  return async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
    const refresh = getRefresh();
    try {
      return await directApi<T>(path, options);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401 || !options.token ||
          options.signal?.aborted || !refresh || refresh !== getRefresh()) throw error;
      const renewed = await refresh(options.token);
      if (!renewed || options.signal?.aborted) throw error;
      return directApi<T>(path, { ...options, token: renewed });
    }
  };
}
