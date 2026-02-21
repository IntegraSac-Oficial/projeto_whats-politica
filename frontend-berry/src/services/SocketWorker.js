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
    // Wrap callback to process asynchronously and avoid blocking main thread
    const asyncCallback = (data) => {
      // Use setTimeout with 0 delay to yield to the event loop
      setTimeout(() => callback(data), 0);
    };
    this.socket.on(event, asyncCallback);

    if (!this.eventListeners[event]) {
      this.eventListeners[event] = [];
    }
    // Store both original and wrapped callback for proper cleanup
    this.eventListeners[event].push({ original: callback, wrapped: asyncCallback });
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
