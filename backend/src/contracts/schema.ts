export type Schema = Record<string, unknown>;
export type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';
type Fields = Record<string, Schema>;
export type Options = {
  public?: boolean;
  access?: string;
  input?: Schema;
  optional?: boolean;
  query?: Fields;
  statuses?: number[];
  ai?: boolean;
  contentType?: string;
  raw?: Schema;
  plain404?: boolean;
};
export type Register = (method: Method, path: string, summary: string, response: Schema, options?: Options) => void;

// Keep model names unique across feature modules. References are local to this document.
export const models: Fields = {};
export function model(name: string, schema: Schema): Schema {
  if (name in models) throw new Error('Duplicate schema: ' + name);
  models[name] = schema;
  return { $ref: '#/components/schemas/' + name };
}
export const str = { type: 'string' };
export const int = { type: 'integer' };
export const num = { type: 'number' };
export const bool = { type: 'boolean' };
export const date = { type: 'string', format: 'date-time' };
export const nil = { type: 'null' };
export const id = { ...int, minimum: 1, maximum: 2147483647 };
export const binary = { ...str, format: 'binary' };
export const deleted = { type: 'object', required: ['deleted'], properties: { deleted: { const: true } } };
export const text = (maxLength: number, minLength = 0) => ({ ...str, minLength, maxLength });
export const choice = (...values: string[]) => ({ ...str, enum: values });
export const list = (items: Schema, maxItems?: number) => ({ type: 'array', items, maxItems });
export const nullable = (schema: Schema) => ({ anyOf: [schema, nil] });
export const obj = (fields: Fields, optional: Fields = {}) => ({
  type: 'object', properties: { ...fields, ...optional }, required: Object.keys(fields),
});
export const json = (schema: Schema) => ({ 'application/json': { schema } });
export const clipMime = choice('audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg');
export const language = choice('en', 'vi');
export const cefr = choice('A1', 'A2', 'B1', 'B2', 'C1', 'C2');
export const pagination = (limit: number) => ({
  page: { ...id, maximum: 100000, default: 1 }, limit: { ...id, maximum: 100, default: limit },
});
