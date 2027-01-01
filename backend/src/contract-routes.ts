import { openApiDocument } from './openapi.js';

type Operation = { parameters: { in: string; name: string; schema: { enum?: string[] } }[] };

// Some enum parameters represent a set of literal Express paths (e.g. writing tools).
// Visit every allowed value rather than testing a fictitious numeric task.
export function documentedRoutes() {
  return Object.entries(openApiDocument.paths).flatMap(([path, methods]) =>
    Object.entries(methods).flatMap(([method, operation]) => {
      let routes = [method.toUpperCase() + ' /api' + path];
      for (const param of (operation as Operation).parameters) {
        if (param.in !== 'path') continue;
        const values = param.schema.enum ?? [':id'];
        routes = routes.flatMap(route => values.map(value => route.replace('{' + param.name + '}', value)));
      }
      return routes;
    }));
}
