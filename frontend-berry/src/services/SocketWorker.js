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
      this.eventListeners = {};
      this.joinedRooms = new Set(); // Track joined rooms for re-join on reconnect
      this._reconnectTimer = null;
      this.configureSocket();
      SocketWorkerClass.instance = this;
    }

    return SocketWorkerClass.instance;
  }

  configureSocket() {
    // Always use the freshest token available
    const freshToken = api.defaults.headers.Authorization || this.token;
    this.token = freshToken;

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
    }

    this.socket = io(`${getBackendUrl()}/${this?.companyId}`, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
      query: { userId: this.userId, token: freshToken }
    });

    this.socket.on('connect', () => {
      // Re-join all tracked rooms after reconnection
      this.joinedRooms.forEach((room) => {
        this.socket.emit('joinChatBox', room);
      });
    });

    this.socket.on('connect_error', (err) => {
      // If auth fails, refresh token and retry
      if (err?.message?.includes('Token') || err?.message?.includes('jwt') || err?.message?.includes('unauthorized')) {
        this._refreshTokenAndReconnect();
      }
    });

    this.socket.on('disconnect', (reason) => {
      // 'io server disconnect' means server kicked us (likely token expired)
      if (reason === 'io server disconnect') {
        this._refreshTokenAndReconnect();
      }
      // For other reasons, socket.io's built-in reconnection handles it
    });

    // Re-attach all existing event listeners to the new socket
    Object.entries(this.eventListeners).forEach(([event, listeners]) => {
      listeners.forEach(({ wrapped }) => {
        this.socket.on(event, wrapped);
      });
    });
  }

  _refreshTokenAndReconnect() {
    if (this._reconnectTimer) return; // Already scheduled
    this._reconnectTimer = setTimeout(async () => {
      this._reconnectTimer = null;
      try {
        // Grab the latest token (may have been refreshed by axios interceptor)
        const currentToken = api.defaults.headers.Authorization;
        if (currentToken && currentToken !== this.token) {
          // Token was already refreshed by interceptor, just reconnect
          this.token = currentToken;
          this.socket.io.opts.query.token = currentToken;
          this.socket.connect();
          return;
        }
        // Try to refresh ourselves
        const { data } = await api.post('/auth/refresh_token');
        if (data?.token) {
          const newToken = `Bearer ${data.token}`;
          this.token = newToken;
          this.socket.io.opts.query.token = newToken;
          this.socket.connect();
        }
      } catch {
        // Refresh failed — will retry on next disconnect cycle
      }
    }, 1500);
  }

  on(event, callback) {
    this.connect();
    this.socket.on(event, callback);

    if (!this.eventListeners[event]) {
      this.eventListeners[event] = [];
    }
    this.eventListeners[event].push({ original: callback, wrapped: callback });
  }

  emit(event, data) {
    this.connect();
    // Track joinChatBox / joinChatBoxLeave for room re-join on reconnect
    if (event === 'joinChatBox') {
      this.joinedRooms.add(data);
    } else if (event === 'joinChatBoxLeave') {
      this.joinedRooms.delete(data);
    }
    this.socket.emit(event, data);
  }

  off(event, callback) {
    this.connect();
    if (this.eventListeners[event]) {
      if (callback) {
        const listener = this.eventListeners[event].find(l => l.original === callback);
        if (listener) {
          this.socket.off(event, listener.wrapped);
          this.eventListeners[event] = this.eventListeners[event].filter(l => l.original !== callback);
        }
      } else {
        this.eventListeners[event].forEach(l => this.socket.off(event, l.wrapped));
        delete this.eventListeners[event];
      }
    }
  }

  disconnect() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      SocketWorkerClass.instance = null;
    }
    this.joinedRooms.clear();
  }

  connect() {
    if (!this.socket) {
      this.configureSocket();
    } else if (!this.socket.connected) {
      // Update token before reconnecting
      const freshToken = api.defaults.headers.Authorization || this.token;
      if (freshToken !== this.token) {
        this.token = freshToken;
        this.socket.io.opts.query.token = freshToken;
      }
      this.socket.connect();
    }
  }

  forceReconnect() {
    const freshToken = api.defaults.headers.Authorization || this.token;
    this.token = freshToken;
    if (this.socket) {
      this.socket.io.opts.query.token = freshToken;
      this.socket.disconnect();
      this.socket.connect();
    } else {
      this.configureSocket();
    }
  }
}

const SocketWorker = (companyId, userId) => new SocketWorkerClass(companyId, userId);

export default SocketWorker;
