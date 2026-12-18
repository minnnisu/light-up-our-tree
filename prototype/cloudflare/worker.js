import { DurableObject } from 'cloudflare:workers';
import { decorationById } from '../src/decorationCatalog.js';
import {
  floorBounds, floorY, isPlinthGiftPosition, topperCoordinates, treeBase, treeFootprint, treeTip, treeX, windowOpening,
} from '../src/placement.js';
import { TREE_PATH, TREE_SOCKET_PATH, uuidV4 } from '../src/sharedProtocol.js';
import { normalizeWish, validWish, WISH_KIND } from '../src/wish.js';

const MAX_ORNAMENTS = 100;
const MAX_CONNECTIONS = 32;
const MAX_MESSAGE_BYTES = 1024;
const TEXT_ENCODER = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' || request.method === 'HEAD') {
      if (url.pathname === '/' || url.pathname.startsWith(`${TREE_PATH}/`)) {
        url.pathname = TREE_PATH;
        return Response.redirect(url, 302);
      }
      if (url.pathname === TREE_PATH) {
        return env.ASSETS.fetch(request);
      }
    }
    if (url.pathname !== TREE_SOCKET_PATH) return new Response('Room not found', { status: 404 });
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket required', { status: 426 });
    }
    if (request.headers.get('Origin') !== url.origin) {
      return new Response('Origin denied', { status: 403 });
    }
    return env.TREE_ROOMS.getByName('public-tree').fetch(request);
  },
};

function takeToken(bucket, now, capacity, perSecond) {
  bucket.tokens = Math.min(capacity, bucket.tokens + Math.max(0, now - bucket.at) * perSecond / 1000);
  bucket.at = now;
  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}

function validPosition(kind, x, y, z) {
  if (![x, y, z].every(Number.isFinite)) return false;
  const item = decorationById[kind];
  const radius = Math.hypot(x - treeX, z);
  const tolerance = .001;
  switch (item.target) {
    case 'topper':
      return topperCoordinates.every((coordinate, index) => Math.abs(coordinate - [x, y, z][index]) < tolerance);
    case 'tree':
      return y >= treeBase - .3 && y <= treeTip + .3 && radius <= treeFootprint + .3;
    case 'floor':
      if (item.category === 'gifts') return isPlinthGiftPosition(item, x, y, z);
      return Math.abs(y - floorY) < tolerance && x >= floorBounds.left && x <= floorBounds.right
        && z >= floorBounds.back && z <= floorBounds.front && radius > treeFootprint;
    case 'window':
      return Math.abs(z - windowOpening.z) < tolerance && x >= windowOpening.left && x <= windowOpening.right
        && y >= windowOpening.bottom && y <= windowOpening.top;
  }
}

function parseEdit(data) {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE_BYTES
    || TEXT_ENCODER.encode(data).length > MAX_MESSAGE_BYTES) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function send(socket, message) {
  try {
    socket.send(message);
  } catch {
    try { socket.close(1011, 'Delivery failed'); } catch { /* Already disconnected. */ }
  }
}

export class TreeRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.sql = this.storage.sql;
    this.roomBucket = { at: Date.now(), tokens: 24 };
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`
        CREATE TABLE IF NOT EXISTS ornaments (
          id TEXT PRIMARY KEY, kind TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS edits (id TEXT PRIMARY KEY) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS room_version (id INTEGER PRIMARY KEY, version INTEGER NOT NULL);
        INSERT OR IGNORE INTO room_version VALUES (1, 0);
      `);
      const columns = this.sql.exec('PRAGMA table_info(ornaments)').toArray();
      if (!columns.some(column => column.name === 'wish')) this.sql.exec('ALTER TABLE ornaments ADD COLUMN wish TEXT');
    });
  }

  version() {
    return this.sql.exec('SELECT version FROM room_version WHERE id = 1').one().version;
  }

  connectedEditors(exclude) {
    return this.ctx.getWebSockets('editor').filter(peer =>
      peer !== exclude && peer.readyState === WebSocket.OPEN);
  }

  broadcastPresence(peers, count = peers.length) {
    const message = JSON.stringify({ type: 'presence', count });
    for (const peer of peers) send(peer, message);
  }

  fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    const response = new Response(null, { status: 101, webSocket: client });
    const peers = this.connectedEditors();
    if (peers.length >= MAX_CONNECTIONS) {
      this.ctx.acceptWebSocket(server);
      send(server, JSON.stringify({ type: 'room-full' }));
      server.close(4001, 'Room full');
      return response;
    }
    const snapshot = JSON.stringify({
      type: 'snapshot',
      count: peers.length + 1,
      version: this.version(),
      ornaments: this.sql.exec('SELECT id, kind, x, y, z, wish FROM ornaments ORDER BY id').toArray()
        .map(({ wish, ...ornament }) => wish ? { ...ornament, wish: JSON.parse(wish) } : ornament),
    });
    this.ctx.acceptWebSocket(server, ['editor']);
    server.serializeAttachment({ tokens: 3, at: Date.now() });
    send(server, snapshot);
    this.broadcastPresence(peers, peers.length + 1);
    return response;
  }

  async webSocketMessage(socket, data) {
    const now = Date.now();
    const bucket = socket.deserializeAttachment();
    if (!bucket) return;
    const connectionAllowed = takeToken(bucket, now, 3, 2);
    socket.serializeAttachment(bucket);

    const edit = parseEdit(data);
    if (typeof edit?.requestId !== 'string' || !uuidV4.test(edit.requestId)) {
      send(socket, JSON.stringify({ type: 'error', code: 'invalid' }));
      return;
    }
    const { requestId } = edit;
    if (!connectionAllowed || !takeToken(this.roomBucket, now, 24, 10)) {
      send(socket, JSON.stringify({ type: 'error', requestId, code: 'rate' }));
      return;
    }
    const valid = edit.type === 'add'
      ? typeof edit.kind === 'string' && Object.hasOwn(decorationById, edit.kind)
        && validPosition(edit.kind, edit.x, edit.y, edit.z)
        && (edit.kind === WISH_KIND ? validWish(edit.wish) : edit.wish === undefined)
      : edit.type === 'remove' && typeof edit.id === 'string' && uuidV4.test(edit.id);
    if (!valid) {
      send(socket, JSON.stringify({ type: 'error', requestId, code: 'invalid' }));
      return;
    }

    // Hold subsequent edits and snapshots until the durable result has been sent in order.
    await this.ctx.blockConcurrencyWhile(async () => {
      let result;
      try {
        result = this.storage.transactionSync(() => this.applyEdit(edit));
        await this.storage.sync();
      } catch (error) {
        console.error('Tree edit storage failure', error);
        send(socket, JSON.stringify({ type: 'error', requestId, code: 'storage' }));
        return;
      }
      const message = JSON.stringify({ ...result, requestId });
      if (result.type === 'change') {
        for (const peer of this.ctx.getWebSockets('editor')) send(peer, message);
      } else {
        send(socket, message);
      }
    });
  }

  applyEdit(edit) {
    const sql = this.sql;
    if (sql.exec('SELECT 1 FROM edits WHERE id = ?', edit.requestId).toArray().length) {
      return { type: 'ack' };
    }
    let removedId = null;
    let ornament = null;
    if (edit.type === 'add') {
      if (edit.kind === 'topper') {
        removedId = sql.exec("SELECT id FROM ornaments WHERE kind = 'topper'").toArray()[0]?.id ?? null;
      }
      if (!removedId && sql.exec('SELECT count(*) AS count FROM ornaments').one().count >= MAX_ORNAMENTS) {
        return { type: 'error', code: 'capacity' };
      }
      const [x, y, z] = edit.kind === 'topper' ? topperCoordinates : [edit.x, edit.y, edit.z];
      ornament = { id: crypto.randomUUID(), kind: edit.kind, x, y, z };
      if (edit.kind === WISH_KIND) {
        ornament.wish = { text: normalizeWish(edit.wish.text), pattern: edit.wish.pattern };
      }
      if (removedId) sql.exec('DELETE FROM ornaments WHERE id = ?', removedId);
      sql.exec('INSERT INTO ornaments (id, kind, x, y, z, wish) VALUES (?, ?, ?, ?, ?, ?)',
        ornament.id, ornament.kind, x, y, z, ornament.wish ? JSON.stringify(ornament.wish) : null);
    } else {
      removedId = sql.exec('DELETE FROM ornaments WHERE id = ? RETURNING id', edit.id).toArray()[0]?.id ?? null;
    }
    sql.exec('INSERT INTO edits VALUES (?)', edit.requestId);
    if (!ornament && !removedId) return { type: 'ack' };
    const { version } = sql.exec('UPDATE room_version SET version = version + 1 WHERE id = 1 RETURNING version').one();
    return { type: 'change', version, ornament, removedId };
  }

  webSocketClose(socket, code) {
    if (code !== 1006) socket.close();
    if (this.ctx.getTags(socket).includes('editor')) {
      this.broadcastPresence(this.connectedEditors(socket));
    }
  }
}
