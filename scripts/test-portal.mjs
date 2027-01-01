// Serve the production module allowlist on a private loopback port.
import { server } from '../admin-portal/server.mjs';

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  process.env.TEST_PORTAL_URL = 'http://127.0.0.1:' + server.address().port;
  await import('./portal-regression.mjs');
} finally {
  server.close();
}
