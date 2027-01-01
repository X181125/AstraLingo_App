let refreshing;
let signingOut = false;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
async function api(path, { method = 'GET', body, signal, binary = false } = {}, retry = true) {
  const response = await fetch('/portal-api' + path, {
    method, signal,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch((error) => {
    if (signal?.aborted) throw error;
    throw new RequestError(0, 'Không kết nối được máy chủ. Kiểm tra kết nối mạng rồi thử lại.');
  });
  if (response.ok && binary) return response.blob();
  const payload = await response.json().catch(() => null);
  if (response.status === 401 && retry && !signingOut && !signal?.aborted && !path.startsWith('/session/')) {
    if (!refreshing) {
      refreshing = api('/session/refresh', { method: 'POST' }, false).finally(() => { refreshing = undefined; });
    }
    const session = await refreshing;
    if (path === '/session') return session;
    return api(path, { method, body, signal, binary }, false);
  }
  if (!response.ok || payload?.data == null) {
    throw new RequestError(response.status, payload?.error?.message ?? 'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.');
  }
  return payload.data;
}

export async function logout() {
  signingOut = true;
  try {
    await refreshing?.catch(() => undefined);
    await api('/session/logout', { method: 'POST' });
  } finally {
    signingOut = false;
  }
}

export { api, signingOut };
