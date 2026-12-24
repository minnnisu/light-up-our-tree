import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { unstable_startWorker } from 'wrangler';
import { floorY, plinthTop, topperCoordinates } from '../src/placement.js';
import { MAX_ORNAMENTS, TREE_PATH, TREE_SOCKET_PATH } from '../src/sharedProtocol.js';
import { WISH_KIND } from '../src/wish.js';

async function runWorker(t, entrypoint) {
  const worker = await unstable_startWorker({
    config: fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)),
    entrypoint,
    dev: { server: { port: 0 }, persist: false, inspector: false, watch: false, logLevel: 'error' },
  });
  t.after(() => worker.dispose());
  return worker.url;
}

function connect(t, origin) {
  const url = new URL(TREE_SOCKET_PATH, origin);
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
      const signal = AbortSignal.timeout(5000);
      let message;
      do {
        if (!inbox.length) await once(socket, 'message', { signal });
        message = inbox.shift();
      } while (type !== 'presence' && message.type === 'presence');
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

test('gifts sync and survive reconnect when placed on the plinth', async t => {
  const origin = await runWorker(t);
  const sender = connect(t, origin);
  await sender.next('snapshot');
  const viewer = connect(t, origin);
  await viewer.next('snapshot');

  const raised = add('gift-luminous-rose-gold', [0, plinthTop, 2.9]);
  const otherGift = add('gift-luminous-silver', [2.7, plinthTop, 0]);
  const saved = [];
  for (const edit of [raised, otherGift]) {
    sender.send(edit);
    const change = await sender.next('change');
    assert.deepEqual(await viewer.next('change'), change);
    const { id, kind, x, y, z } = change.ornament;
    assert.equal(id, edit.requestId);
    assert.equal(kind, edit.kind);
    assert.deepEqual([x, y, z], [edit.x, edit.y, edit.z]);
    saved.push(change.ornament);
  }
  for (const [client, edit] of [
    [sender, add('gift-luminous-rose-gold', [1, floorY, 3])],
    [viewer, add('plush-bear', [1, plinthTop, 2])],
    [viewer, add('gift-square', [0, plinthTop, 0])],
    [viewer, add('gift-square', [5, plinthTop, 0])],
  ]) {
    client.send(edit);
    assert.equal((await client.next('error')).code, 'invalid');
  }
  await viewer.close();
  const rejoined = connect(t, origin);
  const { ornaments } = await rejoined.next('snapshot');
  assert.equal(ornaments.length, saved.length);
  for (const ornament of saved) assert.deepEqual(ornaments.find(item => item.id === ornament.id), ornament);
});

test('the root and legacy links open the only public tree', async t => {
  const origin = await runWorker(t);
  const legacyId = crypto.randomUUID();
  for (const path of ['/', `/tree/${legacyId}`]) {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), new URL(TREE_PATH, origin).href);
  }
  const roomPage = await fetch(new URL('/', origin));
  assert.equal(roomPage.status, 200);
  assert.match(await roomPage.text(), /트리를 밝혀줘/);
  const oldApi = await fetch(new URL(`/api/tree/${legacyId}/ws`, origin));
  assert.equal(oldApi.status, 404);
});

test('presence includes the current client and updates on disconnect and reconnect', async t => {
  const origin = await runWorker(t);
  const first = connect(t, origin);
  assert.equal((await first.next('snapshot')).count, 1);
  const second = connect(t, origin);
  assert.equal((await second.next('snapshot')).count, 2);
  assert.deepEqual(await first.next('presence'), { type: 'presence', count: 2 });
  await second.close();
  assert.deepEqual(await first.next('presence'), { type: 'presence', count: 1 });
  const rejoined = connect(t, origin);
  assert.equal((await rejoined.next('snapshot')).count, 2);
  assert.deepEqual(await first.next('presence'), { type: 'presence', count: 2 });
});

test('wish ornaments share their text and pattern and restore after reconnect', async t => {
  const origin = await runWorker(t);
  const first = connect(t, origin);
  await first.next('snapshot');
  first.send(add());
  const oldOrnament = (await first.next('change')).ornament;
  const second = connect(t, origin);
  assert.deepEqual((await second.next('snapshot')).ornaments, [oldOrnament]);

  const wish = { text: '우리 모두 행복한 크리스마스!', pattern: 'hearts' };
  first.send({ ...add(WISH_KIND), wish: { ...wish, text: `  ${wish.text}  ` } });
  const change = await first.next('change');
  assert.deepEqual(change.ornament.wish, wish);
  assert.deepEqual(await second.next('change'), change);
  await second.close();
  const rejoined = connect(t, origin);
  const { ornaments } = await rejoined.next('snapshot');
  assert.deepEqual(ornaments.find(ornament => ornament.id === oldOrnament.id), oldOrnament);
  assert.deepEqual(ornaments.find(ornament => ornament.id === change.ornament.id), change.ornament);
  rejoined.send({ type: 'remove', requestId: crypto.randomUUID(), id: change.ornament.id });
  assert.equal((await first.next('change')).removedId, change.ornament.id);
  assert.equal((await rejoined.next('change')).removedId, change.ornament.id);
});

test('the room rejects blank, oversized, or unknown wish designs', async t => {
  const origin = await runWorker(t);
  const editor = connect(t, origin);
  await editor.next('snapshot');
  for (const wish of [
    { text: '  ', pattern: 'stars' },
    { text: '눈'.repeat(33), pattern: 'stars' },
    { text: '메리 크리스마스', pattern: 'unknown' },
  ]) {
    editor.send({ ...add(WISH_KIND), wish });
    assert.equal((await editor.next('error')).code, 'invalid');
  }
});

test('23 simultaneous editors converge, including after reconnect and duplicate delivery', { timeout: 25000 }, async t => {
  const origin = await runWorker(t);
  const players = Array.from({ length: 23 }, () => connect(t, origin));
  const empty = { type: 'snapshot', version: 0, ornaments: [] };
  const initial = await Promise.all(players.map(player => player.next('snapshot')));
  assert.equal(Math.max(...initial.map(snapshot => snapshot.count)), players.length);
  for (const { count, ...snapshot } of initial) assert.deepEqual(snapshot, empty);

  for (const [index, player] of players.entries()) {
    if (initial[index].count === players.length) continue;
    let presence;
    do presence = await player.next('presence'); while (presence.count < players.length);
    assert.equal(presence.count, players.length);
  }

  const kinds = ['ball-gold', 'tree-candy-cane', 'tree-bell', 'tree-ribbon', 'tree-gingerbread'];
  const additions = players.map((_, index) => add(kinds[index % kinds.length], [index / 100, 2, .3]));
  const started = performance.now();
  players.forEach((player, index) => player.send(additions[index]));
  const changes = await Promise.all(players.map(async player => {
    const received = [];
    for (let count = 0; count < players.length; count++) received.push(await player.next('change'));
    return received;
  }));
  t.diagnostic(`${players.length} edits received by all ${players.length} clients in ${Math.round(performance.now() - started)} ms locally`);
  const [first] = changes;
  for (const received of changes) assert.deepEqual(received, first);
  assert.deepEqual(first.map(change => change.version), Array.from({ length: players.length }, (_, i) => i + 1));
  assert.equal(new Set(first.map(change => change.ornament.id)).size, players.length);

  players[0].send(additions[0]);
  assert.deepEqual(await players[0].next('ack'), { type: 'ack', requestId: additions[0].requestId });

  // Refill three tokens for both topper edits and the subsequent deletion.
  await delay(350);
  players[1].send(add('topper', topperCoordinates));
  players[2].send(add('topper', topperCoordinates));
  const toppers = await Promise.all(players.map(async player => [
    await player.next('change'), await player.next('change'),
  ]));
  for (const received of toppers) assert.deepEqual(received, toppers[0]);
  const [initialStar, latestStar] = toppers[0];
  assert.equal(initialStar.removedId, null);
  assert.equal(latestStar.removedId, initialStar.ornament.id);

  const editor = connect(t, origin);
  const restored = (await editor.next('snapshot')).ornaments;
  assert.equal(restored.length, players.length + 1);
  assert.deepEqual(new Set(restored.map(ornament => ornament.kind)), new Set([...kinds, 'topper']));
  await Promise.all(players.map(player => player.close()));
  const remove = { type: 'remove', requestId: crypto.randomUUID(), id: first[0].ornament.id };
  editor.send(remove);
  assert.equal((await editor.next('change')).removedId, remove.id);

  const rejoined = players.map(() => connect(t, origin));
  const snapshots = await Promise.all(rejoined.map(player => player.next('snapshot')));
  for (const { count, ...snapshot } of snapshots) {
    assert.deepEqual(snapshot.ornaments, snapshots[0].ornaments);
    assert.equal(snapshot.version, players.length + 3);
    assert.equal(snapshot.ornaments.length, players.length);
    assert.deepEqual(snapshot.ornaments.filter(item => item.kind === 'topper'), [latestStar.ornament]);
    assert.ok(!snapshot.ornaments.some(item => item.id === remove.id));
  }
  await delay(120); // Let the room bucket refill after the deliberate edit burst.
  rejoined[0].send(additions.find(edit => edit.requestId === first[0].requestId));
  await rejoined[0].next('ack');
});

test('invalid kinds and placements are rejected', async t => {
  const editor = connect(t, await runWorker(t));
  await editor.next('snapshot');
  editor.send(add('toString'));
  assert.equal((await editor.next('error')).code, 'invalid');
  editor.send(add('ball-gold', [120, 2, 0]));
  assert.equal((await editor.next('error')).code, 'invalid');
});

test('limits admit 32 connections and reject edits above the burst allowance', { timeout: 15000 }, async t => {
  const origin = await runWorker(t);
  const first = connect(t, origin);
  await first.next('snapshot');
  const clients = Array.from({ length: 31 }, () => connect(t, origin));
  await Promise.all(clients.map(player => player.next('snapshot')));
  for (let count = 2; count <= 32; count++) {
    assert.equal((await first.next('presence')).count, count);
  }
  t.diagnostic('32 clients connected');
  assert.deepEqual(await connect(t, origin).next('room-full'), { type: 'room-full' });
  t.diagnostic('33rd client received room-full notification');
  await clients[0].close();
  assert.equal((await first.next('presence')).count, 31);
  for (let i = 0; i < 4; i++) first.send(add());
  for (let i = 0; i < 3; i++) await first.next('change');
  assert.equal((await first.next('error')).code, 'rate');
  t.diagnostic('Connection rate limit enforced');
});

test('the room-wide edit limit applies across clients', { timeout: 15000 }, async t => {
  const origin = await runWorker(t);
  const editors = Array.from({ length: 32 }, () => connect(t, origin));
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
  const reader = connect(t, origin);
  assert.equal((await reader.next('snapshot')).version, accepted.length);
});

test('the decoration cap allows star replacement and adding after deletion', { timeout: 60000 }, async t => {
  const origin = await runWorker(t);
  const editors = Array.from({ length: 10 }, () => connect(t, origin));
  await Promise.all(editors.map(editor => editor.next('snapshot')));
  for (let offset = 0; offset < MAX_ORNAMENTS; offset += editors.length) {
    const batch = editors.slice(0, MAX_ORNAMENTS - offset);
    batch.forEach((editor, index) => editor.send(offset === 0 && index === 0
      ? add('topper', topperCoordinates)
      : add()));
    for (const _ of batch) await editors[0].next('change');
    if (offset + batch.length < MAX_ORNAMENTS) await delay(1050);
  }
  const reader = connect(t, origin);
  const snapshot = await reader.next('snapshot');
  assert.equal(snapshot.ornaments.length, MAX_ORNAMENTS);
  reader.send(add());
  assert.equal((await reader.next('error')).code, 'capacity');
  reader.send(add('topper', topperCoordinates));
  const replacement = await reader.next('change');
  assert.equal(replacement.removedId, snapshot.ornaments.find(item => item.kind === 'topper').id);
  reader.send({ type: 'remove', requestId: crypto.randomUUID(), id: replacement.ornament.id });
  assert.equal((await reader.next('change')).removedId, replacement.ornament.id);
  const addition = add();
  editors[0].send(addition);
  assert.equal((await reader.next('change')).ornament.id, addition.requestId);
  const rejoined = connect(t, origin);
  const restored = await rejoined.next('snapshot');
  assert.equal(restored.ornaments.length, MAX_ORNAMENTS);
  assert.ok(restored.ornaments.some(ornament => ornament.id === addition.requestId));
  assert.ok(restored.ornaments.every(ornament => ornament.kind !== 'topper'));
});

test('SQLite failures roll back an edit and send no successful change', { timeout: 15000 }, async t => {
  const origin = await runWorker(t, fileURLToPath(new URL('./storage-failure.fixture.js', import.meta.url)));
  const sender = connect(t, origin);
  const listener = connect(t, origin);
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
  const reader = connect(t, origin);
  const snapshot = await reader.next('snapshot');
  assert.deepEqual(snapshot.ornaments.map(item => item.kind), ['ball-green']);
});
