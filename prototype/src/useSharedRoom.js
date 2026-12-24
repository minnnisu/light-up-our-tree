import { useEffect, useRef, useState } from 'react';
import { MAX_ORNAMENTS, TREE_SOCKET_PATH } from './sharedProtocol.js';

const ACK_TIMEOUT = 8000;
const errors = {
  rate: '편집이 몰리고 있어요. 잠시 후 다시 시도해 주세요.',
  capacity: `장식이 ${MAX_ORNAMENTS}개예요. 새 장식을 달려면 먼저 하나를 삭제해 주세요.`,
  invalid: '이 위치에 장식을 저장할 수 없어요.',
  storage: '장식을 저장하지 못했어요. 다시 시도해 주세요.',
};

export function useSharedRoom(enabled, scene, notify) {
  const [status, setStatus] = useState('connecting');
  const [count, setCount] = useState(null);
  const [error, setError] = useState('');
  const connection = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const url = new URL(TREE_SOCKET_PATH, location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    let socket;
    let version = null;
    let pending = null;
    const queued = [];
    let failures = 0;
    let timer;
    let retryTimer;
    let stopped = false;

    function finish() {
      scene.current?.clearPendingEdit(pending.requestId);
      pending = null;
      clearTimeout(timer);
    }

    function sendNext() {
      pending = queued.shift() ?? null;
      if (pending && version !== null) transmit();
    }

    function reportFailure(action, code) {
      const detail = action === 'remove' && !['rate', 'capacity'].includes(code)
        ? '장식을 삭제하지 못했어요. 다시 시도해 주세요.'
        : errors[code] ?? errors.storage;
      setError(`저장 실패 · ${detail}`);
    }

    function reportUnconfirmed() {
      setError(previous => previous.startsWith('저장 실패') ? previous
        : '저장 결과를 확인하지 못했어요. 다시 연결해 확인 중이에요.');
    }

    function waitForMessage(onTimeout) {
      clearTimeout(timer);
      timer = setTimeout(onTimeout, ACK_TIMEOUT);
    }

    function transmit() {
      if (socket.readyState !== WebSocket.OPEN) return;
      try {
        socket.send(JSON.stringify(pending));
      } catch {
        socket.close();
        return;
      }
      waitForMessage(() => {
        reportUnconfirmed();
        socket.close();
      });
    }

    function connect() {
      const current = new WebSocket(url);
      let roomFull = false;
      socket = current;
      version = null;
      waitForMessage(() => current.close());
      current.onmessage = event => {
        if (stopped || socket !== current) return;
        const message = JSON.parse(event.data);
        if (message.type === 'room-full') {
          roomFull = true;
          current.close(4001, 'Room full');
          setStatus('full');
          return;
        }
        if (message.type === 'snapshot') {
          clearTimeout(timer);
          version = message.version;
          scene.current?.applySnapshot(message.ornaments);
          setCount(message.count);
          setStatus('ready');
          failures = 0;
          if (pending) transmit();
          return;
        }

        if (message.type === 'presence') {
          setCount(message.count);
          return;
        }

        if (message.type === 'change') {
          if (version === null || message.version > version + 1) {
            current.close();
            return;
          }
          if (message.version > version) {
            version = message.version;
            scene.current?.applyChange(message);
          }
        }

        if (!pending || message.requestId !== pending.requestId) return;
        if (!['change', 'ack', 'error'].includes(message.type)) return;
        const action = pending.type;
        finish();
        if (message.type === 'error') {
          reportFailure(action, message.code);
          if (message.code === 'storage') {
            version = null;
            current.close();
          }
        } else {
          setError(previous => previous.startsWith('저장 실패') ? previous : '');
          notify(action === 'add' ? '장식을 달았어요' : '장식을 삭제했어요');
        }
        sendNext();
      };
      current.onerror = () => {
        if (!stopped && socket === current) current.close();
      };
      current.onclose = event => {
        if (stopped || socket !== current) return;
        clearTimeout(timer);
        version = null;
        setCount(null);
        if (roomFull || event.code === 4001) {
          setStatus('full');
          if (pending) {
            finish();
            for (const edit of queued.splice(0)) scene.current?.clearPendingEdit(edit.requestId);
            setError('저장 실패 · 방이 가득 찼어요.');
          }
          return;
        }
        setStatus('reconnecting');
        if (pending) reportUnconfirmed();
        const delay = Math.min(1000 * 2 ** failures++, 15000);
        retryTimer = setTimeout(connect, delay * (.75 + Math.random() * .5));
      };
    }

    connection.current = {
      submit(edit) {
        if (version === null || socket.readyState !== WebSocket.OPEN) {
          setError('저장 실패 · 방에 연결한 후 다시 시도해 주세요.');
          return false;
        }
        const request = { ...edit, requestId: crypto.randomUUID() };
        queued.push(request);
        setError('');
        scene.current?.applyPendingEdit(request);
        if (!pending) sendNext();
        return true;
      },
      retry() {
        if (socket.readyState === WebSocket.CLOSED) {
          clearTimeout(retryTimer);
          setStatus('connecting');
          connect();
        }
      },
    };
    connect();
    return () => {
      stopped = true;
      connection.current = null;
      clearTimeout(timer);
      clearTimeout(retryTimer);
      socket.close();
    };
  }, [enabled, scene, notify]);

  return { status, count, error, connection };
}
