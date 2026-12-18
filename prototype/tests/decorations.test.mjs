import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { decorations, createDecoration, disposeDecoration } from '../src/decorations.js';

test('every catalog item produces a finite, nonempty 3D decoration', () => {
  for (const item of decorations) {
    const group = createDecoration(item.id);
    const bounds = new T.Box3().setFromObject(group);
    assert.equal(bounds.isEmpty(), false, item.id);
    assert.ok([...bounds.min, ...bounds.max].every(Number.isFinite), item.id);
    assert.equal(group.userData.decorationId, item.id);
    disposeDecoration(group);
  }
});

test('decoration lights emit only when enabled', () => {
  for (const id of [
    'star-light', 'topper', 'tree-snowflake', 'tree-icicle',
    'gift-led-gold', 'gift-led-navy', 'gift-led-green', 'gift-luminous-gold', 'gift-luminous-silver',
    'gift-luminous-rose-gold', 'gift-luminous-pearl-ivory', 'gift-luminous-bronze',
  ]) {
    for (const lit of [false, true]) {
      const group = createDecoration(id, lit);
      const bulbs = group.children.filter(m => m.material.userData.decorationLight);
      assert.ok(bulbs.length > 0, id);
      assert.ok(bulbs.every(m => lit ? m.material.emissiveIntensity > 0 : m.material.emissiveIntensity === 0), id);
      disposeDecoration(group);
    }
  }
});

test('deleting a compound decoration disposes its resources once and preserves another copy', () => {
  const first = createDecoration('tree-gift'), second = createDecoration('tree-gift');
  const resources = new Set(first.children.flatMap(m => [m.geometry, m.material]));
  const disposed = new Map();
  for (const resource of resources) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) || 0) + 1));
  let secondDisposed = false;
  second.traverse(m => {
    m.geometry?.addEventListener('dispose', () => { secondDisposed = true; });
    m.material?.addEventListener('dispose', () => { secondDisposed = true; });
  });
  disposeDecoration(first);
  assert.equal(disposed.size, resources.size);
  assert.ok([...disposed.values()].every(count => count === 1));
  assert.equal(secondDisposed, false);
  disposeDecoration(second);
});
