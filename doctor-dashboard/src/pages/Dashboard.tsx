import React, { useEffect, useState } from 'react';
import { fetchAlerts, fetchEEGStudies } from '../api';
import { StatCard } from '../components/cards';
import { AlertsList } from '../components/alerts';
import {
  EEGStreamPanel,
  SeizureRiskMeter,
  XAIExplanationPanel,
  EEGStudiesTable,
} from '../components/eeg';
import type { Alert, EEGStudy, EEGPacket, PredictionUpdate, XAISummary, AuthState } from '../types';
import styles from './Dashboard.module.css';

const DEFAULT_PATIENT_ID = 'demo-patient-1';

interface DashboardProps {
  auth: AuthState;
}

export const Dashboard: React.FC<DashboardProps> = ({ auth }) => {
  // API data
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [studies, setStudies] = useState<EEGStudy[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [studiesLoading, setStudiesLoading] = useState(true);
  const [alertsError, setAlertsError] = useState<string>();
  const [studiesError, setStudiesError] = useState<string>();

  // Real-time data
  const [eegPacket, setEegPacket] = useState<EEGPacket | null>(null);
  const [prediction, setPrediction] = useState<PredictionUpdate | null>(null);
  const [xai, setXai] = useState<XAISummary | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  // Load alerts
  useEffect(() => {
    const load = async () => {
      setAlertsLoading(true);
      setAlertsError(undefined);
      try {
        const data = await fetchAlerts();
        setAlerts(data);
      } catch (err) {
        setAlertsError('Failed to load alerts');
        console.error(err);
      } finally {
        setAlertsLoading(false);
      }
    };
    load();
  }, []);

  // Load EEG studies
  useEffect(() => {
    const load = async () => {
      setStudiesLoading(true);
      setStudiesError(undefined);
      try {
        const data = await fetchEEGStudies(DEFAULT_PATIENT_ID);
        setStudies(data);
      } catch (err) {
        setStudiesError('Failed to load EEG studies');
        console.error(err);
      } finally {
        setStudiesLoading(false);
      }
    };
    load();
  }, []);

  // WebSocket for real-time EEG data
  useEffect(() => {
    if (!auth.token) return;

    const wsUrl = `ws://localhost:4000/ws/eeg?token=${encodeURIComponent(auth.token)}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setWsConnected(true);
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    ws.onerror = () => {
      setWsConnected(false);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.type === 'eeg_sample') {
          setEegPacket(message.payload as EEGPacket);
        }

        if (message.type === 'prediction_update') {
          setPrediction({
            probability: message.probability,
            label: message.label,
            windowId: message.windowId,
          });
          if (message.xai) {
            setXai({
              bandPowers: message.xai.bandPowers ?? {},
              regionContributions: message.xai.regionContributions ?? {},
            });
          }
        }

        if (message.type === 'info') {
          // Service info message, non-critical
          console.log('EEG Service:', message.message);
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    return () => {
      ws.close();
    };
  }, [auth.token]);

  // Compute stats
  const activeStudy = studies.find((s) => !s.endTime);
  const currentMaxRisk = activeStudy?.maxRisk ?? (studies.length > 0 ? studies[0].maxRisk : undefined);
  const criticalAlerts = alerts.filter((a) => a.severity === 'critical' && !a.resolved).length;
  const warningAlerts = alerts.filter((a) => a.severity === 'warning' && !a.resolved).length;

  return (
    <div className={styles.dashboard}>
      {/* Stats Row */}
      <section className={styles.statsRow}>
        <StatCard
          icon="🚨"
          title="Critical Alerts"
          value={criticalAlerts}
          variant={criticalAlerts > 0 ? 'critical' : 'normal'}
          subtitle="Requires immediate attention"
        />
        <StatCard
          icon="⚠️"
          title="Warnings"
          value={warningAlerts}
          variant={warningAlerts > 0 ? 'warning' : 'normal'}
          subtitle="Monitoring recommended"
        />
        <StatCard
          icon="📊"
          title="Active Studies"
          value={activeStudy ? 1 : 0}
          variant={activeStudy ? 'success' : 'normal'}
          subtitle={activeStudy ? 'EEG monitoring in progress' : 'No active monitoring'}
        />
        <StatCard
          icon="📈"
          title="Total Studies"
          value={studies.length}
          variant="normal"
          subtitle="Historical EEG sessions"
        />
      </section>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Left Column - EEG & Analysis */}
        <div className={styles.leftColumn}>
          <EEGStreamPanel packet={eegPacket} connected={wsConnected} />
          <div className={styles.analysisRow}>
            <SeizureRiskMeter
              currentRisk={prediction?.probability ?? currentMaxRisk}
              label={prediction?.label}
            />
            <XAIExplanationPanel xai={xai} />
          </div>
        </div>

        {/* Right Column - Alerts & Studies */}
        <div className={styles.rightColumn}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Emergency Alerts</h2>
              <span className={styles.cardBadge}>{alerts.length}</span>
            </div>
            <AlertsList alerts={alerts} loading={alertsLoading} error={alertsError} />
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>EEG Studies</h2>
              <span className={styles.cardBadge}>{studies.length}</span>
            </div>
            <EEGStudiesTable studies={studies} loading={studiesLoading} error={studiesError} />
          </div>
        </div>
      </div>
    </div>
  );
};
