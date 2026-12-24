import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approximateCoordinates,
  buildProximityParams,
  clampRadiusKm,
  isValidCoordinatePair,
  isValidRadiusKm,
  sanitizeCity,
  sanitizeNextPath,
  truncateKeyword,
} from '../src/lib/validation';

test('sanitizeNextPath rejects unsafe or external redirects', () => {
  assert.equal(sanitizeNextPath('/marketplace?keyword=tapis'), '/marketplace?keyword=tapis');
  assert.equal(sanitizeNextPath('/espace/demandes'), '/espace/demandes');
  assert.equal(sanitizeNextPath('https://evil.example'), '/espace');
  assert.equal(sanitizeNextPath('//evil.example'), '/espace');
  assert.equal(sanitizeNextPath('/\\evil.example'), '/espace');
  assert.equal(sanitizeNextPath('/connexion?next=/espace'), '/espace');
  assert.equal(sanitizeNextPath('%2F%2Fevil.example'), '/espace');
  assert.equal(sanitizeNextPath('/espace\nSet-Cookie: x'), '/espace');
  assert.equal(sanitizeNextPath(undefined), '/espace');
  assert.equal(sanitizeNextPath(['/boutiques']), '/boutiques');
});

test('approximateCoordinates rounds to 3 decimals and validates bounds', () => {
  assert.deepEqual(approximateCoordinates({ latitude: 36.806494, longitude: 10.181531 }), {
    latitude: 36.806,
    longitude: 10.182,
  });
  assert.equal(approximateCoordinates({ latitude: 120, longitude: 10 }), null);
  assert.equal(isValidCoordinatePair(36.8, 10.1), true);
  assert.equal(isValidCoordinatePair(Number.NaN, 10.1), false);
});

test('radius helpers clamp to allowed bounds', () => {
  assert.equal(clampRadiusKm(0), 0.5);
  assert.equal(clampRadiusKm(999), 200);
  assert.equal(clampRadiusKm('12.34'), 12.3);
  assert.equal(clampRadiusKm('abc'), 10);
  assert.equal(isValidRadiusKm(0.5), true);
  assert.equal(isValidRadiusKm(0.4), false);
});

test('buildProximityParams only exposes approximate coordinates when active', () => {
  assert.deepEqual(buildProximityParams(false, { latitude: 36.806494, longitude: 10.181531 }, 25), {});
  assert.deepEqual(buildProximityParams(true, null, 25), {});
  assert.deepEqual(buildProximityParams(true, { latitude: 36.806494, longitude: 10.181531 }, 25), {
    latitude: 36.806,
    longitude: 10.182,
    radiusKm: 25,
  });
});

test('keyword and city sanitizers trim and cap length', () => {
  assert.equal(truncateKeyword('  perceuse occasion  ', 10), 'perceuse o');
  assert.equal(sanitizeCity('  Tunis  '), 'Tunis');
});
