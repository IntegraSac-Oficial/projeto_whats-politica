import { io } from 'socket.io-client';
import { getBackendUrl } from '../config';
import api from './api';

// ==============================|| SOCKET WORKER - SINGLETON ||============================== //

class SocketWorkerClass {
  constructor(companyId, userId) {
    const sessionToken = api.defaults.headers.Authorization;

    if (!SocketWorkerClass.instance) {
      this.companyId = companyId;
      this.userId = userId;
      this.token = sessionToken;
      this.socket = null;
      this.configureSocket();
      this.eventListeners = {};
      SocketWorkerClass.instance = this;
    }

    return SocketWorkerClass.instance;
  }

  configureSocket() {
    this.socket = io(`${getBackendUrl()}/${this?.companyId}`, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity,
      query: { userId: this.userId, token: this.token }
    });

    this.socket.on('connect', () => {
      // Socket connected
    });

    this.socket.on('disconnect', () => {
      this.reconnectAfterDelay();
    });
  }

  on(event, callback) {
    this.connect();
    // Call callback directly — no setTimeout wrapper.
    // setTimeout was causing React state updates to be processed out of band,
    // leading to lost messages and stale closures.
    this.socket.on(event, callback);

    if (!this.eventListeners[event]) {
      this.eventListeners[event] = [];
    }
    this.eventListeners[event].push({ original: callback, wrapped: callback });
  }

  emit(event, data) {
    this.connect();
    this.socket.emit(event, data);
  }

  off(event, callback) {
    this.connect();
    if (this.eventListeners[event]) {
      if (callback) {
        // Find the wrapped callback and remove it
        const listener = this.eventListeners[event].find(l => l.original === callback);
        if (listener) {
          this.socket.off(event, listener.wrapped);
          this.eventListeners[event] = this.eventListeners[event].filter(l => l.original !== callback);
        }
      } else {
        // Remove all listeners for this event
        this.eventListeners[event].forEach(l => this.socket.off(event, l.wrapped));
        delete this.eventListeners[event];
      }
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      SocketWorkerClass.instance = null;
    }
  }

  reconnectAfterDelay() {
    setTimeout(() => {
      if (!this.socket || !this.socket.connected) {
        this.connect();
      }
    }, 1000);
  }

  connect() {
    if (!this.socket) {
      this.configureSocket();
    }
  }

  forceReconnect() {
    // Force reconnection logic if needed
  }
}

const SocketWorker = (companyId, userId) => new SocketWorkerClass(companyId, userId);

export default SocketWorker;
