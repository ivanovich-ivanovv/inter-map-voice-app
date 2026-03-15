/**
 * API Service
 * -----------
 * HTTP communication with the inter-map-backend.
 */

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3000";

async function fetchJSON(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** GET /devices — all tracked devices */
export function getDevices() {
  return fetchJSON("/devices");
}

/** GET /devices/server-location — server GPS position */
export function getServerLocation() {
  return fetchJSON("/devices/server-location");
}

/** POST /devices/update — send a device position update */
export function updateDevice(payload) {
  return fetchJSON("/devices/update", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** GET /devices/events — recent event logs */
export function getEvents(limit = 100) {
  return fetchJSON(`/devices/events?limit=${limit}`);
}

/** POST /devices/reset — reset all sessions */
export function resetSessions() {
  return fetchJSON("/devices/reset", { method: "POST" });
}

/** Build full audio URL from relative path */
export function getAudioUrl(relativePath) {
  if (!relativePath) return null;
  return `${API_BASE}${relativePath}`;
}
