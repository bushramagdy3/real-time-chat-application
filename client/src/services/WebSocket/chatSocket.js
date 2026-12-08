const MAX_RECONNECT_DELAY = 10000;
const ACK_TIMEOUT = 15000;

function socketUrl() {
  const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${window.location.host}/ws`;
}

/** Owns one authenticated browser WebSocket and its reconnection lifecycle. */
export default class ChatSocket {
  constructor(chatId, handlers = {}) {
    this.chatId = Number(chatId);
    this.handlers = handlers;
    this.socket = null;
    this.closed = false;
    this.joined = false;
    this.reconnectTimer = null;
    this.stableTimer = null;
    this.reconnectAttempt = 0;
    this.pending = new Map();
    this.socketListeners = null;
  }

  connect() {
    if (this.closed || (this.socket && [WebSocket.CONNECTING, WebSocket.OPEN].includes(this.socket.readyState))) return;
    this.handlers.onStatus?.(this.reconnectAttempt ? 'reconnecting' : 'connecting');
    let socket;
    try {
      socket = new WebSocket(socketUrl());
    } catch (error) {
      this.handlers.onStatus?.('error');
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;
    const onOpen = () => {
      if (this.closed || this.socket !== socket) return;
      this.joined = false;
      this.handlers.onStatus?.('connected');
      this.send({ type: 'chat:join', chatId: this.chatId });
      window.clearTimeout(this.stableTimer);
      this.stableTimer = window.setTimeout(() => { this.reconnectAttempt = 0; }, 30000);
    };
    const onMessage = (event) => {
      if (!this.closed && this.socket === socket) this.receive(event.data);
    };
    const onError = () => {
      if (!this.closed && this.socket === socket) this.handlers.onStatus?.('error');
    };
    const onClose = () => {
      if (this.closed || this.socket !== socket) return;
      this.joined = false;
      window.clearTimeout(this.stableTimer);
      this.stableTimer = null;
      this.removeSocketListeners();
      this.handlers.onStatus?.('reconnecting');
      this.scheduleReconnect();
    };
    this.socketListeners = { socket, onOpen, onMessage, onError, onClose };
    socket.addEventListener('open', onOpen);
    socket.addEventListener('message', onMessage);
    socket.addEventListener('error', onError);
    socket.addEventListener('close', onClose);
  }

  removeSocketListeners() {
    const listeners = this.socketListeners;
    if (!listeners) return;
    listeners.socket.removeEventListener('open', listeners.onOpen);
    listeners.socket.removeEventListener('message', listeners.onMessage);
    listeners.socket.removeEventListener('error', listeners.onError);
    listeners.socket.removeEventListener('close', listeners.onClose);
    this.socketListeners = null;
  }

  scheduleReconnect() {
    if (this.closed || this.reconnectTimer) return;
    const delay = Math.min(500 * (2 ** this.reconnectAttempt), MAX_RECONNECT_DELAY);
    this.reconnectAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  send(payload) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return false;
    try {
      this.socket.send(JSON.stringify(payload));
      return true;
    } catch (error) {
      return false;
    }
  }

  sendMessage(content) {
    if (!this.joined) return Promise.reject(new Error('Waiting for chat history before sending.'));
    const clientMessageId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(clientMessageId);
        reject(new Error('The server did not confirm the message. Please check the connection and try again.'));
      }, ACK_TIMEOUT);
      this.pending.set(clientMessageId, { resolve, reject, timer });
      if (!this.send({ type: 'message:send', chatId: this.chatId, clientMessageId, content })) {
        window.clearTimeout(timer);
        this.pending.delete(clientMessageId);
        reject(new Error('WebSocket is not connected. Please wait for it to reconnect and try again.'));
        return;
      }
      this.handlers.onOutgoing?.({ clientMessageId, content });
    });
  }

  receive(raw) {
    if (this.closed) return;
    let event;
    try { event = JSON.parse(raw); } catch { this.handlers.onError?.('Received an invalid server response.'); return; }
    if (event.type === 'chat:history' && Number(event.chatId) === this.chatId && Array.isArray(event.messages)) {
      this.joined = true;
      this.handlers.onHistory?.(event.messages);
      event.messages.forEach((message) => {
        const clientMessageId = message.clientMessageId ?? message.ClientMessageId;
        const messageId = message.messageId ?? message.MessageId;
        if (clientMessageId && Number.isSafeInteger(Number(messageId))) this.acknowledge(clientMessageId, Number(messageId));
      });
    } else if (event.type === 'message:new' && Number(event.chatId) === this.chatId) {
      if (typeof event.messageId !== 'number' || !Number.isSafeInteger(event.messageId) || event.messageId <= 0 ||
          !Number.isSafeInteger(Number(event.senderId)) || typeof event.content !== 'string') {
        this.handlers.onError?.('Received an invalid message event.');
        return;
      }
      this.handlers.onMessage?.(event);
      if (event.clientMessageId) this.acknowledge(event.clientMessageId, event.messageId);
    }
    else if (event.type === 'message:sent') {
      this.acknowledge(event.clientMessageId, event.messageId);
    } else if (event.type === 'error') {
      const message = event.message || 'The WebSocket server reported an error.';
      this.pending.forEach(({ reject, timer }, clientMessageId) => {
        window.clearTimeout(timer);
        this.pending.delete(clientMessageId);
        this.handlers.onSendFailure?.(clientMessageId);
        reject(new Error(message));
      });
      this.handlers.onError?.(message);
    } else this.handlers.onError?.('Received an unknown server event.');
  }

  acknowledge(clientMessageId, messageId) {
    if (typeof clientMessageId !== 'string' || !Number.isSafeInteger(messageId) || messageId <= 0) {
      this.handlers.onError?.('Received an invalid message acknowledgement.');
      return;
    }
    const pending = this.pending.get(clientMessageId);
    if (pending) {
      window.clearTimeout(pending.timer);
      this.pending.delete(clientMessageId);
      pending.resolve({ clientMessageId, messageId });
    }
    this.handlers.onAcknowledgement?.({ clientMessageId, messageId });
  }

  close() {
    this.closed = true;
    this.joined = false;
    window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    window.clearTimeout(this.stableTimer);
    this.stableTimer = null;
    this.removeSocketListeners();
    this.pending.forEach(({ reject, timer }) => {
      window.clearTimeout(timer);
      reject(new Error('Connection closed before the server confirmed the message.'));
    });
    this.pending.clear();
    this.socket?.close(1000, 'Chat closed');
    this.socket = null;
  }
}
