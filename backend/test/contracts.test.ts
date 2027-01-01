import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentedRoutes } from '../src/contract-routes.js';
import { openApiDocument as api } from '../src/openapi.js';
import mobile from './mobile-routes.json' with { type: 'json' };
import { assertJson } from './contract-assertions.js';

test('mobile manifest is fully documented with unambiguous method and path pairs', () => {
  const expanded = documentedRoutes();
  const routes = new Set(expanded);
  assert.equal(routes.size, expanded.length);
  assert.equal(new Set(mobile).size, mobile.length);
  assert.deepEqual(mobile.filter(route => !routes.has(route)), []);
  assert.ok(expanded.every(route => !/[{}]/.test(route)));
});

test('OpenAPI references resolve locally and protected operations keep the JWT boundary', () => {
  for (const [, ref] of JSON.stringify(api).matchAll(/"\$ref":"([^"]+)"/g)) {
    assert.match(ref, /^#\/components\/(schemas|responses)\//);
    const target = ref.slice(2).split('/').reduce<unknown>((node, key) =>
      (node as Record<string, unknown>)?.[key], api);
    assert.ok(target, ref);
  }
  assert.deepEqual(api.security, [{ bearerAuth: [] }]);
  for (const [path, methods] of Object.entries(api.paths)) {
    for (const operation of Object.values(methods)) {
      const op = operation as { security?: unknown[]; responses: Record<string, unknown> };
      assert.ok(Object.keys(op.responses).some(s => s.startsWith('2')), path);
      if (!op.security) assert.ok(op.responses[401], path);
      if (path.startsWith('/admin/')) {
        assert.equal(op.security, undefined);
        assert.ok(op.responses[403], path);
      }
    }
  }
});

test('a valid status alone cannot mask a malformed response', () => {
  assert.throws(() => assertJson('get', '/words', 200, { data: [] }), /metadata/);
  assert.throws(() => assertJson('post', '/study/audio', 201, { success: true, data: { id: 1 } }), /mimeType/);
});
