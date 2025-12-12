import React, { useState, useEffect } from 'react';
import { fetchEEGStudies } from '../api';
import { PatientTimeline } from '../components/history';
import type { EEGStudy, PatientHistoryRecord } from '../types';
import styles from './PatientHistory.module.css';

export const PatientHistory: React.FC = () => {
  const [records, setRecords] = useState<PatientHistoryRecord[]>([]);
  const [eegStudies, setEegStudies] = useState<EEGStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<PatientHistoryRecord | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetchEEGStudies('demo-patient-1');
        setEegStudies(data);

        // Convert EEG studies to history records and add mock data
        const historyRecords: PatientHistoryRecord[] = [
          // EEG records from API
          ...data.map((s): PatientHistoryRecord => ({
            id: s.id,
            type: 'eeg',
            timestamp: s.startTime,
            title: `EEG Monitoring Session`,
            description: `${s.alertCount} alerts detected during session. Maximum seizure risk: ${(s.maxRisk * 100).toFixed(0)}%`,
            metadata: {
              duration: s.endTime
                ? `${Math.round((new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000)} min`
                : 'Ongoing',
              alerts: s.alertCount,
              maxRisk: s.maxRisk,
            },
          })),
          // Mock MRI records
          {
            id: 'mri-1',
            type: 'mri',
            timestamp: '2024-01-10T14:30:00Z',
            title: 'Brain MRI with Contrast',
            description: 'No significant abnormalities detected. Normal brain parenchyma. Ventricles within normal limits.',
            metadata: {
              radiologist: 'Dr. Sarah Chen',
              sequences: ['T1', 'T2', 'FLAIR', 'DWI'],
              findings: 'Normal',
            },
          },
          {
            id: 'mri-2',
            type: 'mri',
            timestamp: '2023-11-22T09:15:00Z',
            title: 'Brain MRI - Follow-up',
            description: 'Follow-up scan recommended in 6 months. Stable appearance compared to prior study.',
            metadata: {
              radiologist: 'Dr. Michael Lee',
              sequences: ['T1', 'T2', 'FLAIR'],
              findings: 'Stable',
            },
          },
          // Mock visits
          {
            id: 'visit-1',
            type: 'visit',
            timestamp: '2024-01-15T10:00:00Z',
            title: 'Neurology Follow-up',
            description: 'Routine follow-up appointment with Dr. Williams. Medication adjustment discussed.',
            metadata: {
              physician: 'Dr. Emily Williams',
              type: 'Follow-up',
              duration: '45 min',
            },
          },
          {
            id: 'visit-2',
            type: 'visit',
            timestamp: '2023-12-01T11:30:00Z',
            title: 'Initial Neurological Consultation',
            description: 'Comprehensive neurological evaluation. EEG monitoring recommended.',
            metadata: {
              physician: 'Dr. Emily Williams',
              type: 'Initial Consultation',
              duration: '60 min',
            },
          },
          // Mock medications
          {
            id: 'med-1',
            type: 'medication',
            timestamp: '2024-01-15T10:30:00Z',
            title: 'Levetiracetam Prescribed',
            description: 'Antiepileptic medication started at 500mg twice daily.',
            metadata: {
              medication: 'Levetiracetam',
              dosage: '500mg BID',
              prescriber: 'Dr. Emily Williams',
            },
          },
          {
            id: 'med-2',
            type: 'medication',
            timestamp: '2024-01-20T14:00:00Z',
            title: 'Dosage Adjustment',
            description: 'Levetiracetam increased to 750mg twice daily.',
            metadata: {
              medication: 'Levetiracetam',
              dosage: '750mg BID',
              prescriber: 'Dr. Emily Williams',
            },
          },
          // Mock billing records
          {
            id: 'bill-1',
            type: 'bill',
            timestamp: '2024-01-15T16:00:00Z',
            title: 'EEG Monitoring Session',
            description: 'Total: $1,500.00 | Insurance: $1,200.00 | Patient responsibility: $300.00',
            metadata: {
              amount: 1500,
              insurance: 1200,
              status: 'Paid',
            },
          },
          {
            id: 'bill-2',
            type: 'bill',
            timestamp: '2024-01-10T17:00:00Z',
            title: 'MRI Brain Scan',
            description: 'Total: $2,200.00 | Insurance: $1,760.00 | Patient responsibility: $440.00',
            metadata: {
              amount: 2200,
              insurance: 1760,
              status: 'Pending',
            },
          },
          // Mock alerts
          {
            id: 'alert-1',
            type: 'alert',
            timestamp: '2024-01-18T03:45:00Z',
            title: 'High Seizure Risk Alert',
            description: 'Seizure risk exceeded 80% threshold. Emergency protocol initiated.',
            metadata: {
              severity: 'High',
              riskScore: 0.85,
              action: 'Emergency notification sent',
            },
          },
          {
            id: 'alert-2',
            type: 'alert',
            timestamp: '2024-01-16T22:30:00Z',
            title: 'Abnormal EEG Pattern Detected',
            description: 'Spike-wave pattern detected in temporal region. Monitoring continued.',
            metadata: {
              severity: 'Medium',
              pattern: 'Spike-wave',
              region: 'Temporal',
            },
          },
        ];

        // Sort by timestamp descending
        historyRecords.sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setRecords(historyRecords);
      } catch (error) {
        console.error('Failed to fetch patient history:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleRecordClick = (record: PatientHistoryRecord) => {
    setSelectedRecord(record);
  };

  // Calculate stats
  const totalBilled = records
    .filter((r) => r.type === 'bill')
    .reduce((sum, r) => sum + ((r.metadata?.amount as number) || 0), 0);
  
  const alertCount = records.filter((r) => r.type === 'alert').length;
  const visitCount = records.filter((r) => r.type === 'visit').length;

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.patientInfo}>
          <div className={styles.avatar}>JS</div>
          <div className={styles.patientDetails}>
            <h2 className={styles.patientName}>John Smith</h2>
            <span className={styles.patientMeta}>
              Patient ID: demo-patient-1 | DOB: 1985-03-15
            </span>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{records.length}</span>
          <span className={styles.statLabel}>Total Records</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{eegStudies.length}</span>
          <span className={styles.statLabel}>EEG Studies</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{visitCount}</span>
          <span className={styles.statLabel}>Visits</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{alertCount}</span>
          <span className={styles.statLabel}>Alerts</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>${totalBilled.toLocaleString()}</span>
          <span className={styles.statLabel}>Total Billed</span>
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.content}>
        {/* Timeline Section */}
        <div className={styles.timelineSection}>
          {loading ? (
            <div className={styles.loading}>
              <div className={styles.spinner}></div>
              <span>Loading patient history...</span>
            </div>
          ) : (
            <PatientTimeline records={records} onRecordClick={handleRecordClick} />
          )}
        </div>

        {/* Detail Panel */}
        {selectedRecord && (
          <div className={styles.detailPanel}>
            <div className={styles.detailHeader}>
              <h3>{selectedRecord.title}</h3>
              <button
                className={styles.closeBtn}
                onClick={() => setSelectedRecord(null)}
              >
                ✕
              </button>
            </div>
            <div className={styles.detailContent}>
              <div className={styles.detailMeta}>
                <span className={styles.detailType}>{selectedRecord.type.toUpperCase()}</span>
                <span className={styles.detailDate}>
                  {new Date(selectedRecord.timestamp).toLocaleString()}
                </span>
              </div>
              <p className={styles.detailDescription}>{selectedRecord.description}</p>
              {selectedRecord.metadata && (
                <div className={styles.detailMetadata}>
                  <h4>Details</h4>
                  <dl>
                    {Object.entries(selectedRecord.metadata).map(([key, value]) => (
                      <div key={key} className={styles.metadataItem}>
                        <dt>{key.charAt(0).toUpperCase() + key.slice(1)}</dt>
                        <dd>{typeof value === 'number' ? value.toLocaleString() : String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
