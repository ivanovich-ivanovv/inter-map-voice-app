# 🏫 Smart Campus Proximity Detection System

## System Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     SMART CAMPUS ARCHITECTURE                     │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────┐   │
│  │  📱 Device   │    │  📡 WiFi    │    │  🌐 Companion App   │   │
│  │  (Phone/     │    │  Scanner    │    │  (GPS + DeviceID)   │   │
│  │   Laptop)    │    │  (node-wifi)│    │                     │   │
│  └──────┬───────┘    └──────┬──────┘    └──────────┬──────────┘   │
│         │                   │                      │              │
│  ═══════╧═══════════════════╧══════════════════════╧════════     │
│               LAYER 1: DEVICE LAYER                               │
│  ════════════════════════════════════════════════════════════     │
│                          │                                        │
│  ┌───────────────────────▼───────────────────────────────────┐   │
│  │              LAYER 2: DETECTION LAYER                      │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────┐  │   │
│  │  │ WiFi Scanner │  │ GPS Distance │  │ RSSI Estimator │  │   │
│  │  │ (MAC + RSSI) │  │ (Haversine)  │  │ (Path Loss)    │  │   │
│  │  └──────────────┘  └──────────────┘  └────────────────┘  │   │
│  └───────────────────────┬───────────────────────────────────┘   │
│                          │                                        │
│  ┌───────────────────────▼───────────────────────────────────┐   │
│  │           LAYER 3: BACKEND SERVICE LAYER                   │   │
│  │  ┌────────────┐ ┌─────────────┐ ┌──────────────────────┐ │   │
│  │  │  Arrival   │ │   Voice     │ │     WebSocket        │ │   │
│  │  │  Detector  │ │  Welcome    │ │     (Socket.io)      │ │   │
│  │  │  (5m zone) │ │  (Edge TTS) │ │   Real-time push     │ │   │
│  │  └────────────┘ └─────────────┘ └──────────────────────┘ │   │
│  │  ┌────────────┐ ┌─────────────┐ ┌──────────────────────┐ │   │
│  │  │  REST API  │ │  MongoDB    │ │   Event Logger       │ │   │
│  │  │  (Express) │ │  (Mongoose) │ │                      │ │   │
│  │  └────────────┘ └─────────────┘ └──────────────────────┘ │   │
│  └───────────────────────┬───────────────────────────────────┘   │
│                          │                                        │
│  ┌───────────────────────▼───────────────────────────────────┐   │
│  │          LAYER 4: VISUALIZATION LAYER                      │   │
│  │  ┌─────────────────────────────────────────────────────┐  │   │
│  │  │              React Dashboard                         │  │   │
│  │  │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌──────────┐ │  │   │
│  │  │  │ Mapbox   │ │ Device   │ │ Event  │ │  Radar   │ │  │   │
│  │  │  │ Map      │ │ List     │ │ Log    │ │ Overlay  │ │  │   │
│  │  │  │(dark/3D) │ │(sidebar) │ │(stream)│ │(animate) │ │  │   │
│  │  │  └──────────┘ └──────────┘ └────────┘ └──────────┘ │  │   │
│  │  └─────────────────────────────────────────────────────┘  │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                   │
└──────────────────────────────────────────────────────────────────┘
```

---

## Module Responsibilities

| Module | Location | Responsibility |
|--------|----------|----------------|
| **serverLocation** | `config/serverLocation.js` | Server GPS coordinates (configurable via env) |
| **Device Model** | `models/Device.js` | MongoDB schema for tracked devices |
| **EventLog Model** | `models/EventLog.js` | Stores detection/arrival/welcome events |
| **WiFi Scanner** | `services/wifiScanner.js` | Scans WiFi devices, extracts MAC/RSSI, estimates distance |
| **Arrival Detector** | `services/arrivalDetector.js` | Tracks devices, detects 5m proximity, prevents duplicate welcomes |
| **Voice Welcome** | `services/voiceWelcome.js` | Generates Vietnamese TTS audio via Edge TTS |
| **WebSocket Handler** | `services/websocketHandler.js` | Socket.io real-time broadcast of all device events |
| **Device Routes** | `routes/devices.js` | REST API endpoints for device CRUD |
| **Simulator** | `simulateDevices.js` | Generates 20-50 fake devices walking toward server |
| **SelfTracking** | `components/SelfTracking.js` | 🆕 Browser GPS tracking panel for self-detection |
| **useGeolocation** | `hooks/useGeolocation.js` | 🆕 React hook for real-time browser geolocation |

---

## RSSI Distance Estimation

The WiFi scanner estimates distance using the **Log-Distance Path Loss Model**:

```
distance = 10 ^ ((txPower - rssi) / (10 * n))
```

| Parameter | Value | Description |
|-----------|-------|-------------|
| `txPower` | -40 dBm | Signal strength at 1 meter reference |
| `n` | 2.7 | Path loss exponent (indoor environment) |
| `rssi` | measured | Received signal strength from device |

**Example values:**
| RSSI (dBm) | Estimated Distance |
|------------|-------------------|
| -30 | ~0.5m |
| -40 | ~1m |
| -50 | ~3m |
| -60 | ~7m |
| -70 | ~16m |
| -80 | ~37m |
| -90 | ~85m |

---

## Folder Structure

### Backend (extended)
```
inter-map-backend/
├── index.js                    # ← MODIFIED: added Socket.io + device routes
├── package.json                # ← MODIFIED: added socket.io dependency
├── simulateDevices.js          # NEW: device simulation script
├── audio/                      # NEW: generated TTS audio files (auto)
├── config/
│   ├── limiter.js
│   └── serverLocation.js      # NEW: server GPS config
├── models/
│   ├── Device.js               # NEW: device tracking schema
│   ├── EventLog.js             # NEW: event log schema
│   ├── Item.js
│   └── User.js
├── routes/
│   ├── auth.js
│   ├── devices.js              # NEW: device REST endpoints
│   ├── items.js
│   └── user.js
├── services/
│   ├── arrivalDetector.js      # NEW: proximity detection
│   ├── voiceWelcome.js         # NEW: Edge TTS integration
│   ├── websocketHandler.js     # NEW: Socket.io handler
│   ├── wifiScanner.js          # NEW: WiFi scanning module
│   └── userService.js
└── utils/
    └── geo.js                  # EXISTING: Haversine formula
```

### Frontend
```
inter-map-voiceapp/
├── package.json
├── .env.example
├── public/
│   └── index.html
└── src/
    ├── index.js
    ├── index.css               # Radar-style dark theme
    ├── App.js                  # Main dashboard
    ├── components/
    │   ├── MapView.js          # Mapbox map with markers
    │   ├── DeviceList.js       # Device tracking sidebar
    │   ├── DeviceRadarOverlay.js # Animated radar sweep
    │   ├── EventLog.js         # Event stream log
    │   └── SelfTracking.js     # NEW: Self GPS tracking panel
    ├── hooks/
    │   └── useGeolocation.js   # NEW: Browser geolocation hook
    └── services/
        ├── api.js              # REST API client
        └── websocket.js        # Socket.io client
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/devices/update` | Receive device position update |
| `GET` | `/devices` | List all tracked devices |
| `GET` | `/devices/server-location` | Get server GPS position |
| `GET` | `/devices/events` | Get recent event logs |
| `POST` | `/devices/reset` | Reset all welcome sessions |
| `WS` | `/devices/live` | Socket.io real-time events |

---

## Steps to Run Locally

### Prerequisites
- Node.js 18+
- MongoDB running locally or Atlas URI
- Python 3 + `pip install edge-tts` (for voice generation)
- Mapbox access token (free at https://account.mapbox.com)

### 1. Backend Setup

```bash
cd inter-map-backend

# Add to .env file:
# MONGO_URI=mongodb://localhost:27017/smartcampus
# SERVER_LAT=10.03085
# SERVER_LNG=105.76890
# SERVER_NAME=Đại học FPT phân hiệu Cần Thơ

npm install
npm start
```

### 2. Install Edge TTS (Python)

```bash
pip install edge-tts
```

### 3. Frontend Setup

```bash
cd inter-map-voiceapp

# Create .env file:
# REACT_APP_API_URL=http://localhost:3000
# REACT_APP_MAPBOX_TOKEN=your_mapbox_token

npm install
npm start
```

Frontend runs at http://localhost:3001

### 4. Run Device Simulator

```bash
cd inter-map-backend
node simulateDevices.js
# Or with custom settings:
node simulateDevices.js http://localhost:3000 50
```

### 5. What Happens

1. Simulator creates 30 virtual devices scattered 20-100m from server
2. Devices move toward the server at walking speed (0.5-2 m/s)
3. Backend detects proximity via Haversine formula
4. When device enters 5m zone → arrival detected
5. Edge TTS generates Vietnamese welcome audio
6. WebSocket broadcasts event to React dashboard
7. Dashboard plays audio and shows welcome toast
8. Device marker turns blue, status shows "welcomed"
9. Device is marked — no repeat greeting this session

---

## 📍 Self-Tracking Feature (NEW)

**Track your own device directly from the React dashboard!**

When you open the frontend, you'll see a **"MY TRACKING"** panel on the map. This allows you to:

### How to Use:

1. **Enter your name** in the panel (e.g., "Nguyễn Văn A")
2. Click **"BẬT TRACKING"** button
3. **Allow browser GPS access** when prompted
4. Your device will automatically send GPS position every 3 seconds
5. You'll appear on the map as a tracked device
6. If you move within 5m of the server → **you get welcomed!** 🎉

### Features:

- ✅ Uses browser **Geolocation API** (works on phones, laptops, tablets)
- ✅ Auto-generates unique Device ID (saved in localStorage)
- ✅ Real-time position updates every 3 seconds
- ✅ Shows GPS accuracy and coordinates
- ✅ Pause/resume tracking anytime
- ✅ Your name is remembered between sessions
- ✅ Works alongside simulator and WiFi scanner

### Browser Requirements:

- **HTTPS required** for Geolocation API (or localhost for testing)
- Chrome, Firefox, Safari, Edge all supported
- Mobile browsers work too!

### Privacy:

- GPS data only sent when tracking is **enabled**
- Device ID and name stored locally in your browser
- Stop tracking anytime by clicking "TẮT TRACKING"

---

## Radar Animation Design

The dashboard uses a **military radar aesthetic**:

- **Dark theme**: `#0a0e17` background with `#00ff88` accent (green phosphor)
- **Server marker**: Green glowing dot with pulsing radar ring
- **Device markers**: Color-coded by status
  - 🔴 Red = detected/moving
  - 🟡 Yellow = arrived (within 5m)
  - 🔵 Blue = welcomed
- **Radar sweep**: CSS conic-gradient rotating 360° every 4s
- **Grid overlay**: Subtle green grid lines
- **Map style**: Mapbox `dark-v11` with 45° pitch
- **Proximity zone**: Dashed green circle showing 5m radius
- **Welcome toast**: Animated slide-up notification with glow effect
