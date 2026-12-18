import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Raycaster, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { decorationById, decorations } from '../src/decorationCatalog.js';
import { floorBounds, floorY, plinthTop, topperCoordinates, treeBase, treeTip, treeX, windowOpening } from '../src/placement.js';
import { isPlazaFloor, plazaCanopy, plazaPosition, plinthRadius, storedPosition, treeLightPositions } from '../src/plazaPlacement.js';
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

test('the wider plinth keeps saved gifts visible and accepts new gifts on the nearby paving', () => {
  const gift = decorationById['gift-square'];
  const covered = new Vector3(0, 0, plinthRadius - .05);
  const anchor = storedPosition(gift, covered);
  const savedCoordinates = anchor.toArray();
  assert.ok(!isPlazaFloor(covered));
  const displayed = plazaPosition(gift, anchor);
  assert.ok(isPlazaFloor(displayed));
  assert.ok(displayed.z > covered.z);
  assert.equal(displayed.x, covered.x);
  assert.deepEqual(anchor.toArray(), savedCoordinates);
  assert.deepEqual(plazaPosition(gift, new Vector3(...savedCoordinates)).toArray(), displayed.toArray());

  const paving = new Vector3(0, 0, plinthRadius + .20);
  assert.ok(isPlazaFloor(paving));
  assert.ok(plazaPosition(gift, storedPosition(gift, paving)).distanceTo(paving) < 1e-10);
});

test('each gift keeps its raised placement through a storage round trip', () => {
  for (const item of decorations.filter(item => item.category === 'gifts')) {
    const point = new Vector3(1.2, plinthTop, 2.4);
    const stored = storedPosition(item, point);
    assert.deepEqual(stored.toArray(), point.toArray());
    assert.deepEqual(plazaPosition(item, stored).toArray(), point.toArray());
  }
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

test('small bulbs are spaced irregularly across all sides of the foliage', () => {
  const tree = createPlazaTree();
  const material = new MeshBasicMaterial();
  const foliage = [new Mesh(tree.foliage, material), new Mesh(tree.snow, material)];
  const positions = treeLightPositions(foliage);
  assert.equal(positions.length, 650);
  assert.deepEqual(positions, treeLightPositions(foliage));

  const quadrants = [0, 0, 0, 0];
  const ray = new Raycaster();
  positions.forEach((position, index) => {
    quadrants[(position.x < 0 ? 1 : 0) + (position.z < 0 ? 2 : 0)]++;
    const outward = new Vector3(position.x, 0, position.z).normalize();
    ray.set(outward.clone().multiplyScalar(plazaCanopy.radius + .9).setY(position.y), outward.clone().negate());
    const hit = ray.intersectObjects(foliage)[0];
    assert.ok(hit);
    assert.ok(Math.abs(position.distanceTo(hit.point) - .025) < 1e-6);
    assert.ok(positions.slice(0, index).every(other => position.distanceTo(other) >= .14 - 1e-8));
  });
  assert.ok(quadrants.every(count => count > 100));
  assert.ok(positions.some(point => point.y < plazaCanopy.bottom + .5));
  assert.ok(positions.some(point => point.y > plazaCanopy.top - 1));
  for (const geometry of Object.values(tree)) geometry.dispose();
  material.dispose();
});
