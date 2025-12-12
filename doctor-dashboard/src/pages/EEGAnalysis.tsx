import React, { useEffect, useState } from 'react';
import { fetchEEGStudies } from '../api';
import { fetchEEGRawData, fetchEEGAnalysis } from '../api/eegAnalysis';
import { 
  EEGWaveformChart, 
  EEGFrequencyChart, 
  EEGSegmentView 
} from '../components';
import type { EEGStudy, EEGRawData, EEGAnalysisResult } from '../types';
import styles from './EEGAnalysis.module.css';

const DEFAULT_PATIENT_ID = 'demo-patient-1';

export const EEGAnalysis: React.FC = () => {
  const [studies, setStudies] = useState<EEGStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [selectedStudy, setSelectedStudy] = useState<EEGStudy | null>(null);
  const [rawData, setRawData] = useState<EEGRawData | null>(null);
  const [analysis, setAnalysis] = useState<EEGAnalysisResult | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchEEGStudies(DEFAULT_PATIENT_ID);
        setStudies(data);
        if (data.length > 0) {
          setSelectedStudy(data[0]);
        }
      } catch (err) {
        setError('Failed to load EEG studies');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Load analysis data when study changes
  useEffect(() => {
    if (!selectedStudy) return;

    const loadAnalysis = async () => {
      setLoadingAnalysis(true);
      try {
        const [rawDataResult, analysisResult] = await Promise.all([
          fetchEEGRawData(selectedStudy.id),
          fetchEEGAnalysis(selectedStudy.id),
        ]);
        setRawData(rawDataResult);
        setAnalysis(analysisResult);
      } catch (err) {
        console.error('Failed to load EEG analysis:', err);
      } finally {
        setLoadingAnalysis(false);
      }
    };
    loadAnalysis();
  }, [selectedStudy]);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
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

  const handleSegmentSelect = (segmentId: string) => {
    console.log('Selected segment:', segmentId);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <span>Loading EEG studies...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.page}>
        <div className={styles.error}>{error}</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Study Selector */}
      <div className={styles.selector}>
        <label className={styles.selectorLabel}>Select EEG Study:</label>
        <select
          className={styles.select}
          value={selectedStudy?.id || ''}
          onChange={(e) => {
            const study = studies.find((s) => s.id === e.target.value);
            setSelectedStudy(study || null);
          }}
        >
          {studies.length === 0 && <option value="">No studies available</option>}
          {studies.map((study) => (
            <option key={study.id} value={study.id}>
              {formatDate(study.startTime)} - Risk: {(study.maxRisk * 100).toFixed(0)}%
            </option>
          ))}
        </select>
      </div>

      {selectedStudy && (
        <div className={styles.content}>
          {/* EEG Waveform Chart */}
          <div className={styles.chartSection}>
            <h2 className={styles.sectionTitle}>EEG Waveform</h2>
            {loadingAnalysis ? (
              <div className={styles.chartLoading}>
                <div className={styles.spinner}></div>
                <span>Loading waveform data...</span>
              </div>
            ) : rawData && rawData.channels.length > 0 ? (
              <EEGWaveformChart 
                data={rawData.data[rawData.channels[0]] || []} 
                timestamps={rawData.timestamps}
                channel={rawData.channels[0]}
                samplingRate={rawData.samplingRate}
              />
            ) : (
              <div className={styles.noData}>No waveform data available</div>
            )}
          </div>

          {/* Frequency Analysis */}
          <div className={styles.analysisRow}>
            <div className={styles.frequencySection}>
              <h2 className={styles.sectionTitle}>Frequency Band Power</h2>
              {analysis?.frequencyAnalysis && analysis.frequencyAnalysis.length > 0 ? (
                <EEGFrequencyChart data={analysis.frequencyAnalysis} />
              ) : (
                <div className={styles.noData}>No frequency data</div>
              )}
            </div>

            {/* Segment Analysis */}
            <div className={styles.segmentSection}>
              <h2 className={styles.sectionTitle}>Analysis Segments</h2>
              {analysis?.segments ? (
                <EEGSegmentView 
                  segments={analysis.segments} 
                  onSelectSegment={handleSegmentSelect}
                />
              ) : (
                <div className={styles.noData}>No segment data</div>
              )}
            </div>
          </div>

          {/* Study Details */}
          <div className={styles.detailsSection}>
            <h2 className={styles.sectionTitle}>Study Details</h2>
            <div className={styles.detailsGrid}>
              <div className={styles.detailCard}>
                <span className={styles.detailLabel}>Start Time</span>
                <span className={styles.detailValue}>{formatDate(selectedStudy.startTime)}</span>
              </div>
              <div className={styles.detailCard}>
                <span className={styles.detailLabel}>End Time</span>
                <span className={styles.detailValue}>
                  {selectedStudy.endTime ? formatDate(selectedStudy.endTime) : 'Ongoing'}
                </span>
              </div>
              <div className={styles.detailCard}>
                <span className={styles.detailLabel}>Maximum Risk</span>
                <span
                  className={styles.detailValue}
                  style={{ color: getRiskColor(selectedStudy.maxRisk) }}
                >
                  {(selectedStudy.maxRisk * 100).toFixed(1)}%
                </span>
              </div>
              <div className={styles.detailCard}>
                <span className={styles.detailLabel}>Alerts Generated</span>
                <span className={styles.detailValue}>{selectedStudy.alertCount}</span>
              </div>
              <div className={styles.detailCard}>
                <span className={styles.detailLabel}>Status</span>
                <span
                  className={`${styles.detailValue} ${selectedStudy.endTime ? styles.completed : styles.active}`}
                >
                  {selectedStudy.endTime ? 'Completed' : 'Active'}
                </span>
              </div>
              <div className={styles.detailCard}>
                <span className={styles.detailLabel}>Patient ID</span>
                <span className={styles.detailValue}>{selectedStudy.patientId}</span>
              </div>
            </div>
          </div>

          {/* Prediction Summary */}
          {analysis?.prediction && (
            <div className={styles.predictionSection}>
              <h2 className={styles.sectionTitle}>AI Prediction</h2>
              <div className={styles.predictionCard}>
                <div className={styles.predictionMain}>
                  <span className={styles.predictionLabel}>Seizure Probability</span>
                  <span 
                    className={styles.predictionValue}
                    style={{ color: getRiskColor(analysis.prediction.probability) }}
                  >
                    {(analysis.prediction.probability * 100).toFixed(1)}%
                  </span>
                </div>
                <div className={styles.predictionMeta}>
                  <span>Risk Level: <strong>{analysis.prediction.riskLevel}</strong></span>
                  <span>Confidence: <strong>{(analysis.prediction.confidence * 100).toFixed(0)}%</strong></span>
                  <span>Predicted: {new Date(analysis.prediction.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {!selectedStudy && studies.length === 0 && (
        <div className={styles.empty}>
          <p>No EEG studies found for this patient.</p>
        </div>
      )}
    </div>
  );
};
