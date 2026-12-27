import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hashPassword,
  signToken,
  verifyPassword,
  verifyPlainSecretConstantTime,
  verifyToken,
} from '../server/store';

test('password hashes are salted and only verify the original password', () => {
  const first = hashPassword('BatePorta-Test-Password-2026');
  const second = hashPassword('BatePorta-Test-Password-2026');

  assert.notEqual(first, second, 'each password hash must use a unique salt');
  assert.equal(verifyPassword('BatePorta-Test-Password-2026', first), true);
  assert.equal(verifyPassword('wrong-password', first), false);
  assert.equal(verifyPassword('BatePorta-Test-Password-2026', 'invalid-hash'), false);
});

test('signed user tokens preserve role and token version', () => {
  const token = signToken({
    sub: 'usr-test',
    role: 'user',
    accountType: 'cliente',
    tokenVersion: 3,
  });
  const payload = verifyToken(token);

  assert.ok(payload);
  assert.equal(payload.sub, 'usr-test');
  assert.equal(payload.role, 'user');
  assert.equal(payload.tokenVersion, 3);
});

test('tampered and expired tokens are rejected', () => {
  const token = signToken({ sub: 'usr-test', role: 'user' });
  assert.equal(verifyToken(`${token}tampered`), null);

  const expired = signToken({ sub: 'usr-test', role: 'user' }, -1);
  assert.equal(verifyToken(expired), null);
});

test('constant-time secret comparison returns the expected result', () => {
  assert.equal(verifyPlainSecretConstantTime('same-secret', 'same-secret'), true);
  assert.equal(verifyPlainSecretConstantTime('first-secret', 'second-secret'), false);
});
