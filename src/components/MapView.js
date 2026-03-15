import React, { useEffect, useRef, useCallback } from "react";
import mapboxgl from "mapbox-gl";

// Set your Mapbox token via env or replace below
mapboxgl.accessToken =
  process.env.REACT_APP_MAPBOX_TOKEN ||
  "pk.eyJ1IjoibWFwYm94LWRlbW8iLCJhIjoiY2x5M2RqYmVpMDV6MDJqcHN5cHdyNmNnbyJ9.demo";

/**
 * MapView Component
 * -----------------
 * Renders a Mapbox GL map with dark/radar style.
 * Manages markers for the server and all tracked devices.
 */
export default function MapView({ serverLocation, devices, welcomeDevice }) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({}); // deviceId -> mapboxgl.Marker
  const serverMarkerRef = useRef(null);

  // Initialize map
  useEffect(() => {
    if (mapRef.current) return;

    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [105.714262, 9.996687], // Default to your location
      zoom: 18,
      pitch: 45,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    mapRef.current = map;

    return () => map.remove();
  }, []);

  // Update map center and proximity zone when serverLocation loads
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !serverLocation) return;

    // Center map to server location
    map.flyTo({
      center: [serverLocation.longitude, serverLocation.latitude],
      zoom: 18,
      duration: 1000,
    });

    // Wait for map to load before adding layers
    const addProximityZone = () => {
      // Remove old source if exists
      if (map.getSource("proximity-zone")) {
        map.removeLayer("proximity-zone-fill");
        map.removeLayer("proximity-zone-line");
        map.removeSource("proximity-zone");
      }

      // Add proximity zone circle
      map.addSource("proximity-zone", {
        type: "geojson",
        data: createCircleGeoJSON(
          serverLocation.latitude,
          serverLocation.longitude,
          5
        ),
      });

      map.addLayer({
        id: "proximity-zone-fill",
        type: "fill",
        source: "proximity-zone",
        paint: {
          "fill-color": "#00ff88",
          "fill-opacity": 0.08,
        },
      });

      map.addLayer({
        id: "proximity-zone-line",
        type: "line",
        source: "proximity-zone",
        paint: {
          "line-color": "#00ff88",
          "line-width": 2,
          "line-opacity": 0.4,
          "line-dasharray": [2, 2],
        },
      });
    };

    if (map.loaded()) {
      addProximityZone();
    } else {
      map.on("load", addProximityZone);
    }
  }, [serverLocation]);

  // Update server marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !serverLocation) return;

    const createServerMarker = () => {
      if (serverMarkerRef.current) {
        serverMarkerRef.current.setLngLat([
          serverLocation.longitude,
          serverLocation.latitude,
        ]);
        return;
      }

      const el = document.createElement("div");
      el.className = "server-marker";
      el.title = serverLocation.name || "Server";

      const popup = new mapboxgl.Popup({ offset: 20 }).setHTML(
        `<div class="popup-name">📡 Server</div>
         <div class="popup-detail">${serverLocation.name || ""}</div>
         <div class="popup-detail">${serverLocation.latitude.toFixed(5)}, ${serverLocation.longitude.toFixed(5)}</div>`
      );

      serverMarkerRef.current = new mapboxgl.Marker(el)
        .setLngLat([serverLocation.longitude, serverLocation.latitude])
        .setPopup(popup)
        .addTo(map);
    };

    if (map.loaded()) {
      createServerMarker();
    } else {
      map.on('load', createServerMarker);
    }
  }, [serverLocation]);

  // Update device markers
  const updateMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.loaded()) return;

    const activeIds = new Set();

    devices.forEach((device) => {
      activeIds.add(device.deviceId);
      const existing = markersRef.current[device.deviceId];

      if (existing) {
        // Update position and style
        existing.marker.setLngLat([device.longitude, device.latitude]);
        existing.el.className = `device-marker ${device.status}`;
      } else {
        // Create new marker
        const el = document.createElement("div");
        el.className = `device-marker ${device.status}`;

        const popup = new mapboxgl.Popup({ offset: 15 }).setHTML(
          `<div class="popup-name">${device.userName}</div>
           <div class="popup-detail">Distance: ${device.gpsDistance}m</div>
           <div class="popup-detail">Status: ${device.status}</div>
           <div class="popup-detail">RSSI: ${device.rssi} dBm</div>`
        );

        const marker = new mapboxgl.Marker(el)
          .setLngLat([device.longitude, device.latitude])
          .setPopup(popup)
          .addTo(map);

        markersRef.current[device.deviceId] = { marker, el };
      }

      // Update popup content
      const entry = markersRef.current[device.deviceId];
      if (entry) {
        entry.marker.getPopup().setHTML(
          `<div class="popup-name">${device.userName}</div>
           <div class="popup-detail">Distance: ${device.gpsDistance}m</div>
           <div class="popup-detail">Status: ${device.status}</div>
           <div class="popup-detail">RSSI: ${device.rssi} dBm</div>`
        );
      }
    });

    // Remove stale markers
    Object.keys(markersRef.current).forEach((id) => {
      if (!activeIds.has(id)) {
        markersRef.current[id].marker.remove();
        delete markersRef.current[id];
      }
    });
  }, [devices]);

  useEffect(() => {
    updateMarkers();
  }, [updateMarkers]);

  return (
    <div className="map-container">
      <div ref={mapContainer} style={{ width: "100%", height: "100%" }} />

      {/* Radar overlay */}
      <div className="radar-overlay">
        <div className="title">◉ SMART CAMPUS RADAR</div>
        <div className="coords">
          {serverLocation
            ? `${serverLocation.latitude.toFixed(5)}°N ${serverLocation.longitude.toFixed(5)}°E`
            : "Loading..."}
        </div>
      </div>

      {/* Welcome toast */}
      {welcomeDevice && (
        <div className="welcome-toast">
          🎉 Chào mừng{" "}
          <span className="toast-name">{welcomeDevice.userName}</span> đã đến!
        </div>
      )}
    </div>
  );
}

/**
 * Create a GeoJSON circle polygon (approximation)
 */
function createCircleGeoJSON(lat, lng, radiusMeters, points = 64) {
  const coords = [];
  const degPerMeterLat = 1 / 111320;
  const degPerMeterLng = 1 / (111320 * Math.cos((lat * Math.PI) / 180));

  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    coords.push([
      lng + radiusMeters * Math.cos(angle) * degPerMeterLng,
      lat + radiusMeters * Math.sin(angle) * degPerMeterLat,
    ]);
  }

  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [coords] },
  };
}
