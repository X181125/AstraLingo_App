import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const upstream = new URL(process.env.ADMIN_CORE_URL ?? 'http://backend:4000');
const configuredOrigin = process.env.ADMIN_ORIGIN ? new URL(process.env.ADMIN_ORIGIN).origin : null;
const secure = configuredOrigin?.startsWith('https://') ?? false;
const urlBase = 'http://portal';
const cookieName = {
  access: secure ? '__Secure-astra_admin_access' : 'astra_admin_access',
  refresh: secure ? '__Secure-astra_admin_refresh' : 'astra_admin_refresh',
};
const staticFiles = new Map(await Promise.all([
  ['/', 'index.html', 'text/html; charset=utf-8'],
  ['/portal.css', 'portal.css', 'text/css; charset=utf-8'],
  ...['api.js', 'ui.js', 'login.js', 'learners.js', 'review.js', 'player.js', 'submissions.js', 'portal.js']
    .map(name => ['/' + name, name, 'application/javascript; charset=utf-8']),
].map(async ([path, file, type]) => [path, { body: await readFile(new URL('./public/' + file, import.meta.url)), type }])));

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readCookies(req) {
  const result = {};
  for (const pair of (req.headers.cookie ?? '').split(';')) {
    const [key, value] = pair.trim().split('=');
    if ((key === cookieName.access || key === cookieName.refresh) && /^[\w.-]+$/.test(value ?? '')) {
      result[key === cookieName.access ? 'access' : 'refresh'] = value;
    }
  }
  return result;
}

function setSession(res, session) {
  const cookie = (name, value, maxAge) =>
    `${name}=${value}; Path=/portal-api; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}${maxAge === undefined ? '' : '; Max-Age=' + maxAge}`;
  res.setHeader('Set-Cookie', [
    cookie(cookieName.access, session?.token ?? '', session ? 900 : 0),
    cookie(cookieName.refresh, session?.refreshToken ?? '', session ? undefined : 0),
  ]);
}

function verifyOrigin(req) {
  const origin = req.headers.origin;
  const expected = configuredOrigin ?? 'http://' + req.headers.host;
  if (origin !== expected) throw new HttpError(403, 'Nguồn yêu cầu không hợp lệ.');
}

async function readBody(req, maxBytes) {
  if (Number(req.headers['content-length']) > maxBytes) {
    req.resume();
    throw new HttpError(413, 'Dữ liệu quá lớn.');
  }
  const parts = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBytes) {
      req.resume();
      throw new HttpError(413, 'Dữ liệu quá lớn.');
    }
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

function go(req, path, { method = 'GET', token, body, timeout = 10_000 } = {}) {
  return fetch(new URL(path, upstream), {
    method,
    headers: {
      'X-Forwarded-For': req.socket.remoteAddress ?? '127.0.0.1',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(timeout),
  });
}

async function offerSession(req, res, path, payload) {
  const response = await go(req, path, { method: 'POST', body: JSON.stringify(payload) });
  const received = await response.json();
  if (!response.ok) {
    if (path.endsWith('/refresh') && response.status === 401) setSession(res, null);
    return json(res, response.status, received);
  }
  const session = received.data;
  if (session?.user?.role !== 'ADMIN') {
    if (session?.refreshToken) {
      await go(req, '/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: session.refreshToken }) })
        .catch(() => {});
    }
    setSession(res, null);
    throw new HttpError(403, 'Tài khoản này chưa có quyền quản trị.');
  }
  if (!session.token || !session.refreshToken) throw new HttpError(502, 'Máy chủ xác thực chưa sẵn sàng.');
  setSession(res, session);
  json(res, 200, { success: true, data: { name: session.user.name, email: session.user.email } });
}

const identifier = '[A-Za-z0-9_-]{1,128}';
const allowed = {
  GET: new RegExp('^/api/admin/(?:learners(?:/' + identifier + ')?|writing(?:/' + identifier + ')?|speaking(?:/' + identifier + '(?:/audio)?)?)$'),
  PUT: new RegExp('^/api/admin/(?:writing|speaking)/' + identifier + '/review$'),
  POST: new RegExp('^/api/admin/(?:writing/' + identifier + '/ai-feedback|speaking/' + identifier + '/(?:ai-feedback|transcript))$'),
};

async function handle(req, res) {
  const url = new URL(req.url ?? '/', urlBase);
  if (url.origin !== urlBase) throw new HttpError(404, 'Không tìm thấy trang.');
  if (req.method === 'GET' && url.pathname === '/healthz') return json(res, 200, { service: 'astralingo-admin' });
  if (req.method === 'GET' && staticFiles.has(url.pathname)) {
    const asset = staticFiles.get(url.pathname);
    res.writeHead(200, { 'Content-Type': asset.type });
    return res.end(asset.body);
  }
  if (!url.pathname.startsWith('/portal-api/')) throw new HttpError(404, 'Không tìm thấy trang.');
  url.pathname = '/api' + url.pathname.slice('/portal-api'.length);
  if (req.method === 'POST' || req.method === 'PUT') verifyOrigin(req);
  const session = readCookies(req);
  if (req.method === 'POST' && url.pathname === '/api/session/login') {
    let credentials;
    try {
      credentials = JSON.parse((await readBody(req, 4096)).toString());
    } catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(400, 'Dữ liệu đăng nhập không hợp lệ.');
    }
    return offerSession(req, res, '/api/auth/login', { email: credentials?.email, password: credentials?.password, supportsRefresh: true });
  }
  if (req.method === 'POST' && url.pathname === '/api/session/refresh') {
    if (!session.refresh) throw new HttpError(401, 'Vui lòng đăng nhập lại.');
    return offerSession(req, res, '/api/auth/refresh', { refreshToken: session.refresh });
  }
  if (req.method === 'POST' && url.pathname === '/api/session/logout') {
    if (session.refresh) await go(req, '/api/auth/logout', {
      method: 'POST', body: JSON.stringify({ refreshToken: session.refresh }),
    }).catch(() => {});
    setSession(res, null);
    return json(res, 200, { success: true, data: { signedOut: true } });
  }
  if (req.method === 'GET' && url.pathname === '/api/session') {
    if (!session.access) throw new HttpError(401, 'Vui lòng đăng nhập lại.');
    const response = await go(req, '/api/auth/me', { token: session.access });
    const result = await response.json();
    if (!response.ok) return json(res, response.status, result);
    if (result.data.role !== 'ADMIN') {
      setSession(res, null);
      throw new HttpError(403, 'Tài khoản này chưa có quyền quản trị.');
    }
    return json(res, 200, { success: true, data: { name: result.data.name, email: result.data.email } });
  }
  if (!allowed[req.method]?.test(url.pathname)) throw new HttpError(404, 'Không tìm thấy trang.');
  if (!session.access) throw new HttpError(401, 'Vui lòng đăng nhập lại.');
  const response = await go(req, url.pathname + url.search, {
    method: req.method,
    token: session.access,
    body: req.method === 'PUT' ? await readBody(req, 192 * 1024) : undefined,
    timeout: req.method === 'POST' ? 80_000 : 30_000,
  });
  const type = response.headers.get('content-type') ?? '';
  if (!(type.startsWith('application/json') || (url.pathname.endsWith('/audio') && type.startsWith('audio/')))) {
    throw new HttpError(502, 'Máy chủ trả dữ liệu không hợp lệ.');
  }
  const body = Buffer.from(await response.arrayBuffer());
  res.writeHead(response.status, { 'Content-Type': type, 'Content-Length': body.length });
  res.end(body);
}

export const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; media-src 'self' blob:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  try {
    await handle(req, res);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    if (error instanceof HttpError) return json(res, error.status, { error: { message: error.message } });
    console.error('Admin portal request failed:', error?.name);
    json(res, 502, { error: { message: 'Cổng quản trị chưa kết nối được hệ thống học tập.' } });
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(process.env.PORT ?? 4100), '0.0.0.0');
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
}
