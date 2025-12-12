import React from 'react';
import styles from './SeizureRiskMeter.module.css';

interface SeizureRiskMeterProps {
  currentRisk?: number;
  label?: string;
}

export const SeizureRiskMeter: React.FC<SeizureRiskMeterProps> = ({ currentRisk, label }) => {
  const hasData = currentRisk !== undefined && currentRisk !== null;
  const riskPercentage = hasData ? Math.round(currentRisk * 100) : 0;

  const getRiskLevel = (risk: number): { level: string; color: string } => {
    if (risk < 0.3) return { level: 'Low', color: '#10b981' };
    if (risk < 0.6) return { level: 'Moderate', color: '#f59e0b' };
    if (risk < 0.8) return { level: 'High', color: '#f97316' };
    return { level: 'Critical', color: '#dc2626' };
  };

  const riskInfo = hasData ? getRiskLevel(currentRisk) : { level: 'Unknown', color: '#9ca3af' };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Seizure Risk Meter</h3>
        {label && <span className={styles.label}>{label}</span>}
      </div>

      {hasData ? (
        <div className={styles.content}>
          <div className={styles.gaugeContainer}>
            <div className={styles.gauge}>
              <svg viewBox="0 0 120 120" className={styles.gaugeSvg}>
                {/* Background arc */}
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth="10"
                  strokeDasharray="235.6"
                  strokeDashoffset="58.9"
                  transform="rotate(135 60 60)"
                  strokeLinecap="round"
                />
                {/* Value arc */}
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={riskInfo.color}
                  strokeWidth="10"
                  strokeDasharray="235.6"
                  strokeDashoffset={235.6 - (176.7 * currentRisk) + 58.9}
                  transform="rotate(135 60 60)"
                  strokeLinecap="round"
                  className={styles.gaugeValue}
                />
              </svg>
              <div className={styles.gaugeCenter}>
                <span className={styles.percentValue} style={{ color: riskInfo.color }}>
                  {riskPercentage}%
                </span>
                <span className={styles.riskLevel} style={{ color: riskInfo.color }}>
                  {riskInfo.level}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.legend}>
            <div className={styles.legendItem}>
              <span className={styles.legendDot} style={{ background: '#10b981' }}></span>
              <span>Low (0-30%)</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.legendDot} style={{ background: '#f59e0b' }}></span>
              <span>Moderate (30-60%)</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.legendDot} style={{ background: '#f97316' }}></span>
              <span>High (60-80%)</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.legendDot} style={{ background: '#dc2626' }}></span>
              <span>Critical (80-100%)</span>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.placeholder}>
          <div className={styles.placeholderIcon}>📊</div>
          <p className={styles.placeholderText}>No predictions yet</p>
          <p className={styles.placeholderSubtext}>
            Risk assessment will appear when EEG analysis begins
          </p>
        </div>
      )}
    </div>
  );
};
