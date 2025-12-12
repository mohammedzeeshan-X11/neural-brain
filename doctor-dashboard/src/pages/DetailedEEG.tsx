import React, { useState, useEffect } from 'react';
import { BrainTopomap, EEGFrequencyChart } from '../components';
import { fetchBrainActivationMap } from '../api/eegAnalysis';
import type { BrainActivationMap, FrequencyBandPower, ChannelData } from '../types';
import styles from './DetailedEEG.module.css';

const DEFAULT_STUDY_ID = 'demo-study-1';

export const DetailedEEG: React.FC = () => {
  const [activationMap, setActivationMap] = useState<BrainActivationMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChannel, setSelectedChannel] = useState<ChannelData | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchBrainActivationMap(DEFAULT_STUDY_ID);
        setActivationMap(data);
      } catch (err) {
        console.error('Failed to load brain activation data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleChannelHover = (channel: ChannelData | null) => {
    setSelectedChannel(channel);
  };

  // Calculate frequency power from activation map
  const frequencyPower: FrequencyBandPower[] | null = activationMap ? [
    { band: 'delta' as const, frequency: { min: 0.5, max: 4 }, power: activationMap.channels.reduce((sum, ch) => sum + ch.value * 0.25, 0) / activationMap.channels.length, normalizedPower: 0.25 },
    { band: 'theta' as const, frequency: { min: 4, max: 8 }, power: activationMap.channels.reduce((sum, ch) => sum + ch.value * 0.35, 0) / activationMap.channels.length, normalizedPower: 0.35 },
    { band: 'alpha' as const, frequency: { min: 8, max: 12 }, power: activationMap.channels.reduce((sum, ch) => sum + ch.value * 0.6, 0) / activationMap.channels.length, normalizedPower: 0.6 },
    { band: 'beta' as const, frequency: { min: 12, max: 30 }, power: activationMap.channels.reduce((sum, ch) => sum + ch.value * 0.4, 0) / activationMap.channels.length, normalizedPower: 0.4 },
    { band: 'gamma' as const, frequency: { min: 30, max: 100 }, power: activationMap.channels.reduce((sum, ch) => sum + ch.value * 0.2, 0) / activationMap.channels.length, normalizedPower: 0.2 },
  ] : null;

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <span>Loading brain activation data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Brain Visualization */}
      <div className={styles.mainSection}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Brain Activity Topographic Map</h2>
          <p className={styles.cardSubtitle}>
            10-20 International Electrode System • Real-time interpolated heatmap
          </p>
          
          <div className={styles.topomapContainer}>
            {activationMap ? (
              <BrainTopomap 
                activationMap={activationMap} 
                width={500} 
                height={500}
                onChannelHover={handleChannelHover}
              />
            ) : (
              <div className={styles.noData}>No activation data available</div>
            )}
          </div>

          {selectedChannel && (
            <div className={styles.channelInfo}>
              <h4>Selected: {selectedChannel.name}</h4>
              <p>Activity: {(selectedChannel.value * 100).toFixed(1)}%</p>
              {selectedChannel.position && (
                <p>Position: ({selectedChannel.position.x.toFixed(2)}, {selectedChannel.position.y.toFixed(2)})</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Side Panel */}
      <div className={styles.sidePanel}>
        {/* Frequency Analysis */}
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Frequency Band Power</h3>
          {frequencyPower ? (
            <EEGFrequencyChart data={frequencyPower} />
          ) : (
            <div className={styles.noData}>No frequency data</div>
          )}
        </div>

        {/* Region Activity List */}
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Channel Activity</h3>
          <div className={styles.channelList}>
            {activationMap?.channels
              .sort((a, b) => b.value - a.value)
              .slice(0, 10)
              .map((channel) => (
                <div 
                  key={channel.name} 
                  className={`${styles.channelItem} ${selectedChannel?.name === channel.name ? styles.selected : ''}`}
                  onMouseEnter={() => setSelectedChannel(channel)}
                  onMouseLeave={() => setSelectedChannel(null)}
                >
                  <span className={styles.channelName}>{channel.name}</span>
                  <div className={styles.activityBar}>
                    <div 
                      className={styles.activityFill}
                      style={{ 
                        width: `${channel.value * 100}%`,
                        backgroundColor: getActivityColor(channel.value)
                      }}
                    />
                  </div>
                  <span className={styles.activityValue}>
                    {(channel.value * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* Brain Regions Summary */}
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Region Summary</h3>
          <div className={styles.regionSummary}>
            {activationMap?.regions.map((region) => (
              <div key={region.name} className={styles.regionItem}>
                <div className={styles.regionHeader}>
                  <span>{region.name}</span>
                  <span 
                    className={styles.regionBadge}
                    style={{ backgroundColor: getActivityColor(region.averageActivity ?? region.intensity) }}
                  >
                    {region.dominantFrequency ?? 'N/A'}
                  </span>
                </div>
                <div className={styles.regionBar}>
                  <div 
                    className={styles.regionFill}
                    style={{ 
                      width: `${(region.averageActivity ?? region.intensity) * 100}%`,
                      backgroundColor: getActivityColor(region.averageActivity ?? region.intensity)
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Timestamp */}
      {activationMap && (
        <div className={styles.timestamp}>
          Data captured: {new Date(activationMap.timestamp).toLocaleString()}
        </div>
      )}
    </div>
  );
};

function getActivityColor(value: number): string {
  if (value < 0.3) return '#10b981';
  if (value < 0.6) return '#f59e0b';
  if (value < 0.8) return '#f97316';
  return '#ef4444';
}
