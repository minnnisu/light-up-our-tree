import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Raycaster, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { decorationById } from '../src/decorationCatalog.js';
import { floorBounds, floorY, topperCoordinates, treeBase, treeTip, treeX, windowOpening } from '../src/placement.js';
import { canopyOuterRadius, isPlazaFloor, ledWrapCurve, plazaCanopy, plazaPosition, storedPosition } from '../src/plazaPlacement.js';
import { createPlazaTree } from '../src/plazaTree.js';

test('legacy window and floor anchors round trip through the new surfaces', () => {
  for (const [kind, anchors] of [
    ['gift-square', [[floorBounds.left, floorY, 0], [floorBounds.right, floorY, floorBounds.front], [treeX, floorY, 2.14]]],
    ['snowflake', [[windowOpening.left, windowOpening.bottom, windowOpening.z],
      [windowOpening.right, windowOpening.top, windowOpening.z]]],
  ]) {
    for (const anchor of anchors) {
      const item = decorationById[kind];
      const old = new Vector3(...anchor);
      const visible = plazaPosition(item, old);
      assert.ok(storedPosition(item, visible).distanceTo(old) < 1e-10);
      if (item.target === 'floor') assert.ok(isPlazaFloor(visible));
    }
  }
  assert.ok(!isPlazaFloor(new Vector3(0, 0, 0)));
  assert.ok(!isPlazaFloor(new Vector3(8.1, 0, 0)));
});

test('23 tree anchors resolve on the new surfaces and keep their height and angle when stored again', () => {
  const tree = createPlazaTree();
  const material = new MeshBasicMaterial();
  const foliage = [new Mesh(tree.foliage, material), new Mesh(tree.snow, material)];
  const ray = new Raycaster();
  const ball = decorationById['ball-gold'];
  const surfaceAt = (height, angle, clearance) => {
    const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    ray.set(outward.clone().multiplyScalar(plazaCanopy.radius + 1).setY(height), outward.clone().negate());
    const hit = ray.intersectObjects(foliage)[0];
    assert.ok(hit, `Missing surface at height ${height} and angle ${angle}`);
    return hit.point.addScaledVector(outward, clearance);
  };
  for (let i = 0; i < 23; i++) {
    const angle = i / 23 * Math.PI * 2;
    const position = new Vector3(treeX + Math.cos(angle), treeBase + .23 + (treeTip - treeBase - .4) * i / 22,
      Math.sin(angle));
    const display = plazaPosition(ball, position, surfaceAt);
    const stored = storedPosition(ball, display);
    assert.ok(plazaPosition(ball, stored, surfaceAt).distanceTo(display) < 1e-8);
  }

  const topper = decorationById.topper;
  assert.deepEqual(storedPosition(topper, plazaPosition(topper)).toArray(), topperCoordinates);
  for (const geometry of Object.values(tree)) geometry.dispose();
  material.dispose();
});

test('LED strings spiral around the canopy from the lower branches to near the tip', () => {
  const tree = createPlazaTree();
  const material = new MeshBasicMaterial();
  const foliage = [new Mesh(tree.foliage, material), new Mesh(tree.snow, material)];
  const radiusAt = canopyOuterRadius(foliage);
  const ray = new Raycaster();
  const scale = 1.2;
  const points = ledWrapCurve(radiusAt, scale).getPoints(80).map(point => point.multiplyScalar(scale));
  assert.ok(points[0].y < plazaCanopy.bottom + .5);
  assert.ok(points.at(-1).y > plazaCanopy.top - .7);
  const gaps = [];
  let turn = 0;
  let previous = points[0];
  for (const point of points) {
    const outward = new Vector3(point.x, 0, point.z).normalize();
    ray.set(outward.clone().multiplyScalar(plazaCanopy.radius + 1).setY(point.y), outward.clone().negate());
    const hit = ray.intersectObjects(foliage)[0];
    if (hit) {
      const gap = Math.hypot(point.x, point.z) - Math.hypot(hit.point.x, hit.point.z);
      assert.ok(gap > .04);
      gaps.push(gap);
    }
    assert.ok(point.y >= previous.y);
    turn += Math.atan2(previous.x * point.z - previous.z * point.x, previous.x * point.x + previous.z * point.z);
    previous = point;
  }
  assert.ok(Math.abs(turn - 5 * Math.PI * 2) < 1e-8);
  assert.ok(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length < .13);
  for (const geometry of Object.values(tree)) geometry.dispose();
  material.dispose();
});
