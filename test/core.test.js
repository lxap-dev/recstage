import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKGROUNDS, clock, cover, fit, paint } from '../site/core.js';

test('the picture keeps its shape, is centered and stays inside the margin', () => {
  for (const source of [{ w: 1920, h: 1080 }, { w: 500, h: 2000 }, { w: 3000, h: 100 }]) {
    const r = fit(source, { w: 1080, h: 1920 }, 0.1);
    assert.ok(Math.abs(r.w / r.h - source.w / source.h) < 1e-9);
    assert.ok(r.x >= 108 - 1e-9 && r.y >= 108 - 1e-9);
    assert.ok(Math.abs(2 * r.x + r.w - 1080) < 1e-9 && Math.abs(2 * r.y + r.h - 1920) < 1e-9);
  }
});
test('the camera is cut to its middle', () => assert.deepEqual(cover(640, 480), { x: 80, y: 0, s: 480 }));
test('clock', () => assert.deepEqual([0, 9.9, 75, 3600].map(clock), ['0:00', '0:09', '1:15', '60:00']));
test('paints with and without a picture', () => {
  const calls = [];
  const ctx = new Proxy({ canvas: { width: 1920, height: 1080 } }, { get: (t, k) => t[k] ?? ((...a) => { calls.push([k, ...a]); return { addColorStop() {} }; }), set: () => true });
  for (const background of Object.keys(BACKGROUNDS)) paint(ctx, { background, margin: 0.1, radius: 0.02 });
  assert.ok(!calls.some(([k]) => k === 'drawImage'));
  paint(ctx, { background: 'ink', margin: 0.1, radius: 0.02, source: { el: 'screen', w: 100, h: 100 }, camera: { videoWidth: 640, videoHeight: 480 } });
  assert.equal(calls.filter(([k]) => k === 'drawImage').length, 2);
});
