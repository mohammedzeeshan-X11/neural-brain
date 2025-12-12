import React from 'react';
import type { EEGStudy } from '../../types';
import styles from './EEGStudiesTable.module.css';

interface EEGStudiesTableProps {
  studies: EEGStudy[];
  loading: boolean;
  error?: string;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getRiskColor = (risk: number): string => {
  if (risk < 0.3) return '#10b981';
  if (risk < 0.6) return '#f59e0b';
  if (risk < 0.8) return '#f97316';
  return '#dc2626';
};

export const EEGStudiesTable: React.FC<EEGStudiesTableProps> = ({ studies, loading, error }) => {
  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <span className={styles.spinner}>⏳</span>
          Loading studies...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <span>⚠️</span> {error}
        </div>
      </div>
    );
  }

  if (!studies.length) {
    return (
      <div className={styles.container}>
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>📋</span>
          <p>No EEG studies yet</p>
          <span className={styles.emptySubtext}>Studies will appear when EEG monitoring begins</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Start Time</th>
              <th>End Time</th>
              <th>Max Risk</th>
              <th>Alerts</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {studies.map((study) => {
              const isActive = !study.endTime;
              return (
                <tr key={study.id} className={isActive ? styles.activeRow : ''}>
                  <td>{formatDate(study.startTime)}</td>
                  <td>{study.endTime ? formatDate(study.endTime) : '—'}</td>
                  <td>
                    <span
                      className={styles.riskBadge}
                      style={{
                        color: getRiskColor(study.maxRisk),
                        background: `${getRiskColor(study.maxRisk)}15`,
                      }}
                    >
                      {(study.maxRisk * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td>
                    <span
                      className={styles.alertBadge}
                      style={{
                        background: study.alertCount > 0 ? '#fef2f2' : '#f3f4f6',
                        color: study.alertCount > 0 ? '#dc2626' : '#6b7280',
                      }}
                    >
                      {study.alertCount}
                    </span>
                  </td>
                  <td>
                    {isActive ? (
                      <span className={styles.statusActive}>
                        <span className={styles.liveDot}></span>
                        Active
                      </span>
                    ) : (
                      <span className={styles.statusCompleted}>Completed</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
