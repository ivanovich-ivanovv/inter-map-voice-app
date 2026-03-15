/**
 * CommunityMap Component
 * ----------------------
 * Friendly community-style map showing nearby people within detection range.
 * Modern, colorful design suitable for campus community apps.
 */

import React, { useEffect, useRef, useState } from 'react';

// Calculate bearing (azimuth) from point1 to point2
function calculateBearing(lat1, lon1, lat2, lon2) {
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const y = Math.sin(dLon) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLon);
  const bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360;
}

function normalizeDistance(value) {
  return Number.isFinite(value) ? value : null;
}

function getDisplayRange(devices) {
  const distances = devices
    .map((device) => normalizeDistance(device.gpsDistance))
    .filter((distance) => distance != null && distance >= 0);

  if (distances.length === 0) return 50;

  const farthestDistance = Math.max(...distances);
  const paddedDistance = Math.max(50, farthestDistance * 1.15);
  return Math.ceil(paddedDistance / 10) * 10;
}

export default function CommunityMap({ serverLocation, devices }) {
  const canvasRef = useRef(null);
  const [animationPhase, setAnimationPhase] = useState(0);
  const visibleDevices = Array.isArray(devices)
    ? devices.filter(
        (device) =>
          Number.isFinite(device?.latitude) &&
          Number.isFinite(device?.longitude) &&
          normalizeDistance(device?.gpsDistance) != null
      )
    : [];
  const displayRange = getDisplayRange(visibleDevices);

  // Gentle animation
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimationPhase(prev => (prev + 0.02) % (Math.PI * 2));
    }, 50);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) * 0.4;

    // Clear with gradient background
    const bgGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxRadius * 2);
    bgGradient.addColorStop(0, '#f0f4ff');
    bgGradient.addColorStop(1, '#e6f2ff');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    const ringCount = 5;
    const ringStep = displayRange / ringCount;

    // Draw soft concentric circles based on current farthest tracked device
    for (let i = 1; i <= 5; i++) {
      const radius = (maxRadius / ringCount) * i;
      
      // Outer glow
      ctx.strokeStyle = i === ringCount ? '#a0aec0' : '#cbd5e0';
      ctx.lineWidth = i === 5 ? 3 : 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.stroke();

      // Labels with background
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.1)';
      ctx.shadowBlur = 4;
      const labelText = `${Math.round(ringStep * i)}m`;
      const labelWidth = ctx.measureText(labelText).width;
      ctx.fillRect(centerX + 8, centerY - radius - 22, labelWidth + 12, 20);
      ctx.shadowBlur = 0;
      
      ctx.fillStyle = i === 5 ? '#4a5568' : '#718096';
      ctx.font = 'bold 13px -apple-system, sans-serif';
      ctx.fillText(labelText, centerX + 14, centerY - radius - 8);
    }

    // Draw cardinal directions with icons
    const directions = [
      { label: 'N', angle: 0, emoji: '⬆️' },
      { label: 'E', angle: 90, emoji: '➡️' },
      { label: 'S', angle: 180, emoji: '⬇️' },
      { label: 'W', angle: 270, emoji: '⬅️' }
    ];

    directions.forEach(({ label, angle, emoji }) => {
      const rad = (angle - 90) * Math.PI / 180;
      const x = centerX + Math.cos(rad) * (maxRadius + 40);
      const y = centerY + Math.sin(rad) * (maxRadius + 40);
      
      // Background circle
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Emoji
      ctx.font = '20px sans-serif';
      ctx.fillText(emoji, x - 10, y + 8);
    });

    // Draw center point (you are here)
    const pulse = Math.sin(animationPhase) * 0.3 + 1;
    
    // Outer pulse
    ctx.fillStyle = `rgba(102, 126, 234, ${0.1 * pulse})`;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 35 * pulse, 0, 2 * Math.PI);
    ctx.fill();
    
    // Main circle
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 20);
    gradient.addColorStop(0, '#667eea');
    gradient.addColorStop(1, '#764ba2');
    ctx.fillStyle = gradient;
    ctx.shadowColor = 'rgba(102, 126, 234, 0.5)';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // Center icon
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('📍', centerX - 9, centerY + 7);

    // Draw title
    ctx.fillStyle = '#4a5568';
    ctx.font = 'bold 24px -apple-system, sans-serif';
    ctx.fillText('Nearby People', 40, 45);
    
    if (visibleDevices.length > 0) {
      ctx.fillStyle = '#667eea';
      ctx.font = '600 16px -apple-system, sans-serif';
      ctx.fillText(`${visibleDevices.length} ${visibleDevices.length === 1 ? 'person' : 'people'} tracked`, 40, 70);
    }

    // Draw subtitle
    ctx.fillStyle = '#a0aec0';
    ctx.font = '14px -apple-system, sans-serif';
    ctx.fillText(`Map range: ${displayRange}m`, 40, 92);

    // Draw devices as friendly avatars
    if (serverLocation && visibleDevices.length > 0) {
      visibleDevices.forEach((device, index) => {
        const distance = device.gpsDistance;
        const bearing = calculateBearing(
          serverLocation.latitude,
          serverLocation.longitude,
          device.latitude,
          device.longitude
        );

        const radius = Math.min((distance / displayRange) * maxRadius, maxRadius);
        const angle = (bearing - 90) * Math.PI / 180;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;

        // Avatar colors based on status
        let color1, color2, emoji;
        if (device.status === 'welcomed') {
          color1 = '#48bb78'; // green
          color2 = '#38a169';
          emoji = '✓';
        } else if (device.status === 'arrived') {
          color1 = '#ed8936'; // orange
          color2 = '#dd6b20';
          emoji = '👋';
        } else {
          color1 = '#667eea'; // purple
          color2 = '#764ba2';
          emoji = '👤';
        }

        // Gentle pulse
        const devicePulse = Math.sin(animationPhase + index) * 0.15 + 1;

        // Outer glow
        ctx.fillStyle = `${color1}33`;
        ctx.beginPath();
        ctx.arc(x, y, 28 * devicePulse, 0, 2 * Math.PI);
        ctx.fill();

        // Avatar circle with gradient
        const avatarGradient = ctx.createRadialGradient(x, y - 5, 0, x, y, 24);
        avatarGradient.addColorStop(0, color1);
        avatarGradient.addColorStop(1, color2);
        ctx.fillStyle = avatarGradient;
        ctx.shadowColor = `${color1}66`;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;

        // White border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, 2 * Math.PI);
        ctx.stroke();

        // Emoji/Icon
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(emoji, x - 8, y + 7);

        // Name label with background
        const nameText = device.userName.substring(0, 20);
        const nameWidth = ctx.measureText(nameText).width;
        
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0,0,0,0.1)';
        ctx.shadowBlur = 8;
        ctx.fillRect(x - nameWidth/2 - 8, y + 32, nameWidth + 16, 24);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#2d3748';
        ctx.font = '600 13px -apple-system, sans-serif';
        ctx.fillText(nameText, x - nameWidth/2, y + 48);

        // Distance badge
        const distText = `${distance.toFixed(0)}m`;
        const distWidth = ctx.measureText(distText).width;
        
        ctx.fillStyle = color1;
        ctx.beginPath();
        ctx.roundRect = function(x, y, w, h, r) {
          this.moveTo(x + r, y);
          this.lineTo(x + w - r, y);
          this.quadraticCurveTo(x + w, y, x + w, y + r);
          this.lineTo(x + w, y + h - r);
          this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          this.lineTo(x + r, y + h);
          this.quadraticCurveTo(x, y + h, x, y + h - r);
          this.lineTo(x, y + r);
          this.quadraticCurveTo(x, y, x + r, y);
        };
        ctx.beginPath();
        ctx.arc(x, y + 62, 12, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px -apple-system, sans-serif';
        ctx.fillText(distText, x - distWidth/2, y + 66);
      });
    }

    // Draw info footer
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.shadowColor = 'rgba(0,0,0,0.1)';
    ctx.shadowBlur = 10;
    ctx.fillRect(20, height - 80, width - 40, 60);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#4a5568';
    ctx.font = 'bold 14px -apple-system, sans-serif';
    ctx.fillText('Legend:', 35, height - 55);

    const statusIcons = [
      { emoji: '👤', text: 'Moving', x: 120 },
      { emoji: '👋', text: 'Arrived', x: 240 },
      { emoji: '✓', text: 'Welcomed', x: 360 }
    ];

    statusIcons.forEach(({ emoji, text, x }) => {
      ctx.font = '16px sans-serif';
      ctx.fillText(emoji, x, height - 50);
      ctx.font = '13px -apple-system, sans-serif';
      ctx.fillStyle = '#718096';
      ctx.fillText(text, x + 25, height - 48);
      ctx.fillStyle = '#4a5568';
    });

  }, [animationPhase, serverLocation, visibleDevices, displayRange]);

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
