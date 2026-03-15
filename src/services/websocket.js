/**
 * WebSocket Service
 * -----------------
 * Manages Socket.io connection to backend for real-time device updates.
 */

import { io } from "socket.io-client";

const WS_URL = process.env.REACT_APP_API_URL || "http://localhost:3000";

let socket = null;

/**
 * Connect to the WebSocket server
 * @param {Object} handlers - event handler callbacks
 * @returns {Object} socket instance
 */
export function connectWebSocket(handlers = {}) {
  if (socket?.connected) return socket;

  socket = io(WS_URL, {
    path: "/devices/live",
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: Infinity,
  });

  socket.on("connect", () => {
    console.log("[WS] Connected:", socket.id);
    handlers.onConnect?.();
  });

  socket.on("disconnect", (reason) => {
    console.log("[WS] Disconnected:", reason);
    handlers.onDisconnect?.(reason);
  });

  // Device events
  socket.on("devices:snapshot", (data) => {
    handlers.onSnapshot?.(data.devices || []);
  });

  socket.on("device:update", (device) => {
    handlers.onDeviceUpdate?.(device);
  });

  socket.on("device:arrived", (device) => {
    handlers.onDeviceArrived?.(device);
  });

  socket.on("device:welcome", (data) => {
    handlers.onWelcome?.(data);
  });

  socket.on("device:removed", (device) => {
    handlers.onDeviceRemoved?.(device);
  });

  socket.on("event:log", (entry) => {
    handlers.onEventLog?.(entry);
  });

  socket.on("devices:reset", () => {
    handlers.onReset?.();
  });

  return socket;
}

/**
 * Disconnect WebSocket
 */
export function disconnectWebSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Get current socket instance
 */
export function getSocket() {
  return socket;
}
