const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateAIRequest } = require('../lib/index');

test('validates requests and caps output tokens', () => {
  assert.equal(validateAIRequest({ messages: [{ role: 'user', content: 'Hi' }], max_tokens: 9999 }).max_tokens, 2000);
  assert.equal(validateAIRequest({ messages: [{ role: 'user', content: 'Hi' }] }).max_tokens, 300);
});

test('rejects invalid roles, oversized conversations, and non-finite token limits', () => {
  for (const input of [
    { messages: [{ role: 'system', content: 'Hi' }] },
    { messages: [{ role: 'user', content: 'x'.repeat(12001) }] },
    { messages: [{ role: 'user', content: 'Hi' }], max_tokens: NaN },
    { messages: Array.from({ length: 21 }, () => ({ role: 'user', content: 'Hi' })) },
    { messages: Array.from({ length: 3 }, () => ({ role: 'user', content: 'x'.repeat(11000) })) },
  ]) {
    assert.throws(() => validateAIRequest(input), { code: 'invalid-argument' });
  }
});

test('callable refuses anonymous users and validates before making backend calls', async () => {
  const { aiComplete } = require('../lib/index');
  await assert.rejects(
    aiComplete.run({ data: { messages: [{ role: 'user', content: 'Hi' }] } }),
    { code: 'unauthenticated' },
  );
  await assert.rejects(
    aiComplete.run({ auth: { uid: 'user-1' }, data: { messages: [] } }),
    { code: 'invalid-argument' },
  );
});
