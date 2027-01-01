import { openApiDocument } from './openapi.js';

type Operation = { parameters: { in: string; name: string; schema: { enum?: string[] } }[] };

// Enum parameters represent a finite set of literal Express paths (e.g. writing tools).
export function expandRoute(method: string, path: string, operation: Operation) {
  let routes = [method.toUpperCase() + ' /api' + path];
  for (const param of operation.parameters) {
    if (param.in !== 'path') continue;
    const values = param.schema.enum ?? [':id'];
    routes = routes.flatMap(route => values.map(value => route.replace('{' + param.name + '}', value)));
  }
  return routes;
}

export function documentedRoutes() {
  return Object.entries(openApiDocument.paths).flatMap(([path, methods]) =>
    Object.entries(methods).flatMap(([method, operation]) => expandRoute(method, path, operation as Operation)));
}
