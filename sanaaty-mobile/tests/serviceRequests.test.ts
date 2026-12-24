import test from 'node:test';
import assert from 'node:assert/strict';
import { actionsFor, serviceRequestActionPath } from '../src/lib/serviceRequests';

test('customer can only cancel active requests', () => {
  assert.deepEqual(
    actionsFor('CUSTOMER', 'NEW').map((option) => option.action),
    ['cancel'],
  );
  assert.deepEqual(
    actionsFor('CUSTOMER', 'CONSULTED').map((option) => option.action),
    ['cancel'],
  );
  assert.deepEqual(
    actionsFor('CUSTOMER', 'ACCEPTED').map((option) => option.action),
    ['cancel'],
  );
  assert.deepEqual(actionsFor('CUSTOMER', 'CLOSED'), []);
  assert.deepEqual(actionsFor('CUSTOMER', 'REFUSED'), []);
});

test('artisan action rules mirror status transitions', () => {
  assert.deepEqual(
    actionsFor('ARTISAN', 'NEW').map((option) => option.action),
    ['cancel'],
  );
  assert.deepEqual(
    actionsFor('ARTISAN', 'CONSULTED').map((option) => option.action),
    ['accept', 'refuse', 'cancel'],
  );
  assert.deepEqual(
    actionsFor('ARTISAN', 'ACCEPTED').map((option) => option.action),
    ['close', 'cancel'],
  );
  assert.deepEqual(actionsFor('ARTISAN', 'CANCELLED'), []);
  assert.deepEqual(actionsFor('ARTISAN', 'CLOSED'), []);
  assert.deepEqual(actionsFor('ADMIN', 'NEW'), []);
});

test('action paths target role-specific endpoints', () => {
  assert.equal(
    serviceRequestActionPath('CUSTOMER', 'req-1', 'cancel'),
    '/api/service-requests/req-1/cancel',
  );
  assert.equal(
    serviceRequestActionPath('ARTISAN', 'req-1', 'accept'),
    '/api/artisans/me/service-requests/req-1/accept',
  );
  assert.throws(() => serviceRequestActionPath('CUSTOMER', 'req-1', 'accept'));
  assert.throws(() => serviceRequestActionPath('ADMIN', 'req-1', 'cancel'));
});
