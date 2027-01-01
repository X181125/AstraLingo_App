import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, withSessionRefresh, type ApiOptions } from '../src/core/api-client';

test('a 401 retries once with the renewed token and preserves the original payload', async () => {
  const attempts: ApiOptions[] = [];
  const renew = async () => 'new';
  const send = withSessionRefresh(async <T>(_path: string, options: ApiOptions = {}) => {
    attempts.push(options);
    if (options.token !== 'new') throw new ApiError('expired', 401);
    return 'ok' as T;
  }, () => renew);
  const request = { token: 'old', method: 'POST', body: { answer: 2 } };
  assert.equal(await send('/attempt', request), 'ok');
  assert.deepEqual(attempts, [request, { ...request, token: 'new' }]);
});

test('failed renewal, cancellation and an expired replacement cannot loop', async () => {
  for (const mode of ['invalid', 'aborted', 'expired', 'public', 'forbidden']) {
    let calls = 0, renewals = 0;
    const controller = new AbortController();
    const renew = async () => {
      renewals++;
      if (mode === 'aborted') controller.abort();
      return mode === 'invalid' ? null : 'replacement';
    };
    const send = withSessionRefresh(async () => {
      calls++;
      throw new ApiError('denied', mode === 'forbidden' ? 403 : 401);
    }, () => renew);
    await assert.rejects(send('/private', { token: mode === 'public' ? null : 'old', signal: controller.signal }), ApiError);
    assert.equal(calls, mode === 'expired' ? 2 : 1);
    assert.equal(renewals, ['forbidden', 'public'].includes(mode) ? 0 : 1);
  }
});
