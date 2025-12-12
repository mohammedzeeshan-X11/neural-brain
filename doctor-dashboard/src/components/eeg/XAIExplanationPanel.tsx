import React from 'react';
import type { XAISummary } from '../../types';
import styles from './XAIExplanationPanel.module.css';

interface XAIExplanationPanelProps {
  xai: XAISummary | null;
}

export const XAIExplanationPanel: React.FC<XAIExplanationPanelProps> = ({ xai }) => {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Explainable AI (XAI)</h3>
        <span className={styles.badge}>🧪 Beta</span>
      </div>

      {xai ? (
        <div className={styles.content}>
          <div className={styles.section}>
            <h4 className={styles.sectionTitle}>Frequency Band Powers</h4>
            <div className={styles.barChart}>
              {Object.entries(xai.bandPowers).map(([band, power]) => (
                <div key={band} className={styles.barRow}>
                  <span className={styles.barLabel}>{band}</span>
                  <div className={styles.barTrack}>
                    <div
                      className={styles.barFill}
                      style={{ width: `${Math.min(power * 100, 100)}%` }}
                    />
                  </div>
                  <span className={styles.barValue}>{(power * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.section}>
            <h4 className={styles.sectionTitle}>Brain Region Contributions</h4>
            <div className={styles.barChart}>
              {Object.entries(xai.regionContributions).map(([region, contribution]) => (
                <div key={region} className={styles.barRow}>
                  <span className={styles.barLabel}>{region}</span>
                  <div className={styles.barTrack}>
                    <div
                      className={`${styles.barFill} ${styles.regionFill}`}
                      style={{ width: `${Math.min(contribution * 100, 100)}%` }}
                    />
                  </div>
                  <span className={styles.barValue}>{(contribution * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.placeholder}>
          <div className={styles.placeholderIcon}>🔍</div>
          <p className={styles.placeholderText}>No XAI explanations yet</p>
          <p className={styles.placeholderSubtext}>
            Select an EEG study to view model reasoning and feature importance
          </p>
        </div>
      )}
    </div>
  );
};
