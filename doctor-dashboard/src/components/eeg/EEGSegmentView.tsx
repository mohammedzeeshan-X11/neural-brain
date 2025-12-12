import React from 'react';
import type { EEGSegment } from '../../types';
import styles from './EEGSegmentView.module.css';

interface EEGSegmentViewProps {
  segments: EEGSegment[];
  selectedSegment?: string;
  onSelectSegment?: (segmentId: string) => void;
}

export const EEGSegmentView: React.FC<EEGSegmentViewProps> = ({
  segments,
  selectedSegment,
  onSelectSegment,
}) => {
  const getRiskColor = (risk: number): string => {
    if (risk < 0.3) return '#10b981';
    if (risk < 0.5) return '#84cc16';
    if (risk < 0.7) return '#f59e0b';
    if (risk < 0.85) return '#f97316';
    return '#ef4444';
  };

  const getRiskLabel = (risk: number): string => {
    if (risk < 0.3) return 'Normal';
    if (risk < 0.5) return 'Low';
    if (risk < 0.7) return 'Moderate';
    if (risk < 0.85) return 'High';
    return 'Critical';
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h4 className={styles.title}>Segment Analysis</h4>
        <span className={styles.subtitle}>
          {segments.length} segments analyzed
        </span>
      </div>

      <div className={styles.timeline}>
        {segments.map((segment) => (
          <div
            key={segment.id}
            className={`${styles.segment} ${selectedSegment === segment.id ? styles.selected : ''}`}
            style={{
              backgroundColor: getRiskColor(segment.risk),
              opacity: selectedSegment && selectedSegment !== segment.id ? 0.5 : 1,
            }}
            onClick={() => onSelectSegment?.(segment.id)}
            title={`${segment.startTime}s - ${segment.endTime}s: ${getRiskLabel(segment.risk)} (${(segment.risk * 100).toFixed(0)}%)`}
          />
        ))}
      </div>

      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: '#10b981' }} />
          <span>Normal</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: '#84cc16' }} />
          <span>Low</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: '#f59e0b' }} />
          <span>Moderate</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: '#f97316' }} />
          <span>High</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendDot} style={{ backgroundColor: '#ef4444' }} />
          <span>Critical</span>
        </div>
      </div>

      {selectedSegment && (
        <div className={styles.details}>
          {(() => {
            const seg = segments.find(s => s.id === selectedSegment);
            if (!seg) return null;
            return (
              <>
                <div className={styles.detailHeader}>
                  <span className={styles.detailLabel}>Segment Details</span>
                  <span
                    className={styles.riskBadge}
                    style={{ backgroundColor: getRiskColor(seg.risk) }}
                  >
                    {getRiskLabel(seg.risk)}
                  </span>
                </div>
                <div className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailName}>Time Range</span>
                    <span className={styles.detailValue}>
                      {seg.startTime}s - {seg.endTime}s
                    </span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailName}>Risk Score</span>
                    <span className={styles.detailValue}>
                      {(seg.risk * 100).toFixed(1)}%
                    </span>
                  </div>
                  {Object.entries(seg.features).map(([key, value]) => (
                    <div key={key} className={styles.detailItem}>
                      <span className={styles.detailName}>
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <span className={styles.detailValue}>
                        {typeof value === 'number' ? value.toFixed(2) : value}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};
