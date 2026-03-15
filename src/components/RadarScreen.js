/**
 * RadarScreen Component
 * ---------------------
 * Military-style radar display showing devices within detection range.
 * Displays devices as green dots positioned by angle and distance from server.
 */

import React, { useEffect, useRef, useState } from 'react';

// Calculate bearing (azimuth) from point1 to point2
function calculateBearing(lat1, lon1, lat2, lon2) {
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const y = Math.sin(dLon) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLon);
  const bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360; // Normalize to 0-360
}

export default function RadarScreen({ serverLocation, devices }) {
  const canvasRef = useRef(null);
  const [sweepAngle, setSweepAngle] = useState(0);
  const MAX_RANGE = 50; // meters

  // Filter devices within range
  const devicesInRange = devices ? devices.filter(d => d.gpsDistance <= MAX_RANGE) : [];

  // Animate radar sweep
  useEffect(() => {
    const interval = setInterval(() => {
      setSweepAngle(prev => (prev + 2) % 360);
    }, 50); // Rotate 2 degrees every 50ms
    return () => clearInterval(interval);
  }, []);

  // Draw radar
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) * 0.4;

    // Clear canvas with dark background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Draw grid pattern
    ctx.strokeStyle = '#00ff8811';
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw concentric circles (10m, 20m, 30m, 40m, 50m)
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 10;
    for (let i = 1; i <= 5; i++) {
      const radius = (maxRadius / 5) * i;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.stroke();

      // Draw range labels
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#00ff88';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`${i * 10}m`, centerX + 5, centerY - radius + 15);
      ctx.shadowBlur = 10;
    }
    ctx.shadowBlur = 0;

    // Draw crosshairs
    ctx.strokeStyle = '#00ff8833';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, height);
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // Draw angle markers (N, E, S, W)
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('N', centerX - 8, 30);
    ctx.fillText('E', width - 30, centerY + 5);
    ctx.fillText('S', centerX - 8, height - 15);
    ctx.fillText('W', 15, centerY + 5);

    // Draw degree markers
    ctx.fillStyle = '#00ff8866';
    ctx.font = '11px monospace';
    for (let angle = 0; angle < 360; angle += 30) {
      const rad = (angle - 90) * Math.PI / 180;
      const x = centerX + Math.cos(rad) * (maxRadius + 20);
      const y = centerY + Math.sin(rad) * (maxRadius + 20);
      ctx.fillText(`${angle}°`, x - 12, y + 4);
    }

    // Draw sweep line with gradient
    const sweepRad = (sweepAngle - 90) * Math.PI / 180;
    const gradient = ctx.createLinearGradient(
      centerX, centerY,
      centerX + Math.cos(sweepRad) * maxRadius,
      centerY + Math.sin(sweepRad) * maxRadius
    );
    gradient.addColorStop(0, '#00ff8800');
    gradient.addColorStop(0.7, '#00ff8844');
    gradient.addColorStop(1, '#00ff88');

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + Math.cos(sweepRad) * maxRadius,
      centerY + Math.sin(sweepRad) * maxRadius
    );
    ctx.stroke();

    // Draw sweep arc trail
    ctx.strokeStyle = '#00ff8822';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, maxRadius, 
      (sweepAngle - 90 - 45) * Math.PI / 180,
      (sweepAngle - 90) * Math.PI / 180
    );
    ctx.stroke();

    // Draw center dot (server position)
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 12, 0, 2 * Math.PI);
    ctx.stroke();

    // Draw devices as dots
    if (serverLocation && devicesInRange.length > 0) {
      // Draw detection count
      ctx.fillStyle = '#00ff88';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`TARGETS: ${devicesInRange.length}`, centerX - 80, 30);
      ctx.fillStyle = '#00ff8866';
      ctx.font = '12px monospace';
      ctx.fillText(`RANGE: ${MAX_RANGE}m`, centerX - 80, 50);

      devicesInRange.forEach(device => {
        const distance = device.gpsDistance;

        // Calculate bearing from server to device
        const bearing = calculateBearing(
          serverLocation.latitude,
          serverLocation.longitude,
          device.latitude,
          device.longitude
        );

        // Convert to canvas coordinates
        const radius = (distance / MAX_RANGE) * maxRadius;
        const angle = (bearing - 90) * Math.PI / 180;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;

        // Color based on status
        let color = '#00ff88'; // default green
        if (device.status === 'arrived') color = '#ffff00'; // yellow
        else if (device.status === 'welcomed') color = '#0088ff'; // blue
        else if (device.status === 'moving' || device.status === 'detected') color = '#ff4444'; // red

        // Draw pulsing dot
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw device label
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px monospace';
        ctx.fillText(device.userName.substring(0, 15), x + 10, y - 5);
        ctx.fillStyle = '#00ff8888';
        ctx.fillText(`${distance.toFixed(1)}m`, x + 10, y + 8);
      });
    }

    // Draw border
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, width, height);

    // Draw corner icons
    // Top-left: Warning triangle
    ctx.strokeStyle = '#ffff00';
    ctx.fillStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 80);
    ctx.lineTo(20, 110);
    ctx.lineTo(60, 110);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('!', 36, 105);

    // Top-right: Globe icon
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width - 40, 60, 30, 0, 2 * Math.PI);
    ctx.stroke();
    // Meridians
    ctx.beginPath();
    ctx.ellipse(width - 40, 60, 15, 30, 0, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(width - 40, 60, 30, 15, 0, 0, 2 * Math.PI);
    ctx.stroke();
    // Equator
    ctx.beginPath();
    ctx.moveTo(width - 70, 60);
    ctx.lineTo(width - 10, 60);
    ctx.stroke();

    // Bottom-left: Biohazard symbol
    ctx.strokeStyle = '#00ff88';
    ctx.fillStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(60, height - 60, 25, 0, 2 * Math.PI);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const angle = (i * 120 - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.arc(
        60 + Math.cos(angle) * 15,
        height - 60 + Math.sin(angle) * 15,
        8, 0, 2 * Math.PI
      );
      ctx.fill();
    }

    // Bottom-right: Radiation symbol
    ctx.strokeStyle = '#00ff88';
    ctx.fillStyle = '#00ff88';
    ctx.lineWidth = 2;
    const radX = width - 60;
    const radY = height - 60;
    ctx.beginPath();
    ctx.arc(radX, radY, 8, 0, 2 * Math.PI);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const angle = (i * 120 - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.arc(radX, radY, 20, angle - 0.3, angle + 0.3);
      ctx.lineTo(radX, radY);
      ctx.closePath();
      ctx.fill();
    }

  }, [sweepAngle, serverLocation, devicesInRange]);

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={800}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
      }}
    />
  );
}
