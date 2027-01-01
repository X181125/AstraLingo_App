import { documentedRoutes } from '../src/contract-routes.js';
import { openApiDocument } from '../src/openapi.js';
import routes from '../test/mobile-routes.json' with { type: 'json' };

// A path match does not certify payloads or permissions. These require integration tests.
const documented = new Set(documentedRoutes());
const operations = Object.values(openApiDocument.paths).reduce((n, methods) => n + Object.keys(methods).length, 0);
const missing = routes.filter(route => !documented.has(route)).sort();
console.log(`OpenAPI: ${operations} operations. Mobile compatibility: ${routes.length} routes.`);
console.log(`Matched: ${routes.length - missing.length}. No dedicated operation: ${missing.length}.`);
for (const route of missing) console.log(route);
if (missing.length) process.exitCode = 1;
