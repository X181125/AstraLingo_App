import { readFileSync, writeFileSync } from 'node:fs';
import { expandRoute } from '../src/contract-routes.js';
import { openApiDocument as api } from '../src/openapi.js';
import mobile from '../test/mobile-routes.json' with { type: 'json' };

type Shape = {
  $ref?: string; type?: string | string[]; const?: unknown; enum?: string[];
  properties?: Record<string, Shape>; required?: string[]; additionalProperties?: boolean | Shape;
  items?: Shape; anyOf?: Shape[]; oneOf?: Shape[]; allOf?: Shape[];
  default?: unknown; pattern?: string; format?: string; contentEncoding?: string;
  minimum?: number; maximum?: number; minLength?: number; maxLength?: number; minItems?: number; maxItems?: number;
};
type Content = Record<string, { schema: Shape }>;
type Operation = {
  summary: string; description?: string; security?: unknown[];
  parameters: { in: string; name: string; required?: boolean; schema: Shape }[];
  requestBody?: { required: boolean; content: Content };
  responses: Record<string, { content?: Content }>;
};

function shape(s: Shape): string {
  if (s.$ref) return s.$ref.split('/').pop()!;
  if ('const' in s) return JSON.stringify(s.const);
  if (s.enum) return s.enum.map(String).join(' / ');
  const variants = s.anyOf ?? s.oneOf ?? s.allOf;
  const union = variants?.map(shape).join(s.allOf ? ' & ' : ' hoặc ');
  let value = Array.isArray(s.type) ? s.type.join(' hoặc ') : s.type ?? '';
  if (s.properties) {
    value = '{' + Object.entries(s.properties).map(([name, sub]) =>
      name + (s.required?.includes(name) ? '' : '?') + ': ' + shape(sub)).join(', ') + '}';
  } else if (s.required?.length) value = 'cần ' + s.required.join(', ');
  else if (typeof s.additionalProperties === 'object') value = '{[key]: ' + shape(s.additionalProperties) + '}';
  else if (s.items) value = '[' + shape(s.items) + ']';
  if (union) value += value ? ' (' + union + ')' : union;
  if (s.format || s.contentEncoding) value += '(' + (s.format ?? s.contentEncoding) + ')';
  if (s.pattern) value += ' ~ ' + s.pattern;
  const min = s.minimum ?? s.minLength ?? s.minItems;
  const max = s.maximum ?? s.maxLength ?? s.maxItems;
  if (min !== undefined || max !== undefined) value += ' ' + (min ?? '') + '..' + (max ?? '');
  if (s.default !== undefined) value += ' = ' + JSON.stringify(s.default);
  return value || 'JSON';
}

function code(value: string) {
  return '`' + value.replaceAll('|', '\\|') + '`';
}

function payload(content: Content, response = false) {
  return Object.entries(content).map(([mime, { schema }]) => {
    const fields = schema.properties;
    if (response && fields?.success?.const === true && fields.data && Object.keys(fields).length === 2)
      return 'data ' + code(shape(fields.data));
    return (mime === 'application/json' ? '' : code(mime) + ' ') + code(shape(schema));
  }).join('<br>');
}

function input(operation: Operation) {
  const fields = operation.parameters.filter(p => !(p.in === 'path' && p.schema.enum)).map(p =>
    p.in + ' ' + code(p.name + (p.required ? '' : '?') + ': ' + shape(p.schema)));
  const body = operation.requestBody;
  if (body) fields.push((body.required ? 'body ' : 'body? ') + payload(body.content));
  return fields.join('<br>') || '—';
}

function output(op: Operation) {
  const ok = [], errors = [];
  for (const [status, response] of Object.entries(op.responses)) {
    if (Number(status) < 400) ok.push(status);
    else errors.push(status + (response.content ? ' ' + payload(response.content) : ''));
  }
  // document() emits the same schema for all successful statuses on an operation.
  return ok.join('/') + ' ' + payload(op.responses[ok[0]].content!, true) + '<br>Lỗi ' + errors.join(', ');
}

const guides = [
  ['auth', 'Phiên, tài khoản và phân quyền'], ['study', 'Xếp lớp, lộ trình và bốn kỹ năng'],
  ['exams', 'Online Exam và Mini Quiz'], ['vocabulary', 'Từ điển và ôn thẻ'], ['admin', 'Chấm và công bố điểm'],
];
const groups = new Map<string, string[]>();
const manifest = new Set(mobile);
const seen = new Set<string>();
let total = 0;
for (const [path, methods] of Object.entries(api.paths)) {
  const group = path.split('/')[1];
  if (!groups.has(group)) groups.set(group, []);
  for (const [method, op] of Object.entries(methods as Record<string, Operation>)) {
    total++;
    const scope = op.security?.length === 0 ? 'Công khai' : group === 'admin' ? 'JWT · ADMIN' : 'JWT';
    for (const route of expandRoute(method, path, op)) {
      if (seen.has(route)) throw new Error('Duplicate route ' + route);
      seen.add(route);
      const label = manifest.has(route) ? ' · M' : '';
      const description = [op.summary, op.description].filter(Boolean).join('<br>').replaceAll('|', '\\|');
      groups.get(group)!.push('| ' + code(route) + '<br>' + scope + label + ' | ' + description + ' | ' +
        input(op) + ' | ' + output(op) + ' |');
    }
  }
}
const missing = mobile.filter(route => !seen.has(route));
if (missing.length) throw new Error('Missing mobile contracts\n' + missing.join('\n'));

const ordered = [...groups].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
const models: Record<string, Shape> = api.components.schemas;
const lines = [
  '# AstraLingo · API contract',
  '',
  '> Sinh từ [OpenAPI](backend/src/openapi.ts) và [các module hợp đồng](backend/src/contracts). Chạy ' +
    code('npm --prefix backend run docs:api') + ' sau khi sửa nguồn. CI kiểm tra bằng ' + code('npm --prefix backend run docs:api -- --check') + '.',
  '',
  '**' + total + ' thao tác OpenAPI** tạo ra **' + seen.size + ' cặp phương thức và đường dẫn** sau khi tách các giá trị enum cố định. ' +
    '**' + manifest.size + '/' + mobile.length + '** cặp có ký hiệu **M** thuộc [danh sách tương thích mobile](backend/test/mobile-routes.json). ' +
    'Số còn lại bao gồm các luồng bổ sung của AstraLingo. Độ phủ này đo phương thức và đường dẫn. [Báo cáo kiểm thử](docs/testing/TEST_REPORT.md) ghi phạm vi đã chạy thực tế.',
  '',
  '## Cách đọc',
  '',
  '- Mở ' + code('GET /api/openapi.json') + ' để nhập OpenAPI 3.1 vào Postman. Ví dụ trên Docker dùng ' +
    code('http://localhost:8080') + ' cộng đường dẫn trong bảng. Gửi JSON trừ khi bảng ghi kiểu nội dung khác.',
  '- Dùng ' + code('Authorization: Bearer <access-token>') + ' cho JWT. API quản trị kiểm tra thêm vai trò ADMIN. Cổng giáo viên quản lý phiên riêng, xem hướng dẫn bên dưới.',
  '- Thay ' + code(':id') + ' theo thứ tự tham số path. ' + code('publicId') + ' là số. Các mã chuỗi như ' + code('attemptId') + ' thuộc ngữ cảnh riêng. Không dùng mã bài thay mã lượt.',
  '- ' + code('?') + ' là tùy chọn. ' + code('[T]') + ' là mảng. ' + code('a..b') + ' là khoảng giá trị số, độ dài chuỗi hoặc số phần tử. ' +
    code('=') + ' chỉ giá trị mặc định. ' + code('object') + ' và ' + code('JSON') + ' cho phép dữ liệu mở. Xem [mô hình dữ liệu](#models) cho kiểu có tên.',
  '- Khi bảng ghi ' + code('data T') + ', phản hồi là ' + code('{"success":true,"data":T}') + '. Các dạng khác ghi nguyên cấu trúc trả về, kể cả phân trang và tệp.',
  '- Lỗi JSON dùng ' + code('{"error":{"status":400,"message":"…"}}') + '. Mã thường gặp gồm 400 sai dữ liệu, 401 thiếu phiên, 403 thiếu quyền, 404 không tìm thấy, 409 xung đột, 413 vượt dung lượng, 429 quá hạn mức và 502/503 khi dịch vụ phụ thuộc gặp lỗi. Bảng ghi lỗi của từng thao tác. Lỗi hạ tầng có thể phát sinh trước handler.',
  '',
  '## Hướng dẫn theo luồng',
  '',
  ...guides.map(([file, title]) => '- [' + title + '](docs/api-contracts/' + file + '.md)'),
  '',
  '## Tra cứu theo tài nguyên',
  '',
  ordered.map(([group, rows]) => '[' + group + ' (' + rows.length + ')](#api-' + group + ')').join(' · '),
];
for (const [group, rows] of ordered) {
  lines.push('', '## API ' + group, '', '| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |',
    '|---|---|---|---|', ...rows.sort());
}
lines.push('', '## Models', '', '| Tên | Kiểu và trường |', '|---|---|');
for (const key of Object.keys(models).sort()) lines.push('| ' + code(key) + ' | ' + code(shape(models[key])) + ' |');
const document = lines.join('\n') + '\n';
const target = new URL('../../API_CONTRACT.md', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== document)
    throw new Error('API_CONTRACT.md is stale. Run npm --prefix backend run docs:api');
} else {
  writeFileSync(target, document);
}
console.log('API_CONTRACT.md · %d operations · %d paths with method · %d mobile · %d schemas',
  total, seen.size, manifest.size, Object.keys(models).length);
