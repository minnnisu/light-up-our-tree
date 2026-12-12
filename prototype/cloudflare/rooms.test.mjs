import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { unstable_startWorker } from 'wrangler';
import { topperCoordinates } from '../src/placement.js';

async function runWorker(t, entrypoint) {
  const worker = await unstable_startWorker({
    config: fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)),
    entrypoint,
    dev: { server: { port: 0 }, persist: false, inspector: false, watch: false, logLevel: 'error' },
  });
  t.after(() => worker.dispose());
  return worker.url;
}

function connect(t, origin, roomId) {
  const url = new URL(`/api/tree/${roomId}/ws`, origin);
  url.protocol = 'ws:';
  const socket = new WebSocket(url, { origin: origin.origin });
  const inbox = [];
  socket.on('message', data => inbox.push(JSON.parse(data)));
  socket.on('error', () => {});
  t.after(() => socket.terminate());
  return {
    send(edit) {
      socket.send(JSON.stringify(edit));
    },
    async next(type) {
      if (!inbox.length) await once(socket, 'message', { signal: AbortSignal.timeout(5000) });
      const message = inbox.shift();
      if (type) assert.equal(message.type, type, JSON.stringify(message));
      return message;
    },
    async close() {
      const closed = once(socket, 'close', { signal: AbortSignal.timeout(5000) });
      socket.close();
      await closed;
    },
  };
}

function add(kind = 'ball-gold', [x, y, z] = [0, 2, .3]) {
  return { type: 'add', requestId: crypto.randomUUID(), kind, x, y, z };
}

test('20 simultaneous editors converge, including after reconnect and duplicate delivery', { timeout: 25000 }, async t => {
  const origin = await runWorker(t);
  const roomId = crypto.randomUUID();
  const roomPage = await fetch(new URL(`/tree/${roomId}`, origin), {
    headers: { 'Sec-Fetch-Mode': 'navigate' },
  });
  assert.equal(roomPage.status, 200);
  assert.match(await roomPage.text(), /트리를 밝혀줘/);

  const players = Array.from({ length: 20 }, () => connect(t, origin, roomId));
  const isolated = connect(t, origin, crypto.randomUUID());
  const empty = { type: 'snapshot', version: 0, ornaments: [] };
  for (const snapshot of await Promise.all([...players, isolated].map(player => player.next('snapshot')))) {
    assert.deepEqual(snapshot, empty);
  }

  const additions = players.map((_, index) => add('ball-gold', [index / 100, 2, .3]));
  const started = performance.now();
  players.forEach((player, index) => player.send(additions[index]));
  const changes = await Promise.all(players.map(async player => {
    const received = [];
    for (let count = 0; count < players.length; count++) received.push(await player.next('change'));
    return received;
  }));
  t.diagnostic(`20 edits received by all 20 clients in ${Math.round(performance.now() - started)} ms locally`);
  const [first] = changes;
  for (const received of changes) assert.deepEqual(received, first);
  assert.deepEqual(first.map(change => change.version), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(new Set(first.map(change => change.ornament.id)).size, 20);

  players[0].send(additions[0]);
  assert.deepEqual(await players[0].next('ack'), { type: 'ack', requestId: additions[0].requestId });

  players[1].send(add('topper', topperCoordinates));
  players[2].send(add('topper', topperCoordinates));
  const toppers = await Promise.all(players.map(async player => [
    await player.next('change'), await player.next('change'),
  ]));
  for (const received of toppers) assert.deepEqual(received, toppers[0]);
  const [initialStar, latestStar] = toppers[0];
  assert.equal(initialStar.removedId, null);
  assert.equal(latestStar.removedId, initialStar.ornament.id);

  const editor = connect(t, origin, roomId);
  assert.equal((await editor.next('snapshot')).ornaments.length, 21);
  await Promise.all(players.map(player => player.close()));
  const remove = { type: 'remove', requestId: crypto.randomUUID(), id: first[0].ornament.id };
  editor.send(remove);
  assert.equal((await editor.next('change')).removedId, remove.id);

  const rejoined = players.map(() => connect(t, origin, roomId));
  const snapshots = await Promise.all(rejoined.map(player => player.next('snapshot')));
  for (const snapshot of snapshots) {
    assert.deepEqual(snapshot, snapshots[0]);
    assert.equal(snapshot.version, 23);
    assert.equal(snapshot.ornaments.length, 20);
    assert.deepEqual(snapshot.ornaments.filter(item => item.kind === 'topper'), [latestStar.ornament]);
    assert.ok(!snapshot.ornaments.some(item => item.id === remove.id));
  }
  await delay(120); // Let the room bucket refill after the deliberate edit burst.
  rejoined[0].send(additions.find(edit => edit.requestId === first[0].requestId));
  await rejoined[0].next('ack');
  const invalid = add('toString');
  isolated.send(invalid);
  assert.equal((await isolated.next('error')).code, 'invalid');
  isolated.send(add('ball-gold', [120, 2, 0]));
  assert.equal((await isolated.next('error')).code, 'invalid');
  isolated.send(add());
  assert.equal((await isolated.next('change')).version, 1);
});

test('limits admit 32 connections and reject edits above the burst allowance', { timeout: 15000 }, async t => {
  const origin = await runWorker(t);
  const roomId = crypto.randomUUID();
  const clients = Array.from({ length: 32 }, () => connect(t, origin, roomId));
  await Promise.all(clients.map(player => player.next('snapshot')));
  t.diagnostic('32 clients connected');
  assert.deepEqual(await connect(t, origin, roomId).next('room-full'), { type: 'room-full' });
  t.diagnostic('33rd client received room-full notification');
  for (let i = 0; i < 4; i++) clients[0].send(add());
  for (let i = 0; i < 3; i++) await clients[0].next('change');
  assert.equal((await clients[0].next('error')).code, 'rate');
  t.diagnostic('Connection rate limit enforced');

  // Use a fresh room to exercise the room-wide bucket independently of the connection limit.
  const freshRoom = crypto.randomUUID();
  const editors = Array.from({ length: 32 }, () => connect(t, origin, freshRoom));
  await Promise.all(editors.map(editor => editor.next('snapshot')));
  const edits = editors.map(() => add());
  editors.forEach((editor, index) => editor.send(edits[index]));
  const responses = await Promise.all(editors.map(async (editor, index) => {
    let response;
    do response = await editor.next(); while (response.requestId !== edits[index].requestId);
    return response;
  }));
  const accepted = responses.filter(message => message.type === 'change');
  assert.ok(accepted.length >= 24);
  assert.ok(accepted.length < 32);
  assert.ok(responses.filter(message => message.type === 'error').every(message => message.code === 'rate'));
  await editors[0].close();
  const reader = connect(t, origin, freshRoom);
  assert.equal((await reader.next('snapshot')).version, accepted.length);
});

test('the 100-decoration cap still allows replacing a star and deleting', { timeout: 25000 }, async t => {
  const origin = await runWorker(t);
  const roomId = crypto.randomUUID();
  const editors = Array.from({ length: 10 }, () => connect(t, origin, roomId));
  await Promise.all(editors.map(editor => editor.next('snapshot')));
  for (let batch = 0; batch < 10; batch++) {
    editors.forEach((editor, index) => editor.send(batch === 0 && index === 0
      ? add('topper', topperCoordinates)
      : add()));
    for (let i = 0; i < 10; i++) await editors[0].next('change');
    if (batch < 9) await delay(900);
  }
  const reader = connect(t, origin, roomId);
  const snapshot = await reader.next('snapshot');
  assert.equal(snapshot.ornaments.length, 100);
  reader.send(add());
  assert.equal((await reader.next('error')).code, 'capacity');
  reader.send(add('topper', topperCoordinates));
  const replacement = await reader.next('change');
  assert.equal(replacement.removedId, snapshot.ornaments.find(item => item.kind === 'topper').id);
  reader.send({ type: 'remove', requestId: crypto.randomUUID(), id: replacement.ornament.id });
  assert.equal((await reader.next('change')).removedId, replacement.ornament.id);
  const rejoined = connect(t, origin, roomId);
  assert.equal((await rejoined.next('snapshot')).ornaments.length, 99);
});

test('SQLite failures roll back an edit and send no successful change', { timeout: 15000 }, async t => {
  const origin = await runWorker(t, fileURLToPath(new URL('./storage-failure.fixture.js', import.meta.url)));
  const roomId = crypto.randomUUID();
  const sender = connect(t, origin, roomId);
  const listener = connect(t, origin, roomId);
  await Promise.all([sender.next('snapshot'), listener.next('snapshot')]);
  const rejected = add('ball-red');
  sender.send(rejected);
  assert.deepEqual(await sender.next('error'), {
    type: 'error', code: 'storage', requestId: rejected.requestId,
  });
  const accepted = add('ball-green');
  sender.send(accepted);
  for (const peer of [sender, listener]) {
    const change = await peer.next('change');
    assert.equal(change.version, 1);
    assert.equal(change.requestId, accepted.requestId);
  }
  const reader = connect(t, origin, roomId);
  const snapshot = await reader.next('snapshot');
  assert.deepEqual(snapshot.ornaments.map(item => item.kind), ['ball-green']);
});
