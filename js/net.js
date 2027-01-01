export const SERVER_URL = 'wss://103-127-99-118.sslip.io';

let ws = null;
const handlers = {};

export function on(type, fn) { handlers[type] = fn; }

function emit(type, data) { if (handlers[type]) handlers[type](data); }

export function isOpen() { return ws && ws.readyState === 1; }

export function connect() {
  return new Promise((resolve, reject) => {
    ws = new WebSocket(SERVER_URL);
    ws.onopen = () => resolve();
    ws.onerror = () => reject(new Error('gagal'));
    ws.onclose = () => emit('close');
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      emit(m.type, m);
    };
  });
}

export function send(obj) {
  if (isOpen()) ws.send(JSON.stringify(obj));
}

export function disconnect() {
  if (ws) {
    ws.onclose = null;
    ws.close();
    ws = null;
  }
}
