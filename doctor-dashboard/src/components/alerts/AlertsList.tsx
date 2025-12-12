import React from 'react';
import type { Alert } from '../../types';
import styles from './AlertsList.module.css';

interface AlertsListProps {
  alerts: Alert[];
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

export const AlertsList: React.FC<AlertsListProps> = ({ alerts, loading, error }) => {
  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <span className={styles.spinner}>⏳</span>
          Loading alerts...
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

  if (!alerts.length) {
    return (
      <div className={styles.container}>
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>✅</span>
          <p>No alerts at this time</p>
          <span className={styles.emptySubtext}>All systems operating normally</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.list}>
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`${styles.alertItem} ${styles[alert.severity]} ${alert.resolved ? styles.resolved : ''}`}
          >
            <div className={styles.alertHeader}>
              <span className={styles.severityBadge}>{alert.severity.toUpperCase()}</span>
              <span className={styles.timestamp}>{formatDate(alert.createdAt)}</span>
            </div>
            <p className={styles.message}>{alert.message}</p>
            <div className={styles.meta}>
              <span className={styles.patientId}>Patient: {alert.patientId}</span>
              {alert.resolved && <span className={styles.resolvedBadge}>Resolved</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
