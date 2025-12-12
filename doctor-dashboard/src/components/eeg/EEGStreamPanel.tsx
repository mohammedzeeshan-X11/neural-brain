import React from 'react';
import type { EEGPacket } from '../../types';
import styles from './EEGStreamPanel.module.css';

interface EEGStreamPanelProps {
  packet: EEGPacket | null;
  connected: boolean;
}

export const EEGStreamPanel: React.FC<EEGStreamPanelProps> = ({ packet, connected }) => {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Real-time EEG Stream</h3>
        <span className={`${styles.status} ${connected ? styles.connected : styles.disconnected}`}>
          {connected ? '● Live' : '○ Offline'}
        </span>
      </div>

      {packet ? (
        <div className={styles.content}>
          <div className={styles.chartArea}>
            {/* TODO: Integrate a chart library like Recharts or Chart.js for real EEG visualization */}
            <div className={styles.waveform}>
              {packet.channels.slice(0, 4).map((channel, idx) => (
                <div key={channel} className={styles.channelRow}>
                  <span className={styles.channelLabel}>{channel}</span>
                  <div className={styles.channelWave}>
                    <svg viewBox="0 0 200 40" className={styles.waveSvg}>
                      <path
                        d={generateWavePath(packet.samples[idx] || [])}
                        fill="none"
                        stroke={getChannelColor(idx)}
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.meta}>
            <span>Sampling: {packet.samplingRateHz} Hz</span>
            <span>Channels: {packet.channels.length}</span>
            <span>Time: {new Date(packet.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>
      ) : (
        <div className={styles.placeholder}>
          <div className={styles.placeholderIcon}>📡</div>
          <p className={styles.placeholderText}>No EEG data yet</p>
          <p className={styles.placeholderSubtext}>
            Waiting for connection to EEG stream service...
          </p>
        </div>
      )}
    </div>
  );
};

function generateWavePath(samples: number[]): string {
  if (!samples.length) {
    // Generate a demo sine wave
    const points: string[] = [];
    for (let i = 0; i < 200; i++) {
      const y = 20 + Math.sin(i * 0.1 + Math.random() * 0.5) * 15;
      points.push(`${i === 0 ? 'M' : 'L'}${i},${y}`);
    }
    return points.join(' ');
  }

  const step = 200 / samples.length;
  const points = samples.map((val, i) => {
    const x = i * step;
    const y = 20 + (val / 100) * 15;
    return `${i === 0 ? 'M' : 'L'}${x},${y.toFixed(1)}`;
  });
  return points.join(' ');
}

function getChannelColor(index: number): string {
  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
  return colors[index % colors.length];
}
