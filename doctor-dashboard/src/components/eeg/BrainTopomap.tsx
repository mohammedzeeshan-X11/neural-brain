import React, { useRef, useEffect, useState } from 'react';
import type { BrainActivationMap, ChannelData, BrainRegion } from '../../types';
import styles from './BrainTopomap.module.css';

interface BrainTopomapProps {
  activationMap: BrainActivationMap;
  width?: number;
  height?: number;
  onChannelHover?: (channel: ChannelData | null) => void;
  onRegionClick?: (region: BrainRegion) => void;
}

export const BrainTopomap: React.FC<BrainTopomapProps> = ({
  activationMap,
  width = 400,
  height = 450,
  onChannelHover,
  onRegionClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredChannel, setHoveredChannel] = useState<ChannelData | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Interpolate values for smooth heatmap
  const interpolateColor = (value: number): string => {
    // Blue (low) -> Green -> Yellow -> Red (high)
    const colors = [
      { pos: 0, r: 26, g: 95, b: 180 },
      { pos: 0.25, r: 34, g: 139, b: 34 },
      { pos: 0.5, r: 255, g: 255, b: 0 },
      { pos: 0.75, r: 255, g: 165, b: 0 },
      { pos: 1, r: 220, g: 20, b: 60 },
    ];

    let lower = colors[0];
    let upper = colors[colors.length - 1];

    for (let i = 0; i < colors.length - 1; i++) {
      if (value >= colors[i].pos && value <= colors[i + 1].pos) {
        lower = colors[i];
        upper = colors[i + 1];
        break;
      }
    }

    const range = upper.pos - lower.pos;
    const t = range === 0 ? 0 : (value - lower.pos) / range;

    const r = Math.round(lower.r + (upper.r - lower.r) * t);
    const g = Math.round(lower.g + (upper.g - lower.g) * t);
    const b = Math.round(lower.b + (upper.b - lower.b) * t);

    return `rgb(${r}, ${g}, ${b})`;
  };

  // Draw the topomap
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d')!;
    const headCenterX = width / 2;
    const headCenterY = height / 2 + 10;
    const headRadius = Math.min(width, height) * 0.42;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw background gradient for brain
    const gradient = ctx.createRadialGradient(
      headCenterX, headCenterY, 0,
      headCenterX, headCenterY, headRadius
    );
    gradient.addColorStop(0, 'rgba(30, 41, 59, 0.8)');
    gradient.addColorStop(1, 'rgba(15, 23, 42, 0.9)');

    // Draw head outline
    ctx.beginPath();
    ctx.arc(headCenterX, headCenterY, headRadius, 0, 2 * Math.PI);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = '#4da6ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw nose indicator
    ctx.beginPath();
    ctx.moveTo(headCenterX - 15, headCenterY - headRadius + 5);
    ctx.lineTo(headCenterX, headCenterY - headRadius - 20);
    ctx.lineTo(headCenterX + 15, headCenterY - headRadius + 5);
    ctx.strokeStyle = '#4da6ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw ear indicators
    ctx.beginPath();
    ctx.ellipse(headCenterX - headRadius - 5, headCenterY, 8, 20, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = '#4da6ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(headCenterX + headRadius + 5, headCenterY, 8, 20, 0, 0, 2 * Math.PI);
    ctx.stroke();

    // Create interpolated heatmap
    const channels = activationMap.channels;
    
    // Draw activation blobs for each channel
    channels.forEach((channel) => {
      const x = headCenterX + (channel.position.x - 0.5) * headRadius * 2 * 0.85;
      const y = headCenterY + (channel.position.y - 0.5) * headRadius * 2 * 0.85;
      
      const blobRadius = 25 + channel.normalizedValue * 20;
      const blobGradient = ctx.createRadialGradient(x, y, 0, x, y, blobRadius);
      const color = interpolateColor(channel.normalizedValue);
      
      blobGradient.addColorStop(0, color);
      blobGradient.addColorStop(0.7, color.replace('rgb', 'rgba').replace(')', ', 0.4)'));
      blobGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.beginPath();
      ctx.arc(x, y, blobRadius, 0, 2 * Math.PI);
      ctx.fillStyle = blobGradient;
      ctx.fill();
    });

    // Draw channel markers
    channels.forEach((channel) => {
      const x = headCenterX + (channel.position.x - 0.5) * headRadius * 2 * 0.85;
      const y = headCenterY + (channel.position.y - 0.5) * headRadius * 2 * 0.85;

      // Channel dot
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Channel label
      ctx.font = '10px SF Mono, Monaco, monospace';
      ctx.fillStyle = '#e5e7eb';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(channel.name, x, y + 10);
    });

    // Draw center cross
    ctx.beginPath();
    ctx.moveTo(headCenterX - 10, headCenterY);
    ctx.lineTo(headCenterX + 10, headCenterY);
    ctx.moveTo(headCenterX, headCenterY - 10);
    ctx.lineTo(headCenterX, headCenterY + 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [activationMap, width, height]);

  // Handle mouse move for tooltips
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const headCenterX = width / 2;
    const headCenterY = height / 2 + 10;
    const headRadius = Math.min(width, height) * 0.42;

    // Find closest channel
    let closest: ChannelData | null = null;
    let closestDist = Infinity;

    activationMap.channels.forEach((channel) => {
      const x = headCenterX + (channel.position.x - 0.5) * headRadius * 2 * 0.85;
      const y = headCenterY + (channel.position.y - 0.5) * headRadius * 2 * 0.85;
      const dist = Math.sqrt((mouseX - x) ** 2 + (mouseY - y) ** 2);

      if (dist < 20 && dist < closestDist) {
        closest = channel;
        closestDist = dist;
      }
    });

    setHoveredChannel(closest);
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    onChannelHover?.(closest);
  };

  const handleMouseLeave = () => {
    setHoveredChannel(null);
    onChannelHover?.(null);
  };

  return (
    <div className={styles.container}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={styles.canvas}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      />

      {hoveredChannel && (
        <div
          className={styles.tooltip}
          style={{
            left: tooltipPos.x + 15,
            top: tooltipPos.y - 10,
          }}
        >
          <div className={styles.tooltipHeader}>{hoveredChannel.name}</div>
          <div className={styles.tooltipRow}>
            <span>Value:</span>
            <span>{hoveredChannel.value.toFixed(2)} μV</span>
          </div>
          <div className={styles.tooltipRow}>
            <span>Intensity:</span>
            <span>{(hoveredChannel.normalizedValue * 100).toFixed(0)}%</span>
          </div>
          <div className={styles.tooltipRow}>
            <span>Position:</span>
            <span>({hoveredChannel.position.x.toFixed(2)}, {hoveredChannel.position.y.toFixed(2)})</span>
          </div>
        </div>
      )}

      <div className={styles.colorScale}>
        <span className={styles.scaleLabel}>Low</span>
        <div className={styles.scaleGradient} />
        <span className={styles.scaleLabel}>High</span>
      </div>

      <div className={styles.regionList}>
        <h4 className={styles.regionTitle}>Brain Regions</h4>
        {activationMap.regions.map((region) => (
          <div
            key={region.id}
            className={styles.regionItem}
            onClick={() => onRegionClick?.(region)}
          >
            <span
              className={styles.regionStatus}
              style={{
                backgroundColor:
                  region.status === 'critical' ? '#ef4444' :
                  region.status === 'high' ? '#f97316' :
                  region.status === 'elevated' ? '#f59e0b' : '#10b981',
              }}
            />
            <div className={styles.regionInfo}>
              <span className={styles.regionName}>{region.name}</span>
              <span className={styles.regionChannels}>
                {region.channels.join(', ')}
              </span>
            </div>
            <span className={styles.regionIntensity}>
              {(region.intensity * 100).toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
