import assert from 'node:assert/strict';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { openApiDocument as api } from '../src/openapi.js';

// OpenAPI 3.1 uses JSON Schema 2020-12. The integration tests check shape and
// required fields here. The handlers' own tests cover dates and binary formats.
const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });
const schemas = JSON.parse(JSON.stringify(api.components.schemas));
type JsonResponse = { content: { 'application/json': { schema: object } } };

export function assertJson(method: string, path: string, status: number, body: unknown) {
  const op = api.paths[path]?.[method] as { responses: Record<number, JsonResponse | { $ref: string }> };
  const response = op?.responses[status];
  const label = method.toUpperCase() + ' ' + path + ' ' + status;
  const resolved = response && '$ref' in response && response.$ref === '#/components/responses/Error'
    ? api.components.responses.Error : response;
  const schema = resolved && 'content' in resolved && resolved.content?.['application/json']?.schema;
  assert.ok(schema, 'Missing response ' + label);
  const validate = ajv.compile({ ...schema, components: { schemas } });
  assert.ok(validate(body), label + ': ' + ajv.errorsText(validate.errors));
}

export function assertData(method: string, path: string, status: number, data: unknown) {
  assertJson(method, path, status, { success: true, data });
}
